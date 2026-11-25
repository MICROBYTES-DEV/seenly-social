/**
 * @project Seenly Social - IP Address & Identity Activity Chain Tracker
 * @license GPL-3.0
 * Links every IP address -> user_id -> user_number -> username -> chronological activity chain in Supabase.
 */

import { supabase } from '../supabase';

let cachedIpMeta = null;
let ipFetchPromise = null;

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
   * Records an IP-linked activity into `collections(ip_activity_chain)` + `feature_activity_logs`.
   */
  async recordIpActivityChain({ userId, username = '', userNumber = null, action, feature = 'security', details = {} }) {
    try {
      const uid = String(userId || localStorage.getItem('adminId') || 'anonymous').trim();
      const uname = String(username || localStorage.getItem('userHandle') || 'guest').trim();
      const meta = await this.getClientIpMeta();
      const ua = typeof window !== 'undefined' ? window.navigator.userAgent : '';
      const nowIso = new Date().toISOString();
      const entryId = `ip_${uid}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      const chainRecord = {
        id: entryId,
        ip_address: meta.ip_address,
        user_id: uid,
        user_number: userNumber,
        username: uname,
        city: meta.city,
        region: meta.region,
        country: meta.country,
        isp: meta.isp,
        device: /android/i.test(ua) ? 'Android' : /iphone|ipad/i.test(ua) ? 'iOS' : /windows/i.test(ua) ? 'Windows PC' : 'Web',
        user_agent: ua.slice(0, 220),
        feature,
        action,
        details,
        timestamp: nowIso
      };

      await Promise.all([
        supabase.from('collections').insert([{
          id: entryId,
          collection_name: 'ip_activity_chain',
          document: chainRecord,
          updated_at: nowIso
        }]),
        supabase.from('feature_activity_logs').insert([{
          user_id: uid,
          username: uname,
          feature_name: feature,
          action,
          details: {
            ip_address: meta.ip_address,
            location: [meta.city, meta.country].filter(Boolean).join(', '),
            ...details
          },
          device: chainRecord.device
        }])
      ]);

      return chainRecord;
    } catch (e) {
      return null;
    }
  },

  async getIpActivityChain(limit = 120) {
    try {
      const { data, error } = await supabase
        .from('collections')
        .select('*')
        .eq('collection_name', 'ip_activity_chain')
        .order('updated_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data || []).map(row => ({ ...(row.document || {}), _rowId: row.id }));
    } catch (e) {
      return [];
    }
  },

  async getUserIpHistory(userId, limit = 15) {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('collections')
        .select('document')
        .eq('collection_name', 'ip_activity_chain')
        .eq('document->>user_id', String(userId).trim())
        .order('updated_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data || []).map(r => r.document).filter(Boolean);
    } catch (e) {
      return [];
    }
  }
};
