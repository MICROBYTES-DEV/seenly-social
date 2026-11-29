/**
 * @project Seenly Social - Persistent Followers & Following Service
 * @license GPL-3.0
 */

import { supabase } from '../supabase';
import { ipTrackerService } from './ipTrackerService';
import { assertCanonicalUserId, assertProfileExistsInDb } from './seenlyDataGuard';
import { useSocialStore } from '../store/useSocialStore';

export const socialFollowService = {
  async hydrateFollowedCreators(viewerId) {
    const vid = String(viewerId || '').trim();
    if (!vid) return {};
    try {
      const [collRes, tableRes] = await Promise.all([
        supabase
          .from('collections')
          .select('document')
          .eq('collection_name', 'user_follows')
          .eq('document->>follower_id', vid),
        supabase
          .from('user_follows')
          .select('following_id')
          .eq('follower_id', vid)
      ]);

      const map = {};
      (collRes.data || []).forEach(r => {
        const fid = String(r?.document?.following_id || '').trim();
        if (fid) map[fid] = true;
      });
      (tableRes.data || []).forEach(r => {
        const fid = String(r?.following_id || '').trim();
        if (fid) map[fid] = true;
      });
      useSocialStore.getState().hydrateFollowed(map);
      return map;
    } catch {
      return {};
    }
  },

  async getFollowSummary(targetUserId, viewerId = '') {
    const tid = String(targetUserId || '').trim();
    const vid = String(viewerId || '').trim();
    if (!tid) return { followersCount: 0, followingCount: 0, isFollowing: false, followers: [], following: [] };

    try {
      const [followersRes, followingRes, tableFollowersRes, tableFollowingRes] = await Promise.all([
        supabase
          .from('collections')
          .select('document')
          .eq('collection_name', 'user_follows')
          .eq('document->>following_id', tid),
        supabase
          .from('collections')
          .select('document')
          .eq('collection_name', 'user_follows')
          .eq('document->>follower_id', tid),
        supabase
          .from('user_follows')
          .select('follower_id, follower_handle')
          .eq('following_id', tid),
        supabase
          .from('user_follows')
          .select('following_id, following_handle')
          .eq('follower_id', tid)
      ]);

      const followersMap = new Map();
      (followersRes.data || []).forEach(r => {
        if (r?.document?.follower_id) followersMap.set(String(r.document.follower_id), r.document);
      });
      (tableFollowersRes.data || []).forEach(r => {
        const fid = String(r?.follower_id || '');
        if (fid && !followersMap.has(fid)) {
          followersMap.set(fid, { follower_id: fid, follower_username: r.follower_handle || '', following_id: tid });
        }
      });

      const followingMap = new Map();
      (followingRes.data || []).forEach(r => {
        if (r?.document?.following_id) followingMap.set(String(r.document.following_id), r.document);
      });
      (tableFollowingRes.data || []).forEach(r => {
        const fid = String(r?.following_id || '');
        if (fid && !followingMap.has(fid)) {
          followingMap.set(fid, { follower_id: tid, following_id: fid, following_username: r.following_handle || '' });
        }
      });

      const followers = Array.from(followersMap.values());
      const following = Array.from(followingMap.values());
      const isFollowing = Boolean(vid && followersMap.has(vid));

      if (vid) {
        useSocialStore.getState().setFollowed(tid, isFollowing);
      }

      return {
        followersCount: followers.length,
        followingCount: following.length,
        isFollowing,
        followers,
        following
      };
    } catch (e) {
      return { followersCount: 0, followingCount: 0, isFollowing: false, followers: [], following: [] };
    }
  },

  async toggleFollow({ followerId, followerProfile = {}, targetUserId, targetProfile = {} }) {
    let fid = '';
    let tid = '';
    try {
      fid = assertCanonicalUserId(followerId, 'follower_id');
      tid = assertCanonicalUserId(targetUserId, 'following_id');
    } catch {
      return { ok: false, isFollowing: false };
    }
    if (!fid || !tid || fid === tid) return { ok: false, isFollowing: false };
    await Promise.all([assertProfileExistsInDb(fid), assertProfileExistsInDb(tid)]).catch(() => {});

    const relId = `follow_${fid}__${tid}`;
    const nowIso = new Date().toISOString();

    try {
      const [{ data: existingColl }, { data: existingRow }] = await Promise.all([
        supabase
          .from('collections')
          .select('id')
          .eq('collection_name', 'user_follows')
          .eq('id', relId)
          .maybeSingle(),
        supabase
          .from('user_follows')
          .select('id')
          .eq('follower_id', fid)
          .eq('following_id', tid)
          .maybeSingle()
      ]);

      if (existingColl || existingRow) {
        const [delColl, delRow] = await Promise.all([
          supabase.from('collections').delete().eq('id', relId),
          supabase.from('user_follows').delete().eq('follower_id', fid).eq('following_id', tid)
        ]);
        if (delColl.error && delRow.error) throw delColl.error;

        useSocialStore.getState().setFollowed(tid, false);
        ipTrackerService.recordIpActivityChain({
          userId: fid,
          username: followerProfile?.username || 'user',
          feature: 'social_graph',
          action: 'unfollow_user',
          details: { target_user_id: tid, target_username: targetProfile?.username || '' }
        }).catch(() => {});
        window.dispatchEvent(new CustomEvent('seenlyFollowUpdated', { detail: { followerId: fid, targetUserId: tid, isFollowing: false } }));
        return { ok: true, isFollowing: false };
      }

      const doc = {
        follower_id: fid,
        follower_username: followerProfile?.username || '',
        follower_name: followerProfile?.name || followerProfile?.display_name || '',
        follower_avatar: followerProfile?.avatar_url || '',
        following_id: tid,
        following_username: targetProfile?.username || '',
        following_name: targetProfile?.name || targetProfile?.display_name || '',
        following_avatar: targetProfile?.avatar_url || '',
        created_at: nowIso
      };

      const [upColl, insRow] = await Promise.all([
        supabase.from('collections').upsert([{
          id: relId,
          collection_name: 'user_follows',
          document: doc,
          updated_at: nowIso
        }], { onConflict: 'id' }),
        supabase.from('user_follows').insert([{
          follower_id: fid,
          following_id: tid,
          follower_handle: followerProfile?.username || '',
          following_handle: targetProfile?.username || '',
          created_at: nowIso
        }])
      ]);

      if (upColl.error && insRow.error) throw upColl.error;

      useSocialStore.getState().setFollowed(tid, true);
      ipTrackerService.recordIpActivityChain({
        userId: fid,
        username: followerProfile?.username || 'user',
        feature: 'social_graph',
        action: 'follow_user',
        details: { target_user_id: tid, target_username: targetProfile?.username || '' }
      }).catch(() => {});

      window.dispatchEvent(new CustomEvent('seenlyFollowUpdated', { detail: { followerId: fid, targetUserId: tid, isFollowing: true } }));
      return { ok: true, isFollowing: true };
    } catch (e) {
      console.error('Follow toggle error:', e);
      return { ok: false, isFollowing: false };
    }
  }
};
