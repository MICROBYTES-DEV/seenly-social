/**
 * @project Seenly Social - Persistent Followers & Following Service
 * @license GPL-3.0
 */

import { supabase } from '../supabase';
import { ipTrackerService } from './ipTrackerService';
import { assertCanonicalUserId, assertProfileExistsInDb } from './seenlyDataGuard';

export const socialFollowService = {
  async getFollowSummary(targetUserId, viewerId = '') {
    const tid = String(targetUserId || '').trim();
    const vid = String(viewerId || '').trim();
    if (!tid) return { followersCount: 0, followingCount: 0, isFollowing: false, followers: [], following: [] };

    try {
      const [followersRes, followingRes] = await Promise.all([
        supabase
          .from('collections')
          .select('document')
          .eq('collection_name', 'user_follows')
          .eq('document->>following_id', tid),
        supabase
          .from('collections')
          .select('document')
          .eq('collection_name', 'user_follows')
          .eq('document->>follower_id', tid)
      ]);

      const followers = (followersRes.data || []).map(r => r.document).filter(Boolean);
      const following = (followingRes.data || []).map(r => r.document).filter(Boolean);
      const isFollowing = Boolean(vid && followers.some(f => String(f.follower_id) === vid));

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
      const { data: existing } = await supabase
        .from('collections')
        .select('id')
        .eq('collection_name', 'user_follows')
        .eq('id', relId)
        .maybeSingle();

      if (existing) {
        await supabase.from('collections').delete().eq('id', relId);
        await ipTrackerService.recordIpActivityChain({
          userId: fid,
          username: followerProfile?.username || 'user',
          feature: 'social_graph',
          action: 'unfollow_user',
          details: { target_user_id: tid, target_username: targetProfile?.username || '' }
        });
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

      await supabase.from('collections').upsert([{
        id: relId,
        collection_name: 'user_follows',
        document: doc,
        updated_at: nowIso
      }], { onConflict: 'id' });

      await ipTrackerService.recordIpActivityChain({
        userId: fid,
        username: followerProfile?.username || 'user',
        feature: 'social_graph',
        action: 'follow_user',
        details: { target_user_id: tid, target_username: targetProfile?.username || '' }
      });

      window.dispatchEvent(new CustomEvent('seenlyFollowUpdated', { detail: { followerId: fid, targetUserId: tid, isFollowing: true } }));
      return { ok: true, isFollowing: true };
    } catch (e) {
      console.error('Follow toggle error:', e);
      return { ok: false, isFollowing: false };
    }
  }
};
