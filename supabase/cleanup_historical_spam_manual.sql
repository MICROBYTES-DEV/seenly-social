-- Run this manually in Supabase Dashboard -> SQL Editor to remove historical spam/bloat rows cleanly in safe batches
-- Preserves all real collections (reels, news, admins, comments, interactions, settings, analytics_events)
-- and deletes ONLY historical ip_activity_chain flood + old stale activity/login noise older than 7 days.

DO $$
DECLARE
  deleted_rows int;
BEGIN
  -- 1. Clean ~378,961 legacy ip_activity_chain spam rows in 25k batches (no timeout)
  LOOP
    DELETE FROM public.collections
    WHERE ctid IN (
      SELECT ctid FROM public.collections
      WHERE collection_name = 'ip_activity_chain'
      LIMIT 25000
    );
    GET DIAGNOSTICS deleted_rows = ROW_COUNT;
    EXIT WHEN deleted_rows = 0;
  END LOOP;

  -- 2. Clean old pre-fix feature_activity_logs older than 7 days (keeps recent admin_audit + pyq uploads)
  LOOP
    DELETE FROM public.feature_activity_logs
    WHERE ctid IN (
      SELECT ctid FROM public.feature_activity_logs
      WHERE created_at < now() - interval '7 days'
        AND feature_name <> 'admin_audit'
      LIMIT 25000
    );
    GET DIAGNOSTICS deleted_rows = ROW_COUNT;
    EXIT WHEN deleted_rows = 0;
  END LOOP;

  -- 3. Clean old pre-fix user_login_records older than 7 days (keeps recent login sessions)
  LOOP
    DELETE FROM public.user_login_records
    WHERE ctid IN (
      SELECT ctid FROM public.user_login_records
      WHERE created_at < now() - interval '7 days'
      LIMIT 25000
    );
    GET DIAGNOSTICS deleted_rows = ROW_COUNT;
    EXIT WHEN deleted_rows = 0;
  END LOOP;
END $$;

VACUUM ANALYZE public.collections;
VACUUM ANALYZE public.feature_activity_logs;
VACUUM ANALYZE public.user_login_records;
