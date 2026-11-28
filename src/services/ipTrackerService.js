/**
 * @project Seenly Social - IP Address & Identity Activity Chain Tracker
 * @license GPL-3.0
 * Links every IP address -> user_id -> user_number -> username -> chronological activity chain in Supabase.
 */

import { ulid } from 'ulid';
import { supabase } from '../supabase';

let cachedIpMeta = null;
let ipFetchPromise = null;
const recentActivityCache = new Map();

export const ipTrackerService = {
  /**
   * Resolves client IP + Geo metadata once per session (zero spam).
   */
  async getClientIpMeta() {
    if (cachedIpMeta) return cachedIpMeta;
    try {
      const stored = sessionStorage.getItem('seenly_ip_meta_cache');
      if (stored) {
        cachedIpMeta = JSON.parse(stored);
        return cachedIpMeta;
      }
    } catch (e) {}

    if (ipFetchPromise) return ipFetchPromise;

    ipFetchPromise = (async () => {
      try {
        const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(3500) });
        if (res.ok) {
          const data = await res.json();
          cachedIpMeta = {
            ip_address: data.ip || 'unknown',
            city: data.city || '',
            region: data.region || '',
            country: data.country_name || '',
            isp: data.org || '',
            network: data.asn || ''
          };
          try {
            sessionStorage.setItem('seenly_ip_meta_cache', JSON.stringify(cachedIpMeta));
          } catch (e) {}
          return cachedIpMeta;
        }
      } catch (e) {}

      cachedIpMeta = {
        ip_address: 'local_or_masked',
        city: '',
        region: '',
        country: '',
        isp: '',
        network: ''
      };
      return cachedIpMeta;
    })();

    return ipFetchPromise;
  },

  /**
   * Records structured trace into `audit_traces` (deduplicated 60s window; prevents DB flooding).
   */
  async recordIpActivityChain({ userId, username = '', userNumber = null, action, feature = 'security', details = {} }) {
    try {
      const uid = String(userId || localStorage.getItem('adminId') || 'anonymous').trim();
      const uname = String(username || localStorage.getItem('userHandle') || 'guest').trim();
      const dedupeKey = `${uid}:${feature}:${action}`;
      const nowMs = Date.now();
      const lastTs = recentActivityCache.get(dedupeKey) || 0;
      if (nowMs - lastTs < 60000) return null;
      recentActivityCache.set(dedupeKey, nowMs);

      const meta = await this.getClientIpMeta();
      const ua = typeof window !== 'undefined' ? window.navigator.userAgent : '';
      const nowIso = new Date().toISOString();
      const entryId = `trc_${ulid()}`;
      const device = /android/i.test(ua) ? 'Android' : /iphone|ipad/i.test(ua) ? 'iOS' : /windows/i.test(ua) ? 'Windows PC' : 'Web';

      const chainRecord = {
        id: entryId,
        ip_address: meta.ip_address,
        user_id: uid,
        user_number: userNumber,
        username: uname,
        city: meta.city,
        region: meta.region,
        country: meta.country,
        device,
        feature,
        action,
        details,
        timestamp: nowIso
      };

      await supabase.from('audit_traces').insert([{
        id: entryId,
        actor_id: uid,
        entity_type: feature,
        entity_id: uid,
        action,
        details: chainRecord
      }]);

      return chainRecord;
    } catch (e) {
      return null;
    }
  },

  async getIpActivityChain(limit = 120) {
    try {
      const { data, error } = await supabase
        .from('audit_traces')
        .select('id, actor_id, entity_type, action, details, created_at')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data || []).map((row) => ({
        ...(row.details && typeof row.details === 'object' ? row.details : {}),
        id: row.id,
        user_id: row.details?.user_id || row.actor_id,
        feature: row.details?.feature || row.entity_type,
        action: row.action,
        timestamp: row.details?.timestamp || row.created_at,
        _rowId: row.id,
      }));
    } catch (e) {
      return [];
    }
  },

  async getUserIpHistory(userId, limit = 15) {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('audit_traces')
        .select('id, actor_id, entity_type, action, details, created_at')
        .eq('actor_id', String(userId).trim())
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data || [])
        .map((r) => ({
          ...(r.details && typeof r.details === 'object' ? r.details : {}),
          id: r.id,
          user_id: r.details?.user_id || r.actor_id,
          feature: r.details?.feature || r.entity_type,
          action: r.action,
          timestamp: r.details?.timestamp || r.created_at,
        }))
        .filter(Boolean);
    } catch (e) {
      return [];
    }
  }
};
