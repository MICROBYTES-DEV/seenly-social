-- Organized Relational Architecture & Integrity Constraints for Seenly
-- Separates posts/clips, media_objects, post_likes, post_comments, user_follows, and audit_traces
-- from legacy monolithic collections while preserving backwards compatibility.

CREATE TABLE IF NOT EXISTS public.posts (
  id text PRIMARY KEY,
  kind text NOT NULL DEFAULT 'post' CHECK (kind IN ('clip', 'post', 'status')),
  author_id text NOT NULL,
  author_handle text NOT NULL DEFAULT '@user',
  author_name text NOT NULL DEFAULT 'Seenly User',
  author_avatar text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  media_url text NOT NULL DEFAULT '',
  cover_url text NOT NULL DEFAULT '',
  media_object_id text DEFAULT '',
  storage_provider text NOT NULL DEFAULT 'cloudflare_r2',
  storage_bucket text NOT NULL DEFAULT 'videostories',
  storage_key text NOT NULL DEFAULT '',
  likes_count integer NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  comments_count integer NOT NULL DEFAULT 0 CHECK (comments_count >= 0),
  saves_count integer NOT NULL DEFAULT 0 CHECK (saves_count >= 0),
  shares_count integer NOT NULL DEFAULT 0 CHECK (shares_count >= 0),
  views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_posts_kind_created ON public.posts (kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_author_created ON public.posts (author_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.media_objects (
  id text PRIMARY KEY,
  post_id text,
  owner_id text NOT NULL DEFAULT 'system',
  provider text NOT NULL DEFAULT 'cloudflare_r2',
  bucket text NOT NULL DEFAULT 'videostories',
  object_key text NOT NULL DEFAULT '',
  url text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/octet-stream',
  size_bytes bigint NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_objects_post_id ON public.media_objects (post_id);
CREATE INDEX IF NOT EXISTS idx_media_objects_owner_id ON public.media_objects (owner_id);

CREATE TABLE IF NOT EXISTS public.user_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id text NOT NULL,
  following_id text NOT NULL,
  follower_handle text NOT NULL DEFAULT '',
  following_handle text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_follows_unique UNIQUE (follower_id, following_id),
  CONSTRAINT user_follows_no_self CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS idx_user_follows_following ON public.user_follows (following_id);

CREATE TABLE IF NOT EXISTS public.audit_traces (
  id text PRIMARY KEY,
  actor_id text NOT NULL DEFAULT 'anonymous',
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_traces_entity ON public.audit_traces (entity_type, entity_id, created_at DESC);
