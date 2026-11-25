-- Strict Avatar & Canonical Profile Sync Setup for Seenly Social
-- 1. Rejects fake/demo avatar URLs (ui-avatars.com, placeholder, pravatar, dicebear, robohash, picsum)
-- 2. Auto-syncs profile updates (avatar_url, display_name, username) across admins, reels, and news collections

CREATE OR REPLACE FUNCTION public.enforce_strict_avatar_and_sync()
RETURNS TRIGGER AS $$
BEGIN
  -- Strip fake or demo avatar URLs on profiles
  IF NEW.avatar_url IS NOT NULL AND NEW.avatar_url ~* '(ui-avatars\.com|placeholder|pravatar|dicebear|robohash|picsum)' THEN
    NEW.avatar_url := '';
  END IF;

  -- Propagate canonical profile updates across admins, reels, and news collections
  IF TG_OP = 'UPDATE' AND (
    NEW.avatar_url IS DISTINCT FROM OLD.avatar_url OR
    NEW.display_name IS DISTINCT FROM OLD.display_name OR
    NEW.username IS DISTINCT FROM OLD.username
  ) THEN
    UPDATE public.collections
    SET document = document || jsonb_build_object(
      'avatar_url', COALESCE(NEW.avatar_url, ''),
      'name', COALESCE(NEW.display_name, ''),
      'username', COALESCE(NEW.username, '')
    ),
    updated_at = NOW()
    WHERE collection_name = 'admins' AND id = NEW.id;

    UPDATE public.collections
    SET document = document || jsonb_build_object(
      'creator_avatar', COALESCE(NEW.avatar_url, ''),
      'creator_name', COALESCE(NEW.display_name, ''),
      'creator_handle', COALESCE(NEW.username, '')
    ),
    updated_at = NOW()
    WHERE collection_name = 'reels' AND document->>'creator_id' = NEW.id;

    UPDATE public.collections
    SET document = document || jsonb_build_object(
      'author_avatar', COALESCE(NEW.avatar_url, ''),
      'author_name', COALESCE(NEW.display_name, '')
    ),
    updated_at = NOW()
    WHERE collection_name = 'news' AND document->>'author_id' = NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_strict_profile_avatar_sync ON public.profiles;
CREATE TRIGGER trg_strict_profile_avatar_sync
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.enforce_strict_avatar_and_sync();
