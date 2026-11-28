-- =============================================================================
-- Seenly Social: Lifetime Database Integrity, Canonical Identity & Anti-Fake Guards
-- Project: bpjqyonuxemikswnakki
-- Guarantees that PostgreSQL itself REJECTS any fake/synthetic/anonymous IDs,
-- banned placeholder creator names, temporary blob: URLs, or unregistered authors
-- across every relational table and JSONB collection.
-- =============================================================================

-- 0. Historical Alias Remapping & Orphan Cleanup (Idempotent)
DELETE FROM public.atoms WHERE author_id = 'test_author' OR post_id = 'test_post_id';
DELETE FROM public.user_account_settings WHERE user_id = 'anonymous' OR lower(coalesce(username, '')) = 'loading...';
DELETE FROM public.post_comments WHERE user_id ~* '^(anon|custom|dev|usr|creator|fake|demo|temp|test|guest)[_-]?' OR lower(user_id) IN ('anonymous', 'guest', 'system', 'unknown');
DELETE FROM public.collections WHERE collection_name = 'comments' AND (
  coalesce(document->>'user_id', '') ~* '^(anon|custom|dev|usr|creator|fake|demo|temp|test|guest)[_-]?'
  OR lower(coalesce(document->>'user_id', '')) IN ('anonymous', 'guest', 'system', 'unknown', '')
);

-- Remap legacy @seenly aliases to canonical superadmin profile 69d663c300013ae31bb4
UPDATE public.posts SET
  author_id = '69d663c300013ae31bb4',
  author_handle = CASE WHEN author_id IN ('zhacat7eusvwqumvid7n', 'seenly') THEN 'seenly' ELSE author_handle END,
  author_name = CASE WHEN author_id IN ('zhacat7eusvwqumvid7n', 'seenly') THEN 'Preetam Yadav' ELSE author_name END
WHERE author_id IN ('zhacat7eusvwqumvid7n', 'seenly', 'dev_u8ffvq', 'custom_7cncly', 'custom_mbrgrx');

UPDATE public.media_objects SET owner_id = '69d663c300013ae31bb4'
WHERE owner_id IN ('zhacat7eusvwqumvid7n', 'seenly', 'dev_u8ffvq', 'custom_7cncly', 'custom_mbrgrx');

UPDATE public.post_comments SET user_id = '69d663c300013ae31bb4'
WHERE user_id IN ('zhacat7eusvwqumvid7n', 'seenly');

UPDATE public.atoms SET author_id = '69d663c300013ae31bb4'
WHERE author_id IN ('zhacat7eusvwqumvid7n', 'seenly');

DELETE FROM public.post_likes a
USING public.post_likes b
WHERE a.post_id = b.post_id
  AND a.user_id = 'zhacat7eusvwqumvid7n'
  AND b.user_id = '69d663c300013ae31bb4';

UPDATE public.post_likes SET user_id = '69d663c300013ae31bb4'
WHERE user_id IN ('zhacat7eusvwqumvid7n', 'seenly');

UPDATE public.collections SET
  document = jsonb_set(
    jsonb_set(
      jsonb_set(document, '{author_id}', '"69d663c300013ae31bb4"', true),
      '{creator_id}', '"69d663c300013ae31bb4"', true
    ),
    '{user_id}', '"69d663c300013ae31bb4"', true
  ),
  updated_at = now()
WHERE collection_name IN ('news', 'reels')
  AND coalesce(document->>'author_id', document->>'creator_id', document->>'user_id', '')
      IN ('zhacat7eusvwqumvid7n', 'seenly', 'dev_u8ffvq', 'custom_7cncly', 'custom_mbrgrx');

UPDATE public.collections SET
  document = jsonb_set(document, '{user_id}', '"69d663c300013ae31bb4"', true),
  updated_at = now()
WHERE collection_name IN ('comments', 'interactions')
  AND coalesce(document->>'user_id', '') IN ('zhacat7eusvwqumvid7n', 'seenly');

