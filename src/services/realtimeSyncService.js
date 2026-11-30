/**
 * @project Seenly Social - Multiplexed Realtime Live Mirror Engine
 * @license GPL-3.0
 * Single-channel multiplexed live sync (Supabase Realtime + same-device BroadcastChannel).
 * Zero over-requests: 1 shared WebSocket channel instead of 6 separate channels.
 */

import { supabase } from '../supabase';

class RealtimeSyncService {
  constructor() {
    this.channel = null;
    this.bc = null;
    this.isInitialized = false;
    this.listeners = new Set();
  }

  init(userId = null) {
    if (this.isInitialized) return;
    this.isInitialized = true;
    this.setupChannel(userId);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify(event) {
    this.listeners.forEach(fn => {
      try { fn(event); } catch (e) { console.warn('Listener err', e); }
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('seenly-global-live-sync', { detail: event }));
    }
  }

  broadcastMirror(action, payload = {}) {
    const event = { type: 'mirror_action', action, ...payload };
    this.notify(event);
    try {
      this.bc?.postMessage(event);
    } catch (_) {}
    try {
      this.channel?.send({
        type: 'broadcast',
        event: 'mirror_action',
        payload: { action, ...payload }
      }).catch(() => {});
    } catch (_) {}
  }

  setupChannel() {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.bc = new BroadcastChannel('seenly_instant_mirror');
        this.bc.onmessage = (e) => {
          if (e?.data) this.notify(e.data);
        };
      } catch (_) {}
    }

    // Single multiplexed channel: collections + posts + profiles + instant broadcast
    this.channel = supabase
      .channel('seenly:live_mirror', { config: { broadcast: { self: false } } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'collections' }, (payload) => {
        const rec = payload.new || payload.old || {};
        const collectionName = rec.collection_name;
        this.notify({
          type: 'collection_change',
          collection: collectionName,
          eventType: payload.eventType,
          record: rec
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, (payload) => {
        const rec = payload.new || payload.old || {};
        this.notify({
          type: 'post_change',
          eventType: payload.eventType,
          record: rec
        });
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, (payload) => {
        this.notify({
          type: 'profile_updated',
          profile: payload.new
        });
      })
      .on('broadcast', { event: 'mirror_action' }, ({ payload }) => {
        if (payload?.action) {
          this.notify({ type: 'mirror_action', ...payload });
        }
      })
      .subscribe();
  }

  destroy() {
    if (this.channel) {
      supabase.removeChannel(this.channel);
      this.channel = null;
    }
    try { this.bc?.close(); } catch (_) {}
    this.bc = null;
    this.isInitialized = false;
  }
}

export const realtimeSyncService = new RealtimeSyncService();
