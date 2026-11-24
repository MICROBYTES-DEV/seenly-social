/**
 * @project Seenly Social - Realtime Live Sync Engine
 * @license GPL-3.0
 * Ultra-low latency full-screen live synchronization using Supabase Realtime WebSockets.
 * Instant live sync for: Global Feed, User Posts, Clips/Reels, Live Chat, and Feature Activities.
 */

import { supabase } from '../supabase';

class RealtimeSyncService {
  constructor() {
    this.channels = [];
    this.isInitialized = false;
    this.listeners = new Set();
  }

  init(userId = null) {
    if (this.isInitialized) return;
    this.isInitialized = true;
    this.setupChannels(userId);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify(event) {
    this.listeners.forEach(fn => {
      try { fn(event); } catch (e) { console.warn('Listener err', e); }
    });
    // Global window broadcast
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('seenly-global-live-sync', { detail: event }));
    }
  }

  setupChannels(userId) {
    // 1. Global Collections Channel (Posts, Reels, Trending, News, Comments)
    const collectionsChannel = supabase
      .channel('public:collections:live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'collections' }, (payload) => {
        const collectionName = payload.new?.collection_name || payload.old?.collection_name;
        this.notify({
          type: 'collection_change',
          collection: collectionName,
          eventType: payload.eventType,
          record: payload.new || payload.old
        });
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('⚡ Seenly Realtime: Global Collections channel connected');
        }
      });
    this.channels.push(collectionsChannel);

    // 2. Global Live Chat & Instant Messages Channel
    const messagesChannel = supabase
      .channel('public:messages:live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        this.notify({
          type: 'new_message',
          message: payload.new,
          chatId: payload.new.chat_id
        });
      })
      .subscribe();
    this.channels.push(messagesChannel);

    // 3. User Profiles & Follows Channel
    const profilesChannel = supabase
      .channel('public:profiles:live')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, (payload) => {
        this.notify({
          type: 'profile_updated',
          profile: payload.new
        });
      })
      .subscribe();
    this.channels.push(profilesChannel);

    // 4. Feature Activity Logs & Realtime User Interactions
    const activityChannel = supabase
      .channel('public:feature_activity_logs:live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'feature_activity_logs' }, (payload) => {
        this.notify({
          type: 'feature_activity',
          activity: payload.new
        });
      })
      .subscribe();
    this.channels.push(activityChannel);

    // 5. Saved Reels & Saved Music Realtime Sync
    const savedReelsChannel = supabase
      .channel('public:saved_reels:live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'saved_reels' }, (payload) => {
        this.notify({
          type: 'saved_reels_change',
          eventType: payload.eventType,
          record: payload.new || payload.old
        });
      })
      .subscribe();
    this.channels.push(savedReelsChannel);

    // 6. Archived Posts Live Sync
    const archivedChannel = supabase
      .channel('public:archived_posts:live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'archived_posts' }, (payload) => {
        this.notify({
          type: 'archived_posts_change',
          eventType: payload.eventType,
          record: payload.new || payload.old
        });
      })
      .subscribe();
    this.channels.push(archivedChannel);
  }

  destroy() {
    this.channels.forEach(ch => supabase.removeChannel(ch));
    this.channels = [];
    this.isInitialized = false;
  }
}

export const realtimeSyncService = new RealtimeSyncService();