-- 1. Pure SQL Canonical Validator Functions
CREATE OR REPLACE FUNCTION public.is_canonical_user_id(uid text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT
    uid IS NOT NULL
    AND char_length(btrim(uid)) BETWEEN 8 AND 128
    AND btrim(uid) ~ '^[A-Za-z0-9_-]+$'
    AND lower(btrim(uid)) NOT IN (
      'anonymous', 'guest', 'system', 'unknown', 'null', 'undefined',
      'user', 'admin', 'administrator', 'seenly', 'root', 'root_admin',
      'creator', 'default', 'test_author'
    )
    AND btrim(uid) !~* '^(anon|anonymous|custom|dev|usr|creator|fake|demo|temp|test|guest|placeholder)[_-]';
$$;

CREATE OR REPLACE FUNCTION public.is_banned_display_name(val text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT lower(btrim(coalesce(val, ''))) IN (
    'seenly creator', 'anonymous', 'anonymous creator', 'scholarly creator',
    'seen.ly demo', 'seenly demo', 'seen.ly boy', 'seen.ly girl',
    'seen.ly scribe', 'demo creator', 'guest user', 'loading...', 'test_name'
  );
$$;

-- 2. Strict CHECK Constraints across all Relational Tables
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_canonical_id_chk;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_canonical_id_chk
  CHECK (public.is_canonical_user_id(id));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_username_format_chk;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_format_chk
  CHECK (
    username ~ '^[a-z0-9_.]{3,32}$'
    AND lower(username) !~* '^(anon|custom|dev|usr|creator|fake|demo|temp|test|guest)[_-]'
    AND lower(username) NOT IN ('anonymous', 'guest', 'system', 'unknown', 'admin', 'root', 'creator', 'user')
  );

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_display_name_chk;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_display_name_chk
  CHECK (char_length(btrim(coalesce(display_name, ''))) >= 1 AND NOT public.is_banned_display_name(display_name));

ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_canonical_author_chk;
ALTER TABLE public.posts ADD CONSTRAINT posts_canonical_author_chk
  CHECK (public.is_canonical_user_id(author_id) AND NOT public.is_banned_display_name(author_name));

ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_author_handle_chk;
ALTER TABLE public.posts ADD CONSTRAINT posts_author_handle_chk
  CHECK (
    author_handle ~* '^@?[a-z0-9_.-]{2,40}$'
    AND lower(replace(author_handle, '@', '')) !~* '^(anon|custom|dev|usr|creator|fake|demo|temp|test|guest)[_-]'
  );

ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_persistent_media_chk;
ALTER TABLE public.posts ADD CONSTRAINT posts_persistent_media_chk
  CHECK (coalesce(media_url, '') !~* '^(blob:|javascript:)' AND coalesce(cover_url, '') !~* '^(blob:|javascript:)');

ALTER TABLE public.media_objects DROP CONSTRAINT IF EXISTS media_objects_canonical_owner_chk;
ALTER TABLE public.media_objects ADD CONSTRAINT media_objects_canonical_owner_chk
  CHECK (public.is_canonical_user_id(owner_id) AND url ~* '^https?://' AND url !~* '^(blob:|javascript:)');

ALTER TABLE public.post_comments DROP CONSTRAINT IF EXISTS post_comments_canonical_user_chk;
ALTER TABLE public.post_comments ADD CONSTRAINT post_comments_canonical_user_chk
  CHECK (public.is_canonical_user_id(user_id) AND NOT public.is_banned_display_name(author_name) AND char_length(btrim(content)) BETWEEN 1 AND 2000);

ALTER TABLE public.post_comments DROP CONSTRAINT IF EXISTS post_comments_handle_chk;
ALTER TABLE public.post_comments ADD CONSTRAINT post_comments_handle_chk
  CHECK (author_handle ~* '^@?[a-z0-9_.-]{2,40}$' AND lower(replace(author_handle, '@', '')) !~* '^(anon|custom|dev|usr|creator|fake|demo|temp|test|guest)[_-]');

ALTER TABLE public.post_likes DROP CONSTRAINT IF EXISTS post_likes_canonical_user_chk;
ALTER TABLE public.post_likes ADD CONSTRAINT post_likes_canonical_user_chk
  CHECK (public.is_canonical_user_id(user_id));

ALTER TABLE public.atoms DROP CONSTRAINT IF EXISTS atoms_canonical_author_chk;
ALTER TABLE public.atoms ADD CONSTRAINT atoms_canonical_author_chk
  CHECK (public.is_canonical_user_id(author_id) AND NOT public.is_banned_display_name(author_name) AND char_length(btrim(content)) BETWEEN 1 AND 2000);

ALTER TABLE public.atoms DROP CONSTRAINT IF EXISTS atoms_hierarchy_chk;
ALTER TABLE public.atoms ADD CONSTRAINT atoms_hierarchy_chk
  CHECK ((depth = 0 AND parent_id IS NULL) OR (depth > 0 AND parent_id IS NOT NULL));

ALTER TABLE public.atom_likes DROP CONSTRAINT IF EXISTS atom_likes_canonical_user_chk;
ALTER TABLE public.atom_likes ADD CONSTRAINT atom_likes_canonical_user_chk
  CHECK (public.is_canonical_user_id(user_id));

ALTER TABLE public.user_login_records DROP CONSTRAINT IF EXISTS user_login_records_canonical_chk;
ALTER TABLE public.user_login_records ADD CONSTRAINT user_login_records_canonical_chk
  CHECK (public.is_canonical_user_id(user_id));

ALTER TABLE public.pyq_documents DROP CONSTRAINT IF EXISTS pyq_documents_url_chk;
ALTER TABLE public.pyq_documents ADD CONSTRAINT pyq_documents_url_chk
  CHECK (file_url ~* '^https?://' AND file_url !~* '^(blob:|javascript:)');

ALTER TABLE public.saved_music DROP CONSTRAINT IF EXISTS saved_music_url_chk;
ALTER TABLE public.saved_music ADD CONSTRAINT saved_music_url_chk
  CHECK (audio_url ~* '^https?://' AND audio_url !~* '^(blob:|javascript:)');

ALTER TABLE public.user_account_settings DROP CONSTRAINT IF EXISTS user_account_settings_canonical_chk;
ALTER TABLE public.user_account_settings ADD CONSTRAINT user_account_settings_canonical_chk
  CHECK (public.is_canonical_user_id(user_id) AND lower(btrim(coalesce(username, ''))) <> 'loading...');

ALTER TABLE public.saved_reels DROP CONSTRAINT IF EXISTS saved_reels_canonical_user_chk;
ALTER TABLE public.saved_reels ADD CONSTRAINT saved_reels_canonical_user_chk
  CHECK (public.is_canonical_user_id(user_id));

ALTER TABLE public.saved_music DROP CONSTRAINT IF EXISTS saved_music_canonical_user_chk;
ALTER TABLE public.saved_music ADD CONSTRAINT saved_music_canonical_user_chk
  CHECK (public.is_canonical_user_id(user_id));

ALTER TABLE public.archived_posts DROP CONSTRAINT IF EXISTS archived_posts_canonical_user_chk;
ALTER TABLE public.archived_posts ADD CONSTRAINT archived_posts_canonical_user_chk
  CHECK (public.is_canonical_user_id(user_id));

ALTER TABLE public.user_follows DROP CONSTRAINT IF EXISTS user_follows_canonical_users_chk;
ALTER TABLE public.user_follows ADD CONSTRAINT user_follows_canonical_users_chk
  CHECK (public.is_canonical_user_id(follower_id) AND public.is_canonical_user_id(following_id));

ALTER TABLE public.chat_participants DROP CONSTRAINT IF EXISTS chat_participants_canonical_user_chk;
ALTER TABLE public.chat_participants ADD CONSTRAINT chat_participants_canonical_user_chk
  CHECK (public.is_canonical_user_id(user_id));

ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_canonical_sender_chk;
ALTER TABLE public.messages ADD CONSTRAINT messages_canonical_sender_chk
  CHECK (public.is_canonical_user_id(sender_id));

-- 3. Relational Foreign Keys to public.profiles(id) (DB refuses any non-profile user)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_posts_author_profile') THEN
    ALTER TABLE public.posts ADD CONSTRAINT fk_posts_author_profile
      FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_media_objects_owner_profile') THEN
    ALTER TABLE public.media_objects ADD CONSTRAINT fk_media_objects_owner_profile
      FOREIGN KEY (owner_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_post_comments_user_profile') THEN
    ALTER TABLE public.post_comments ADD CONSTRAINT fk_post_comments_user_profile
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_post_likes_user_profile') THEN
    ALTER TABLE public.post_likes ADD CONSTRAINT fk_post_likes_user_profile
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_atoms_author_profile') THEN
    ALTER TABLE public.atoms ADD CONSTRAINT fk_atoms_author_profile
      FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_atom_likes_user_profile') THEN
    ALTER TABLE public.atom_likes ADD CONSTRAINT fk_atom_likes_user_profile
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_account_settings_profile') THEN
    ALTER TABLE public.user_account_settings ADD CONSTRAINT fk_user_account_settings_profile
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_saved_reels_user_profile') THEN
    ALTER TABLE public.saved_reels ADD CONSTRAINT fk_saved_reels_user_profile
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_saved_music_user_profile') THEN
    ALTER TABLE public.saved_music ADD CONSTRAINT fk_saved_music_user_profile
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_archived_posts_user_profile') THEN
    ALTER TABLE public.archived_posts ADD CONSTRAINT fk_archived_posts_user_profile
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_follows_follower_profile') THEN
    ALTER TABLE public.user_follows ADD CONSTRAINT fk_user_follows_follower_profile
      FOREIGN KEY (follower_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_follows_following_profile') THEN
    ALTER TABLE public.user_follows ADD CONSTRAINT fk_user_follows_following_profile
      FOREIGN KEY (following_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
END $$;

-- 4. Covering Indexes for Foreign Keys (fixes unindexed FK performance lints)
CREATE INDEX IF NOT EXISTS idx_chat_participants_user_id ON public.chat_participants (user_id);
CREATE INDEX IF NOT EXISTS idx_messages_chat_created ON public.messages (chat_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages (sender_id);
CREATE INDEX IF NOT EXISTS idx_post_comments_user_id ON public.post_comments (user_id);
CREATE INDEX IF NOT EXISTS idx_atoms_author_id ON public.atoms (author_id);
CREATE INDEX IF NOT EXISTS idx_atom_likes_user_id ON public.atom_likes (user_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON public.user_follows (follower_id);

-- 5. JSONB Collection Guard Trigger (Protects legacy collections table & stops bloat/fake docs)
CREATE OR REPLACE FUNCTION public.guard_collections_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_col text := lower(btrim(coalesce(NEW.collection_name, '')));
  v_doc jsonb := coalesce(NEW.document, '{}'::jsonb);
  v_uid text;
  v_name text;
  v_media text;
BEGIN
  IF v_col NOT IN (
    'news', 'reels', 'admins', 'email_identity_map', 'username_registry',
    'user_preferences_interests', 'user_account_settings_ext', 'user_follows',
    'comments', 'interactions', 'settings', 'admin_trending_music',
    'ai_user_profiles', 'business_profiles', 'user_applied_music',
    'analytics_events', 'analytics_errors'
  ) THEN
    RAISE EXCEPTION 'DB_COLLECTION_BLOCKED: collection_name "%" is not permitted', NEW.collection_name;
  END IF;

  IF v_col IN ('news', 'reels') THEN
    v_uid := coalesce(
      nullif(btrim(v_doc->>'author_id'), ''),
      nullif(btrim(v_doc->>'creator_id'), ''),
      nullif(btrim(v_doc->>'user_id'), '')
    );
    IF NOT public.is_canonical_user_id(v_uid) THEN
      RAISE EXCEPTION 'DB_FAKE_ID_REJECTED: invalid author_id "%" for collection "%"', v_uid, v_col;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_uid) THEN
      RAISE EXCEPTION 'DB_UNREGISTERED_AUTHOR: author_id "%" does not exist in public.profiles', v_uid;
    END IF;
    v_name := coalesce(nullif(btrim(v_doc->>'author_name'), ''), nullif(btrim(v_doc->>'creator_name'), ''), '');
    IF public.is_banned_display_name(v_name) THEN
      RAISE EXCEPTION 'DB_BANNED_NAME_REJECTED: "%" cannot be saved as author_name', v_name;
    END IF;
    v_media := coalesce(v_doc->>'video_url', v_doc->>'media_url', v_doc->>'image_url', '');
    IF v_media ~* '^(blob:|javascript:)' THEN
      RAISE EXCEPTION 'DB_INVALID_MEDIA_URL: ephemeral blob URL cannot be persisted';
    END IF;
  ELSIF v_col = 'comments' THEN
    v_uid := btrim(coalesce(v_doc->>'user_id', ''));
    IF NOT public.is_canonical_user_id(v_uid) OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_uid) THEN
      RAISE EXCEPTION 'DB_COMMENT_USER_INVALID: comment user_id "%" must exist in public.profiles', v_uid;
    END IF;
    IF public.is_banned_display_name(v_doc->>'author_name') THEN
      RAISE EXCEPTION 'DB_BANNED_NAME_REJECTED: comment author_name is invalid';
    END IF;
  ELSIF v_col = 'interactions' THEN
    v_uid := btrim(coalesce(v_doc->>'user_id', ''));
    IF NOT public.is_canonical_user_id(v_uid) OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_uid) THEN
      RAISE EXCEPTION 'DB_INTERACTION_USER_INVALID: user_id "%" must exist in public.profiles', v_uid;
    END IF;
  ELSIF v_col = 'admins' THEN
    IF NOT public.is_canonical_user_id(NEW.id) THEN
      RAISE EXCEPTION 'DB_FAKE_ADMIN_ID_REJECTED: id "%" is not canonical', NEW.id;
    END IF;
  ELSIF v_col = 'email_identity_map' THEN
    IF coalesce(btrim(v_doc->>'email'), '') = '' OR NOT public.is_canonical_user_id(v_doc->>'canonical_user_id') THEN
      RAISE EXCEPTION 'DB_IDENTITY_MAP_INVALID: valid email and canonical_user_id are required';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_collections_integrity ON public.collections;
CREATE TRIGGER trg_guard_collections_integrity
  BEFORE INSERT OR UPDATE ON public.collections
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_collections_integrity();

REVOKE ALL ON FUNCTION public.guard_collections_integrity() FROM PUBLIC, anon, authenticated;
