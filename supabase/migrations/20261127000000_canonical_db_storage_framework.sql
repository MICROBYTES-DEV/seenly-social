-- Canonical DB & Storage Framework Migration for Seenly
-- Ensures deterministic post IDs, atomic likes, reliable comments, and high-speed collection indexes.

-- 1. High-speed indexes on collections (prevents 329k+ ip_activity_chain rows from slowing reels/news/comments/likes)
CREATE INDEX IF NOT EXISTS idx_collections_name_updated
  ON public.collections (collection_name, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_collections_comments_target
  ON public.collections ((document->>'reel_id'))
  WHERE collection_name = 'comments';

CREATE INDEX IF NOT EXISTS idx_collections_interactions_target
  ON public.collections ((document->>'target_id'), (document->>'user_id'))
  WHERE collection_name = 'interactions';

-- 2. Dedicated atomic Likes table (prevents double-likes, race conditions, or lost counts)
CREATE TABLE IF NOT EXISTS public.post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id text NOT NULL,
  target_type text NOT NULL DEFAULT 'post',
  user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT post_likes_post_user_unique UNIQUE (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON public.post_likes (post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON public.post_likes (user_id);

-- 3. Dedicated Comments table (strictly bound to canonical post_id)
CREATE TABLE IF NOT EXISTS public.post_comments (
  id text PRIMARY KEY,
  post_id text NOT NULL,
  target_type text NOT NULL DEFAULT 'post',
  parent_id text,
  user_id text NOT NULL,
  author_name text NOT NULL DEFAULT 'Seenly User',
  author_handle text NOT NULL DEFAULT '@user',
  author_avatar text NOT NULL DEFAULT '',
  content text NOT NULL,
  likes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_post_comments_post_created
  ON public.post_comments (post_id, created_at DESC);

-- 4. Atomic Toggle Like RPC (returns exact { liked, count } and syncs collections.document.likes)
CREATE OR REPLACE FUNCTION public.toggle_post_like(
  p_post_id text,
  p_user_id text,
  p_target_type text DEFAULT 'post'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted integer := 0;
  v_liked boolean := false;
  v_count integer := 0;
BEGIN
  IF coalesce(trim(p_post_id), '') = '' OR coalesce(trim(p_user_id), '') = '' THEN
    RAISE EXCEPTION 'p_post_id and p_user_id are required';
  END IF;

  DELETE FROM public.post_likes
  WHERE post_id = trim(p_post_id) AND user_id = trim(p_user_id);
  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  IF v_deleted = 0 THEN
    INSERT INTO public.post_likes (post_id, target_type, user_id)
    VALUES (trim(p_post_id), coalesce(nullif(trim(p_target_type), ''), 'post'), trim(p_user_id))
    ON CONFLICT (post_id, user_id) DO NOTHING;
    v_liked := true;
  ELSE
    v_liked := false;
  END IF;

  SELECT COUNT(*)::integer INTO v_count
  FROM public.post_likes
  WHERE post_id = trim(p_post_id);

  UPDATE public.collections
  SET document = jsonb_set(coalesce(document, '{}'::jsonb), '{likes}', to_jsonb(v_count), true),
      updated_at = now()
  WHERE id = trim(p_post_id)
    AND collection_name IN ('reels', 'news');

  RETURN jsonb_build_object('liked', v_liked, 'count', v_count);
END;
$$;

-- 5. Backfill legacy likes & comments from collections safely
INSERT INTO public.post_likes (post_id, target_type, user_id, created_at)
SELECT
  trim(document->>'target_id'),
  coalesce(nullif(trim(document->>'target_type'), ''), 'reel'),
  trim(document->>'user_id'),
  coalesce(created_at, now())
FROM public.collections
WHERE collection_name = 'interactions'
  AND coalesce(document->>'type', 'like') = 'like'
  AND coalesce(trim(document->>'target_id'), '') <> ''
  AND coalesce(trim(document->>'user_id'), '') <> ''
ON CONFLICT (post_id, user_id) DO NOTHING;

INSERT INTO public.post_comments (id, post_id, target_type, user_id, author_name, author_handle, author_avatar, content, created_at)
SELECT
  id,
  coalesce(nullif(trim(document->>'reel_id'), ''), nullif(trim(document->>'post_id'), ''), id),
  coalesce(nullif(trim(document->>'target_type'), ''), 'reel'),
  coalesce(nullif(trim(document->>'user_id'), ''), 'anonymous'),
  coalesce(nullif(trim(document->>'author_name'), ''), 'Seenly User'),
  coalesce(nullif(trim(document->>'author_handle'), ''), '@user'),
  coalesce(document->>'author_avatar', ''),
  coalesce(document->>'text', document->>'content', ''),
  coalesce(created_at, now())
FROM public.collections
WHERE collection_name = 'comments'
  AND coalesce(trim(coalesce(document->>'text', document->>'content', '')), '') <> ''
ON CONFLICT (id) DO NOTHING;
