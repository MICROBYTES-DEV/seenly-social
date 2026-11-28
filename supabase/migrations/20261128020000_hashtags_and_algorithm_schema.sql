-- 1. Create normalized hashtags registry & velocity metrics table
CREATE TABLE IF NOT EXISTS public.hashtags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (name ~ '^[\w\u0590-\u05ff\u0600-\u06ff\u0900-\u097f]{1,48}$'),
  display_name text NOT NULL DEFAULT '',
  count integer NOT NULL DEFAULT 1 CHECK (count >= 0),
  clicks_count integer NOT NULL DEFAULT 0 CHECK (clicks_count >= 0),
  velocity_score double precision NOT NULL DEFAULT 1,
  is_banned boolean NOT NULL DEFAULT false,
  last_used_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hashtags_trending ON public.hashtags (is_banned, velocity_score DESC, count DESC);

-- 2. Create relational post_hashtags link table connecting posts/clips/atoms to hashtags
CREATE TABLE IF NOT EXISTS public.post_hashtags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id text NOT NULL,
  target_type text NOT NULL DEFAULT 'post' CHECK (target_type IN ('post', 'clip', 'atom')),
  hashtag_name text NOT NULL,
  author_id text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT post_hashtags_unique UNIQUE (post_id, hashtag_name)
);

CREATE INDEX IF NOT EXISTS idx_post_hashtags_tag ON public.post_hashtags (hashtag_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_post_hashtags_post ON public.post_hashtags (post_id);

-- 3. Enable RLS & Scoped Policies
ALTER TABLE public.hashtags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_hashtags ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='hashtags' AND policyname='hashtags_select') THEN
    CREATE POLICY "hashtags_select" ON public.hashtags FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='hashtags' AND policyname='hashtags_insert') THEN
    CREATE POLICY "hashtags_insert" ON public.hashtags FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(name)) BETWEEN 1 AND 48);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='hashtags' AND policyname='hashtags_update') THEN
    CREATE POLICY "hashtags_update" ON public.hashtags FOR UPDATE TO anon, authenticated
      USING (char_length(trim(name)) > 0)
      WITH CHECK (char_length(trim(name)) BETWEEN 1 AND 48);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_hashtags' AND policyname='post_hashtags_select') THEN
    CREATE POLICY "post_hashtags_select" ON public.post_hashtags FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_hashtags' AND policyname='post_hashtags_insert') THEN
    CREATE POLICY "post_hashtags_insert" ON public.post_hashtags FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(post_id)) > 0 AND char_length(trim(hashtag_name)) BETWEEN 1 AND 48);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_hashtags' AND policyname='post_hashtags_delete') THEN
    CREATE POLICY "post_hashtags_delete" ON public.post_hashtags FOR DELETE TO anon, authenticated
      USING (char_length(trim(post_id)) > 0);
  END IF;
END $$;

-- 4. Backfill existing hashtags from public.posts and collections (news + reels)
INSERT INTO public.post_hashtags (post_id, target_type, hashtag_name, author_id, created_at)
SELECT DISTINCT
  p.id,
  CASE WHEN p.kind = 'clip' THEN 'clip' ELSE 'post' END,
  lower(m[1]),
  COALESCE(p.author_id, ''),
  COALESCE(p.created_at, now())
FROM public.posts p,
LATERAL regexp_matches(COALESCE(p.caption, '') || ' ' || COALESCE(p.title, ''), '#([A-Za-z0-9_]{1,48})', 'g') AS m
ON CONFLICT (post_id, hashtag_name) DO NOTHING;

INSERT INTO public.post_hashtags (post_id, target_type, hashtag_name, author_id, created_at)
SELECT DISTINCT
  c.id,
  CASE WHEN c.collection_name = 'reels' THEN 'clip' ELSE 'post' END,
  lower(m[1]),
  COALESCE(c.document->>'author_id', c.document->>'creator_id', ''),
  COALESCE(c.created_at, now())
FROM public.collections c,
LATERAL regexp_matches(
  COALESCE(c.document->>'content', '') || ' ' || COALESCE(c.document->>'caption', '') || ' ' || COALESCE(c.document->>'title', ''),
  '#([A-Za-z0-9_]{1,48})',
  'g'
) AS m
WHERE c.collection_name IN ('news', 'reels')
ON CONFLICT (post_id, hashtag_name) DO NOTHING;

INSERT INTO public.hashtags (name, display_name, count, velocity_score, last_used_at)
SELECT
  hashtag_name,
  '#' || hashtag_name,
  COUNT(*)::integer,
  COUNT(*)::double precision,
  MAX(created_at)
FROM public.post_hashtags
GROUP BY hashtag_name
ON CONFLICT (name) DO UPDATE SET
  count = GREATEST(public.hashtags.count, EXCLUDED.count),
  velocity_score = GREATEST(public.hashtags.velocity_score, EXCLUDED.velocity_score),
  last_used_at = GREATEST(public.hashtags.last_used_at, EXCLUDED.last_used_at);
