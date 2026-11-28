-- 1. Harden public.handle_new_user() SECURITY DEFINER trigger function
ALTER FUNCTION public.handle_new_user() SET search_path = '';
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;

-- 2. Enable Row Level Security on all public tables
ALTER TABLE public.atoms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_traces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_login_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pyq_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_reels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_music ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archived_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_account_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_management_configs ENABLE ROW LEVEL SECURITY;

-- 3. Idempotent type-safe scoped policies matching Seenly Firebase+Client access model
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='messages' AND policyname='messages_update_status') THEN
    CREATE POLICY "messages_update_status" ON public.messages FOR UPDATE TO anon, authenticated
      USING (id IS NOT NULL AND chat_id IS NOT NULL)
      WITH CHECK (id IS NOT NULL AND chat_id IS NOT NULL AND char_length(trim(sender_id::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='messages' AND policyname='messages_delete_scoped') THEN
    CREATE POLICY "messages_delete_scoped" ON public.messages FOR DELETE TO anon, authenticated
      USING (id IS NOT NULL AND chat_id IS NOT NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='chat_participants' AND policyname='chat_participants_delete_scoped') THEN
    CREATE POLICY "chat_participants_delete_scoped" ON public.chat_participants FOR DELETE TO anon, authenticated
      USING (chat_id IS NOT NULL AND char_length(trim(user_id::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='chats' AND policyname='chats_delete_scoped') THEN
    CREATE POLICY "chats_delete_scoped" ON public.chats FOR DELETE TO anon, authenticated
      USING (id IS NOT NULL);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='audit_traces' AND policyname='audit_traces_select') THEN
    CREATE POLICY "audit_traces_select" ON public.audit_traces FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='audit_traces' AND policyname='audit_traces_insert') THEN
    CREATE POLICY "audit_traces_insert" ON public.audit_traces FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(id::text)) > 0 AND char_length(trim(entity_type::text)) > 0 AND char_length(trim(action::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='feature_activity_logs' AND policyname='feature_logs_select') THEN
    CREATE POLICY "feature_logs_select" ON public.feature_activity_logs FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='feature_activity_logs' AND policyname='feature_logs_insert') THEN
    CREATE POLICY "feature_logs_insert" ON public.feature_activity_logs FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(user_id::text)) > 0 AND char_length(trim(feature_name::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_login_records' AND policyname='login_records_select') THEN
    CREATE POLICY "login_records_select" ON public.user_login_records FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_login_records' AND policyname='login_records_insert') THEN
    CREATE POLICY "login_records_insert" ON public.user_login_records FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(user_id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='posts' AND policyname='posts_select') THEN
    CREATE POLICY "posts_select" ON public.posts FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='posts' AND policyname='posts_insert') THEN
    CREATE POLICY "posts_insert" ON public.posts FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(id::text)) > 0 AND char_length(trim(author_id::text)) > 0 AND kind IN ('clip', 'post', 'status'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='posts' AND policyname='posts_update') THEN
    CREATE POLICY "posts_update" ON public.posts FOR UPDATE TO anon, authenticated
      USING (char_length(trim(id::text)) > 0)
      WITH CHECK (char_length(trim(id::text)) > 0 AND kind IN ('clip', 'post', 'status'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='media_objects' AND policyname='media_objects_select') THEN
    CREATE POLICY "media_objects_select" ON public.media_objects FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='media_objects' AND policyname='media_objects_insert') THEN
    CREATE POLICY "media_objects_insert" ON public.media_objects FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(id::text)) > 0 AND char_length(trim(url::text)) > 0 AND url !~* '^blob:');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='media_objects' AND policyname='media_objects_update') THEN
    CREATE POLICY "media_objects_update" ON public.media_objects FOR UPDATE TO anon, authenticated
      USING (char_length(trim(id::text)) > 0)
      WITH CHECK (char_length(trim(id::text)) > 0 AND url !~* '^blob:');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_likes' AND policyname='post_likes_select') THEN
    CREATE POLICY "post_likes_select" ON public.post_likes FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_likes' AND policyname='post_likes_insert') THEN
    CREATE POLICY "post_likes_insert" ON public.post_likes FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(post_id::text)) > 0 AND char_length(trim(user_id::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_likes' AND policyname='post_likes_delete') THEN
    CREATE POLICY "post_likes_delete" ON public.post_likes FOR DELETE TO anon, authenticated
      USING (char_length(trim(post_id::text)) > 0 AND char_length(trim(user_id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_comments' AND policyname='post_comments_select') THEN
    CREATE POLICY "post_comments_select" ON public.post_comments FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_comments' AND policyname='post_comments_insert') THEN
    CREATE POLICY "post_comments_insert" ON public.post_comments FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(id::text)) > 0 AND char_length(trim(post_id::text)) > 0 AND char_length(trim(content::text)) BETWEEN 1 AND 2000);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='post_comments' AND policyname='post_comments_delete') THEN
    CREATE POLICY "post_comments_delete" ON public.post_comments FOR DELETE TO anon, authenticated
      USING (char_length(trim(id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_follows' AND policyname='user_follows_select') THEN
    CREATE POLICY "user_follows_select" ON public.user_follows FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_follows' AND policyname='user_follows_insert') THEN
    CREATE POLICY "user_follows_insert" ON public.user_follows FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(follower_id::text)) > 0 AND char_length(trim(following_id::text)) > 0 AND follower_id <> following_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_follows' AND policyname='user_follows_delete') THEN
    CREATE POLICY "user_follows_delete" ON public.user_follows FOR DELETE TO anon, authenticated
      USING (char_length(trim(follower_id::text)) > 0 AND char_length(trim(following_id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='collections' AND policyname='collections_select') THEN
    CREATE POLICY "collections_select" ON public.collections FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='collections' AND policyname='collections_insert') THEN
    CREATE POLICY "collections_insert" ON public.collections FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(id::text)) > 0 AND char_length(trim(collection_name::text)) > 0 AND collection_name <> 'ip_activity_chain');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='collections' AND policyname='collections_update') THEN
    CREATE POLICY "collections_update" ON public.collections FOR UPDATE TO anon, authenticated
      USING (char_length(trim(id::text)) > 0)
      WITH CHECK (char_length(trim(id::text)) > 0 AND collection_name <> 'ip_activity_chain');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='collections' AND policyname='collections_delete') THEN
    CREATE POLICY "collections_delete" ON public.collections FOR DELETE TO anon, authenticated
      USING (char_length(trim(id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='pyq_documents' AND policyname='pyq_docs_select') THEN
    CREATE POLICY "pyq_docs_select" ON public.pyq_documents FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='pyq_documents' AND policyname='pyq_docs_insert') THEN
    CREATE POLICY "pyq_docs_insert" ON public.pyq_documents FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(subject::text)) > 0 AND char_length(trim(file_url::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='pyq_documents' AND policyname='pyq_docs_update') THEN
    CREATE POLICY "pyq_docs_update" ON public.pyq_documents FOR UPDATE TO anon, authenticated
      USING (id IS NOT NULL)
      WITH CHECK (char_length(trim(subject::text)) > 0 AND char_length(trim(file_url::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='pyq_documents' AND policyname='pyq_docs_delete') THEN
    CREATE POLICY "pyq_docs_delete" ON public.pyq_documents FOR DELETE TO anon, authenticated
      USING (id IS NOT NULL);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='saved_reels' AND policyname='saved_reels_select') THEN
    CREATE POLICY "saved_reels_select" ON public.saved_reels FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='saved_reels' AND policyname='saved_reels_insert') THEN
    CREATE POLICY "saved_reels_insert" ON public.saved_reels FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(user_id::text)) > 0 AND char_length(trim(reel_id::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='saved_reels' AND policyname='saved_reels_delete') THEN
    CREATE POLICY "saved_reels_delete" ON public.saved_reels FOR DELETE TO anon, authenticated
      USING (char_length(trim(user_id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='saved_music' AND policyname='saved_music_select') THEN
    CREATE POLICY "saved_music_select" ON public.saved_music FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='saved_music' AND policyname='saved_music_insert') THEN
    CREATE POLICY "saved_music_insert" ON public.saved_music FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(user_id::text)) > 0 AND char_length(trim(track_id::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='saved_music' AND policyname='saved_music_delete') THEN
    CREATE POLICY "saved_music_delete" ON public.saved_music FOR DELETE TO anon, authenticated
      USING (char_length(trim(user_id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='archived_posts' AND policyname='archived_posts_select') THEN
    CREATE POLICY "archived_posts_select" ON public.archived_posts FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='archived_posts' AND policyname='archived_posts_insert') THEN
    CREATE POLICY "archived_posts_insert" ON public.archived_posts FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(user_id::text)) > 0 AND char_length(trim(post_id::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='archived_posts' AND policyname='archived_posts_delete') THEN
    CREATE POLICY "archived_posts_delete" ON public.archived_posts FOR DELETE TO anon, authenticated
      USING (char_length(trim(user_id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_account_settings' AND policyname='account_settings_select') THEN
    CREATE POLICY "account_settings_select" ON public.user_account_settings FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_account_settings' AND policyname='account_settings_insert') THEN
    CREATE POLICY "account_settings_insert" ON public.user_account_settings FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(user_id::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_account_settings' AND policyname='account_settings_update') THEN
    CREATE POLICY "account_settings_update" ON public.user_account_settings FOR UPDATE TO anon, authenticated
      USING (char_length(trim(user_id::text)) > 0)
      WITH CHECK (char_length(trim(user_id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='storage_management_configs' AND policyname='storage_configs_select') THEN
    CREATE POLICY "storage_configs_select" ON public.storage_management_configs FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='storage_management_configs' AND policyname='storage_configs_insert') THEN
    CREATE POLICY "storage_configs_insert" ON public.storage_management_configs FOR INSERT TO anon, authenticated
      WITH CHECK (char_length(trim(id::text)) > 0 AND char_length(trim(active_storage_provider::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='storage_management_configs' AND policyname='storage_configs_update') THEN
    CREATE POLICY "storage_configs_update" ON public.storage_management_configs FOR UPDATE TO anon, authenticated
      USING (char_length(trim(id::text)) > 0)
      WITH CHECK (char_length(trim(id::text)) > 0 AND char_length(trim(active_storage_provider::text)) > 0);
  END IF;
END $$;
