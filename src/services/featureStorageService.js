/**
 * @project Seenly Social - Unified Feature Storage & Activity Management Service
 * @license GPL-3.0
 * Connects Supabase Database + Cloudflare R2 Storage with absolute identity consistency.
 */

import { supabase } from '../supabase';
import { ipTrackerService } from './ipTrackerService';
import { isFakeOrSyntheticId, isBannedDisplayName } from './seenlyDataGuard';

const CLOUDFLARE_R2_PUBLIC_URL = 'https://pub-08619822795846bca32d9bb9bf054717.r2.dev';
const CLOUDFLARE_R2_BUCKET = 'videostories';

// Get current client device / environment info safely
const getClientDeviceInfo = () => {
  if (typeof window === 'undefined') return 'Server';
  const ua = window.navigator.userAgent || '';
  if (/android/i.test(ua)) return 'Android App / Mobile Browser';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS Web / Mobile Safari';
  if (/windows/i.test(ua)) return 'Windows Desktop Client';
  if (/macintosh|mac os x/i.test(ua)) return 'macOS Client';
  return 'Web Client';
};

export const featureStorageService = {
  // ----------------------------------------------------
  // 1. USER IDENTITY & LOGIN RECORDING (ANTI-CORRUPTION)
  // ----------------------------------------------------
  async recordUserLogin({ userId, username, email = '' }) {
    if (!userId || !username || isFakeOrSyntheticId(userId)) return null;
    const cleanUid = String(userId).trim();
    const sessionKey = `seenly_login_recorded_${cleanUid}`;
    const persistKey = `seenly_last_login_ts_${cleanUid}`;
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(sessionKey) === '1') {
        return null;
      }
      const lastTs = typeof localStorage !== 'undefined' ? Number(localStorage.getItem(persistKey) || 0) : 0;
      if (lastTs && Date.now() - lastTs < 6 * 60 * 60 * 1000) {
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(sessionKey, '1');
        return null;
      }
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(sessionKey, '1');
      if (typeof localStorage !== 'undefined') localStorage.setItem(persistKey, String(Date.now()));
    } catch (_) {}

    const cleanUsername = String(username).trim();
    const deviceInfo = getClientDeviceInfo();
    const userAgent = typeof window !== 'undefined' ? window.navigator.userAgent : '';

    try {
      const ipMeta = await ipTrackerService.getClientIpMeta().catch(() => ({ ip_address: 'unknown' }));
      const { data, error } = await supabase
        .from('user_login_records')
        .insert([{
          user_id: cleanUid,
          username: cleanUsername,
          device_info: `${deviceInfo} • IP: ${ipMeta.ip_address || 'verified'}`,
          user_agent: userAgent,
          login_status: 'success'
        }])
        .select()
        .single();

      if (!error) {
        await ipTrackerService.recordIpActivityChain({
          userId: cleanUid,
          username: cleanUsername,
          feature: 'auth_security',
          action: 'user_login',
          details: { device: deviceInfo, email, ip_address: ipMeta.ip_address }
        });
      }
      return data;
    } catch (e) {
      console.warn('Failed to record user login:', e);
      return null;
    }
  },

  async getUserLoginRecords(userId) {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('user_login_records')
        .select('*')
        .eq('user_id', String(userId).trim())
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data || [];
    } catch (e) {
      console.warn('Failed to fetch user login records:', e);
      return [];
    }
  },

  // ----------------------------------------------------
  // 2. UNIFIED FEATURE ACTIVITY LOGGING
  // ----------------------------------------------------
  async logFeatureActivity({ userId, username, featureName, action, details = {} }) {
    if (!userId || isFakeOrSyntheticId(userId)) return;
    try {
      await supabase.from('feature_activity_logs').insert([{
        user_id: String(userId).trim(),
        username: String(username || 'user').trim(),
        feature_name: featureName,
        action,
        details,
        device: getClientDeviceInfo()
      }]);
    } catch (e) {
      // Non-blocking log write
    }
  },

  async getAllFeatureActivityLogs(limit = 60) {
    try {
      const { data, error } = await supabase
        .from('feature_activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data || [];
    } catch (e) {
      console.warn('Error fetching all feature logs:', e);
      return [];
    }
  },

  async getUserActivityLogs(userId, limit = 30) {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('feature_activity_logs')
        .select('*')
        .eq('user_id', String(userId).trim())
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data || [];
    } catch (e) {
      return [];
    }
  },

  // ----------------------------------------------------
  // 3. SAVED REELS / CLIPS FEATURE
  // ----------------------------------------------------
  async getSavedReels(userId) {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('saved_reels')
        .select('*')
        .eq('user_id', String(userId).trim())
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(r => ({
        ...r.reel_data,
        saved_id: r.id,
        saved_at: r.created_at,
        storage_source: r.storage_source
      }));
    } catch (e) {
      console.warn('Failed to fetch saved reels:', e);
      // Fallback to local storage if network offline
      try {
        const local = localStorage.getItem(`seenly_saved_reels_${userId}`);
        return local ? JSON.parse(local) : [];
      } catch (err) {
        return [];
      }
    }
  },

  async saveReel({ userId, username, reelId, reelData }) {
    if (!userId || !reelId || isFakeOrSyntheticId(userId)) return false;
    const cleanUid = String(userId).trim();
    const cleanReelId = String(reelId).trim();
    try {
      await supabase
        .from('saved_reels')
        .upsert([{
          user_id: cleanUid,
          reel_id: cleanReelId,
          reel_data: reelData || {},
          storage_source: 'cloudflare_r2'
        }], { onConflict: 'user_id,reel_id' });

      await this.logFeatureActivity({
        userId: cleanUid,
        username,
        featureName: 'reels',
        action: 'save_reel',
        details: { reel_id: cleanReelId, title: reelData?.title || 'Clip' }
      });

      // Update local cache
      try {
        const existing = await this.getSavedReels(cleanUid);
        localStorage.setItem(`seenly_saved_reels_${cleanUid}`, JSON.stringify(existing));
      } catch (_) {}

      return true;
    } catch (e) {
      console.error('Error saving reel:', e);
      return false;
    }
  },

  async unsaveReel(userId, reelId, username = '') {
    if (!userId || !reelId) return false;
    const cleanUid = String(userId).trim();
    const cleanReelId = String(reelId).trim();
    try {
      await supabase
        .from('saved_reels')
        .delete()
        .eq('user_id', cleanUid)
        .eq('reel_id', cleanReelId);

      await this.logFeatureActivity({
        userId: cleanUid,
        username,
        featureName: 'reels',
        action: 'unsave_reel',
        details: { reel_id: cleanReelId }
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  // ----------------------------------------------------
  // 4. SAVED MUSIC & APPLIED MUSIC FEATURE
  // ----------------------------------------------------
  async getSavedMusic(userId) {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('saved_music')
        .select('*')
        .eq('user_id', String(userId).trim())
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (e) {
      console.warn('Failed to load saved music:', e);
      return [];
    }
  },

  async saveMusic({ userId, username, track }) {
    if (!userId || !track || isFakeOrSyntheticId(userId)) return false;
    const cleanUid = String(userId).trim();
    const trackId = String(track.id || track._id || track.title).trim();

    try {
      await supabase
        .from('saved_music')
        .upsert([{
          user_id: cleanUid,
          track_id: trackId,
          title: track.title || 'Untitled Track',
          artist: track.artist || 'Seenly Audio',
          audio_url: track.audio_url || track.url || '',
          cover_url: track.cover_url || track.thumbnail || '',
          storage_source: 'cloudflare_r2'
        }], { onConflict: 'user_id,track_id' });

      await this.logFeatureActivity({
        userId: cleanUid,
        username,
        featureName: 'music',
        action: 'save_music_track',
        details: { track_id: trackId, title: track.title }
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  async unsaveMusic(userId, trackId, username = '') {
    if (!userId || !trackId) return false;
    try {
      await supabase
        .from('saved_music')
        .delete()
        .eq('user_id', String(userId).trim())
        .eq('track_id', String(trackId).trim());

      await this.logFeatureActivity({
        userId: String(userId).trim(),
        username,
        featureName: 'music',
        action: 'unsave_music_track',
        details: { track_id: trackId }
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  async applyMusicTrack(userId, username, track) {
    try {
      const payload = {
        id: track.id || track._id || track.track_id,
        title: track.title,
        artist: track.artist || 'Artist',
        audio_url: track.audio_url || track.url,
        cover_url: track.cover_url || track.thumbnail || '',
        applied_at: new Date().toISOString()
      };

      if (userId) {
        const cleanUid = String(userId).trim();
        await Promise.all([
          supabase.from('collections').upsert([{
            id: `applied_music_${cleanUid}`,
            collection_name: 'user_applied_music',
            document: { user_id: cleanUid, username, ...payload },
            updated_at: payload.applied_at
          }], { onConflict: 'id' }),
          this.logFeatureActivity({
            userId: cleanUid,
            username,
            featureName: 'music',
            action: 'apply_music_to_media',
            details: payload
          })
        ]);
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  async getAppliedMusicTrackCloud(userId) {
    if (!userId) return null;
    try {
      const { data } = await supabase
        .from('collections')
        .select('document')
        .eq('collection_name', 'user_applied_music')
        .eq('id', `applied_music_${String(userId).trim()}`)
        .maybeSingle();
      return data?.document || null;
    } catch (e) {
      return null;
    }
  },

  getAppliedMusicTrack() {
    return null;
  },

  // ----------------------------------------------------
  // 5. POST ARCHIVING FEATURE (ARCHIVE / RESTORE)
  // ----------------------------------------------------
  async getArchivedPosts(userId) {
    if (!userId) return [];
    try {
      const { data, error } = await supabase
        .from('archived_posts')
        .select('*')
        .eq('user_id', String(userId).trim())
        .order('archived_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(row => ({
        ...row.post_data,
        archive_id: row.id,
        archived_at: row.archived_at
      }));
    } catch (e) {
      console.warn('Error getting archived posts:', e);
      return [];
    }
  },

  async archivePost({ userId, username, postId, postData }) {
    if (!userId || !postId || isFakeOrSyntheticId(userId)) return false;
    const cleanUid = String(userId).trim();
    const cleanPostId = String(postId).trim();
    try {
      await supabase
        .from('archived_posts')
        .upsert([{
          user_id: cleanUid,
          post_id: cleanPostId,
          post_data: postData || {}
        }], { onConflict: 'user_id,post_id' });

      await this.logFeatureActivity({
        userId: cleanUid,
        username,
        featureName: 'posts',
        action: 'archive_post',
        details: { post_id: cleanPostId, caption: postData?.caption?.slice(0, 50) }
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  async unarchivePost(userId, postId, username = '') {
    if (!userId || !postId) return false;
    try {
      await supabase
        .from('archived_posts')
        .delete()
        .eq('user_id', String(userId).trim())
        .eq('post_id', String(postId).trim());

      await this.logFeatureActivity({
        userId: String(userId).trim(),
        username,
        featureName: 'posts',
        action: 'restore_archived_post',
        details: { post_id: postId }
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  // ----------------------------------------------------
  // 6. USER ACCOUNT FEATURE SETTINGS & TOOLS
  // ----------------------------------------------------
  async getUserSettings(userId, username = '') {
    if (!userId || isFakeOrSyntheticId(userId) || isBannedDisplayName(username)) {
      return this.getDefaultSettings();
    }
    const cleanUid = String(userId).trim();
    const safeUsername = String(username || '').trim().toLowerCase().replace(/^@+/, '');
    try {
      const [{ data }, { data: ext }] = await Promise.all([
        supabase.from('user_account_settings').select('*').eq('user_id', cleanUid).maybeSingle(),
        supabase.from('collections').select('document').eq('collection_name', 'user_account_settings_ext').eq('id', cleanUid).maybeSingle()
      ]);

      const merged = {
        ...this.getDefaultSettings(),
        ...(data || {}),
        ...(ext?.document || {}),
        user_id: cleanUid,
        username: data?.username || (safeUsername && safeUsername !== 'loading...' ? safeUsername : 'member')
      };

      if (!data) {
        const { data: prof } = await supabase.from('profiles').select('id, username').eq('id', cleanUid).maybeSingle();
        if (prof?.id) {
          await supabase.from('user_account_settings').upsert([{
            user_id: cleanUid,
            username: prof.username || merged.username,
            privacy_mode: merged.privacy_mode,
            save_watch_history: merged.save_watch_history,
            auto_play_reels: merged.auto_play_reels,
            high_quality_media: merged.high_quality_media,
            preferred_storage: merged.preferred_storage,
            notifications_enabled: merged.notifications_enabled,
            updated_at: new Date().toISOString()
          }], { onConflict: 'user_id' });
        }
      }
      return merged;
    } catch (e) {
      try {
        const cached = localStorage.getItem(`seenly_user_settings_${cleanUid}`);
        if (cached) return { ...this.getDefaultSettings(), ...JSON.parse(cached) };
      } catch (err) {}
      return this.getDefaultSettings();
    }
  },

  async updateUserSettings(userId, settings, username = '') {
    if (!userId || isFakeOrSyntheticId(userId) || isBannedDisplayName(username)) return false;
    const cleanUid = String(userId).trim();
    const nowIso = new Date().toISOString();
    const fullSettings = { ...this.getDefaultSettings(), ...settings };

    try {
      localStorage.setItem(`seenly_user_settings_${cleanUid}`, JSON.stringify(fullSettings));
    } catch (e) {}

    try {
      const corePayload = {
        user_id: cleanUid,
        username: username || fullSettings.username || 'user',
        privacy_mode: fullSettings.privacy_mode || 'public',
        save_watch_history: Boolean(fullSettings.save_watch_history),
        auto_play_reels: Boolean(fullSettings.auto_play_reels),
        high_quality_media: Boolean(fullSettings.high_quality_media),
        preferred_storage: fullSettings.preferred_storage || 'cloudflare_r2',
        notifications_enabled: Boolean(fullSettings.notifications_enabled),
        updated_at: nowIso
      };

      const extPayload = {
        language: fullSettings.language || 'en',
        allow_messages_from: fullSettings.allow_messages_from || 'everyone',
        show_activity_status: fullSettings.show_activity_status ?? true,
        data_saver: Boolean(fullSettings.data_saver),
        notify_likes_comments: fullSettings.notify_likes_comments ?? true,
        notify_messages: fullSettings.notify_messages ?? true,
        notify_trending: fullSettings.notify_trending ?? true,
        updated_at: nowIso
      };

      const [coreRes, extRes] = await Promise.all([
        supabase.from('user_account_settings').upsert([corePayload], { onConflict: 'user_id' }),
        supabase.from('collections').upsert([{
          id: cleanUid,
          collection_name: 'user_account_settings_ext',
          document: extPayload,
          updated_at: nowIso
        }], { onConflict: 'id' })
      ]);

      if (!coreRes.error && !extRes.error) {
        await this.logFeatureActivity({
          userId: cleanUid,
          username,
          featureName: 'account_settings',
          action: 'update_settings',
          details: settings
        });
        return true;
      }
      return !coreRes.error;
    } catch (e) {
      return false;
    }
  },

  getDefaultSettings() {
    return {
      privacy_mode: 'public',
      save_watch_history: true,
      auto_play_reels: true,
      high_quality_media: true,
      preferred_storage: 'cloudflare_r2',
      notifications_enabled: true,
      language: 'en',
      allow_messages_from: 'everyone',
      show_activity_status: true,
      data_saver: false,
      notify_likes_comments: true,
      notify_messages: true,
      notify_trending: true
    };
  },

  // ----------------------------------------------------
  // 7. ADMIN STORAGE & ACTIVITY DASHBOARD CONTROLS
  // ----------------------------------------------------
  async getStorageManagementConfig() {
    try {
      const { data, error } = await supabase
        .from('storage_management_configs')
        .select('*')
        .eq('id', 'main_storage_config')
        .maybeSingle();
      if (data) return data;
      return {
        active_storage_provider: 'cloudflare_r2',
        r2_bucket: CLOUDFLARE_R2_BUCKET,
        r2_public_url: CLOUDFLARE_R2_PUBLIC_URL,
        max_clip_size_mb: 50,
        max_music_size_mb: 15,
        max_image_size_mb: 10,
        storage_quotas: {
          reels_allocated_gb: 100,
          music_allocated_gb: 50,
          posts_allocated_gb: 50
        }
      };
    } catch (e) {
      return null;
    }
  },

  async updateStorageManagementConfig(config) {
    try {
      const { data, error } = await supabase
        .from('storage_management_configs')
        .upsert([{
          id: 'main_storage_config',
          ...config,
          updated_at: new Date().toISOString()
        }]);
      return !error;
    } catch (e) {
      return false;
    }
  },

  async getFeatureStorageStats() {
    try {
      const [
        reelsRes,
        musicRes,
        archivedRes,
        pyqRes,
        settingsRes,
        loginRes,
        logsRes,
        profilesRes
      ] = await Promise.all([
        supabase.from('saved_reels').select('id', { count: 'exact', head: true }),
        supabase.from('saved_music').select('id', { count: 'exact', head: true }),
        supabase.from('archived_posts').select('id', { count: 'exact', head: true }),
        supabase.from('pyq_documents').select('id', { count: 'exact', head: true }),
        supabase.from('user_account_settings').select('user_id', { count: 'exact', head: true }),
        supabase.from('user_login_records').select('id', { count: 'exact', head: true }),
        supabase.from('feature_activity_logs').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true })
      ]);

      return {
        r2_bucket: CLOUDFLARE_R2_BUCKET,
        r2_public_url: CLOUDFLARE_R2_PUBLIC_URL,
        saved_reels_count: reelsRes.count || 0,
        saved_music_count: musicRes.count || 0,
        archived_posts_count: archivedRes.count || 0,
        pyq_documents_count: pyqRes.count || 0,
        user_settings_count: settingsRes.count || 0,
        login_sessions_recorded: loginRes.count || 0,
        total_feature_activities: logsRes.count || 0,
        canonical_profiles_count: profilesRes.count || 0,
        status: 'Active & Synchronized'
      };
    } catch (e) {
      return {
        status: 'Local Mode',
        saved_reels_count: 0,
        saved_music_count: 0,
        archived_posts_count: 0,
        pyq_documents_count: 0,
        user_settings_count: 0,
        login_sessions_recorded: 0,
        total_feature_activities: 0
      };
    }
  },

  // ----------------------------------------------------
  // 8. ADMIN AUDIT LOGS & SECURE CONNECTION RECORDS
  // ----------------------------------------------------
  async logAdminAudit({ adminId, adminName, adminEmail, actionType, targetType = 'system', targetId = '', details = {} }) {
    const uid = String(adminId || localStorage.getItem('adminId') || 'root_admin').trim();
    const uname = String(adminName || localStorage.getItem('userName') || localStorage.getItem('userHandle') || 'Root Admin').trim();
    const uemail = String(adminEmail || localStorage.getItem('userEmail') || '').trim();
    try {
      await supabase.from('feature_activity_logs').insert([{
        user_id: uid,
        username: uname,
        feature_name: 'admin_audit',
        action: actionType,
        details: {
          admin_email: uemail,
          target_type: targetType,
          target_id: targetId,
          ...details
        },
        device: getClientDeviceInfo()
      }]);
    } catch (e) {
      console.warn('Admin audit log write failed:', e);
    }
  },

  async getAdminAuditLogs(limit = 100) {
    try {
      const { data, error } = await supabase
        .from('feature_activity_logs')
        .select('*')
        .eq('feature_name', 'admin_audit')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data || [];
    } catch (e) {
      return [];
    }
  },

  async getAllLoginRecords(limit = 100) {
    try {
      const { data, error } = await supabase
        .from('user_login_records')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data || [];
    } catch (e) {
      return [];
    }
  },

  // ----------------------------------------------------
  // 9. SEPARATE FEATURE LIBRARIES & STORAGE INSPECTOR
  // ----------------------------------------------------
  async getLibraryTableData(tableName, limit = 60) {
    const allowed = ['saved_reels', 'saved_music', 'archived_posts', 'pyq_documents', 'user_account_settings', 'storage_management_configs'];
    if (!allowed.includes(tableName)) return [];
    try {
      const orderCol = tableName === 'user_account_settings' || tableName === 'storage_management_configs' ? 'updated_at' : 'created_at';
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .order(orderCol, { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data || [];
    } catch (e) {
      console.warn(`Failed to load library ${tableName}:`, e);
      return [];
    }
  },

  async deleteLibraryRecord(tableName, recordId, adminInfo = {}) {
    const allowed = ['saved_reels', 'saved_music', 'archived_posts', 'pyq_documents'];
    if (!allowed.includes(tableName) || !recordId) return false;
    try {
      const { error } = await supabase.from(tableName).delete().eq('id', recordId);
      if (error) throw error;
      await this.logAdminAudit({
        ...adminInfo,
        actionType: `delete_${tableName}_record`,
        targetType: tableName,
        targetId: String(recordId),
        details: { table: tableName }
      });
      return true;
    } catch (e) {
      return false;
    }
  },

  // ----------------------------------------------------
  // 10. CANONICAL USERS, ID VERIFICATION & PERMISSIONS
  // ----------------------------------------------------
  async getAllUsersWithPermissions() {
    try {
      const [profilesRes, adminsRes, settingsRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('collections').select('*').eq('collection_name', 'admins'),
        supabase.from('user_account_settings').select('*')
      ]);

      const settingsMap = new Map((settingsRes.data || []).map(s => [String(s.user_id), s]));
      const adminsMap = new Map((adminsRes.data || []).map(a => [String(a.id), a.document || {}]));
      const merged = new Map();

      for (const p of (profilesRes.data || [])) {
        const adm = adminsMap.get(String(p.id)) || {};
        const st = settingsMap.get(String(p.id)) || {};
        const perms = adm.permissions || st.permissions || {
          can_upload_reels: true,
          can_post_news: true,
          can_manage_pyq: adm.role === 'superadmin' || adm.role === 'admin',
          can_use_music_hub: true,
          can_edit_storage: adm.role === 'superadmin',
          can_moderate_comments: adm.role === 'superadmin' || adm.role === 'admin' || adm.role === 'moderator'
        };
        merged.set(String(p.id), {
          id: p.id,
          username: p.username || adm.username || '',
          name: p.display_name || adm.name || p.username || 'User',
          email: adm.email || '',
          avatar_url: p.avatar_url || adm.avatar_url || '',
          role: adm.role || 'author',
          badge_type: adm.badge_type || null,
          is_verified: Boolean(adm.is_verified || adm.badge_type),
          is_banned: Boolean(adm.is_banned),
          permissions: perms,
          created_at: p.created_at
        });
      }

      for (const [id, adm] of adminsMap.entries()) {
        if (!merged.has(id)) {
          const st = settingsMap.get(id) || {};
          merged.set(id, {
            id,
            username: adm.username || (adm.email ? adm.email.split('@')[0] : id),
            name: adm.name || adm.username || 'User',
            email: adm.email || '',
            avatar_url: adm.avatar_url || '',
            role: adm.role || 'author',
            badge_type: adm.badge_type || null,
            is_verified: Boolean(adm.is_verified || adm.badge_type),
            is_banned: Boolean(adm.is_banned),
            permissions: adm.permissions || st.permissions || {
              can_upload_reels: true,
              can_post_news: true,
              can_manage_pyq: false,
              can_use_music_hub: true,
              can_edit_storage: false,
              can_moderate_comments: false
            }
          });
        }
      }

      return Array.from(merged.values());
    } catch (e) {
      console.warn('Error fetching users with permissions:', e);
      return [];
    }
  },

  async updateUserVerificationAndPermissions({ targetUserId, updates, adminInfo = {} }) {
    if (!targetUserId) return false;
    const cleanId = String(targetUserId).trim();
    try {
      const { data: existingAdm } = await supabase
        .from('collections')
        .select('*')
        .eq('collection_name', 'admins')
        .eq('id', cleanId)
        .maybeSingle();

      const currentDoc = existingAdm?.document || {};
      const nextDoc = {
        ...currentDoc,
        ...updates,
        updated_at: new Date().toISOString()
      };

      if (existingAdm) {
        await supabase
          .from('collections')
          .update({ document: nextDoc, updated_at: new Date().toISOString() })
          .eq('id', cleanId);
      } else {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', cleanId).maybeSingle();
        await supabase.from('collections').insert([{
          id: cleanId,
          collection_name: 'admins',
          document: {
            username: prof?.username || cleanId,
            name: prof?.display_name || prof?.username || 'User',
            avatar_url: prof?.avatar_url || '',
            ...nextDoc
          },
          updated_at: new Date().toISOString()
        }]);
      }

      // Sync permissions into user_account_settings if provided
      if (updates.permissions) {
        await supabase.from('user_account_settings').upsert([{
          user_id: cleanId,
          preferred_storage: 'cloudflare_r2',
          updated_at: new Date().toISOString()
        }], { onConflict: 'user_id' });
      }

      await this.logAdminAudit({
        ...adminInfo,
        actionType: updates.badge_type !== undefined ? 'update_id_verification' : updates.permissions ? 'update_user_permissions' : 'update_user_role',
        targetType: 'user',
        targetId: cleanId,
        details: updates
      });

      return true;
    } catch (e) {
      console.error('Failed to update verification/permissions:', e);
      return false;
    }
  },

  // ----------------------------------------------------
  // 11. LIVE SITE SETTINGS SYNC (SUPABASE + REALTIME)
  // ----------------------------------------------------
  async saveSiteSettingsToDb(settingsObj, adminInfo = {}) {
    try {
      const payload = {
        ...settingsObj,
        updated_at: new Date().toISOString()
      };
      await supabase.from('collections').upsert([{
        id: 'global_site_settings',
        collection_name: 'settings',
        document: payload,
        updated_at: new Date().toISOString()
      }], { onConflict: 'id' });

      await this.logAdminAudit({
        ...adminInfo,
        actionType: 'update_site_settings',
        targetType: 'settings',
        targetId: 'global_site_settings',
        details: settingsObj
      });
      return true;
    } catch (e) {
      console.warn('Failed to save site settings to Supabase:', e);
      return false;
    }
  },

  async loadSiteSettingsFromDb() {
    try {
      const { data } = await supabase
        .from('collections')
        .select('document')
        .eq('collection_name', 'settings')
        .eq('id', 'global_site_settings')
        .maybeSingle();
      return data?.document || null;
    } catch (e) {
      return null;
    }
  }
};
