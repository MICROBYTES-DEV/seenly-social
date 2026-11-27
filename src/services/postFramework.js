/**
 * Canonical Post, Video, Post ID, Like & Comment Framework (Zod-validated + Supabase Atomic RPCs)
 * Ensures post IDs, likes, comments, and media URLs never drift, duplicate, or get lost.
 */
import { z } from 'zod';
import { supabase } from '../supabase';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

export const CanonicalPostIdSchema = z
  .string()
  .trim()
  .min(1, 'Post ID is required')
  .max(160, 'Post ID too long');

export const CreateCommentSchema = z.object({
  postId: CanonicalPostIdSchema,
  targetType: z.enum(['post', 'reel', 'news']).default('post'),
  userId: z.string().trim().min(1),
  authorName: z.string().trim().min(1).max(120).default('Seenly User'),
  authorHandle: z.string().trim().min(1).max(80).default('@user'),
  authorAvatar: z.string().trim().default(''),
  content: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
  parentId: z.string().trim().optional().nullable(),
});

export function normalizePostId(itemOrId) {
  if (!itemOrId) return '';
  if (typeof itemOrId === 'string' || typeof itemOrId === 'number') {
    return String(itemOrId).trim();
  }
  return String(
    itemOrId.id ||
      itemOrId._id ||
      itemOrId.$id ||
      itemOrId.post_id ||
      itemOrId.reel_id ||
      ''
  ).trim();
}

export function generateCanonicalId(prefix = 'post') {
  const cleanPrefix = String(prefix || 'post').replace(/[^a-z0-9_]/gi, '').toLowerCase();
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${cleanPrefix}_${Date.now()}_${rand}`;
}

export function assertPersistentMediaUrl(url) {
  const val = String(url || '').trim();
  if (!val) return '';
  if (val.startsWith('blob:')) {
    throw new Error('Temporary blob URL cannot be saved to cloud database. Please retry upload.');
  }
  return val;
}

/**
 * Atomic toggle like:
 * 1. Calls Supabase RPC toggle_post_like (atomic row insert/delete + exact count + collections sync)
 * 2. Falls back to direct post_likes table if RPC isn't available yet
 */
export async function toggleLikeCanonical({
  postId,
  userId,
  targetType = 'post',
  currentLiked = false,
  currentCount = 0,
}) {
  const cleanPostId = CanonicalPostIdSchema.parse(normalizePostId(postId));
  const cleanUserId = z.string().trim().min(1).parse(String(userId || ''));

  try {
    const { data, error } = await supabase.rpc('toggle_post_like', {
      p_post_id: cleanPostId,
      p_user_id: cleanUserId,
      p_target_type: targetType,
    });

    if (!error && data && typeof data.liked === 'boolean') {
      return {
        liked: data.liked,
        count: Number(data.count || 0),
        persisted: true,
      };
    }
  } catch (rpcErr) {
    console.warn('toggle_post_like RPC fallback:', rpcErr?.message || rpcErr);
  }

  // Fallback: direct post_likes table
  try {
    if (currentLiked) {
      await supabase
        .from('post_likes')
        .delete()
        .eq('post_id', cleanPostId)
        .eq('user_id', cleanUserId);
    } else {
      await supabase
        .from('post_likes')
        .upsert(
          [{ post_id: cleanPostId, target_type: targetType, user_id: cleanUserId }],
          { onConflict: 'post_id,user_id' }
        );
    }

    const { count } = await supabase
      .from('post_likes')
      .select('id', { count: 'exact', head: true })
      .eq('post_id', cleanPostId);

    return {
      liked: !currentLiked,
      count: typeof count === 'number' ? count : Math.max(0, currentCount + (currentLiked ? -1 : 1)),
      persisted: true,
    };
  } catch (err) {
    console.warn('post_likes fallback failed:', err?.message || err);
    return {
      liked: !currentLiked,
      count: Math.max(0, currentCount + (currentLiked ? -1 : 1)),
      persisted: false,
    };
  }
}

/**
 * Batch-fetches authoritative like counts + user's liked status for a list of post IDs.
 */
export async function fetchPostLikesMap(postIds = [], userId = '') {
  const cleanIds = [...new Set((postIds || []).map(normalizePostId).filter(Boolean))];
  if (cleanIds.length === 0) return {};

  try {
    const { data, error } = await supabase
      .from('post_likes')
      .select('post_id, user_id')
      .in('post_id', cleanIds);

    if (error || !Array.isArray(data)) return {};

    const cleanUid = String(userId || '').trim();
    const map = {};
    for (const id of cleanIds) {
      map[id] = { liked: false, count: 0 };
    }
    for (const row of data) {
      const pid = row.post_id;
      if (!map[pid]) map[pid] = { liked: false, count: 0 };
      map[pid].count += 1;
      if (cleanUid && row.user_id === cleanUid) {
        map[pid].liked = true;
      }
    }
    return map;
  } catch {
    return {};
  }
}

/**
 * Fetches comments strictly by canonical postId from post_comments (+ legacy collections mirror).
 */
export async function fetchCommentsCanonical(postId) {
  const cleanPostId = CanonicalPostIdSchema.parse(normalizePostId(postId));

  try {
    const { data, error } = await supabase
      .from('post_comments')
      .select('*')
      .eq('post_id', cleanPostId)
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      return data.map((c) => ({
        ...c,
        _id: c.id,
        text: c.content,
        reel_id: c.post_id,
      }));
    }
  } catch (err) {
    console.warn('post_comments query fallback:', err?.message || err);
  }

  // Fallback to Render backend if needed
  try {
    const res = await fetch(`${API_URL}/api/reels/${encodeURIComponent(cleanPostId)}/comments`);
    if (res.ok) {
      const json = await res.json();
      return Array.isArray(json) ? json : [];
    }
  } catch {}

  return [];
}

/**
 * Validates and persists a comment into Supabase post_comments (+ legacy collections mirror).
 */
export async function addCommentCanonical(rawInput) {
  const parsed = CreateCommentSchema.parse(rawInput);
  const commentId = generateCanonicalId('cmt');
  const nowIso = new Date().toISOString();

  const row = {
    id: commentId,
    post_id: parsed.postId,
    target_type: parsed.targetType,
    parent_id: parsed.parentId || null,
    user_id: parsed.userId,
    author_name: parsed.authorName,
    author_handle: parsed.authorHandle.startsWith('@') ? parsed.authorHandle : `@${parsed.authorHandle}`,
    author_avatar: parsed.authorAvatar || '',
    content: parsed.content,
    likes: 0,
    created_at: nowIso,
  };

  const { error } = await supabase.from('post_comments').insert([row]);
  if (error) {
    throw new Error(error.message || 'Failed to save comment to database');
  }

  // Non-blocking mirror to legacy collections table for backward compatibility
  supabase
    .from('collections')
    .upsert(
      [
        {
          id: commentId,
          collection_name: 'comments',
          document: {
            ...row,
            _id: commentId,
            reel_id: parsed.postId,
            text: parsed.content,
          },
          updated_at: nowIso,
        },
      ],
      { onConflict: 'id' }
    )
    .then(() => {})
    .catch(() => {});

  return {
    ...row,
    _id: commentId,
    text: parsed.content,
    reel_id: parsed.postId,
  };
}

export async function deleteCommentCanonical(commentId) {
  const cleanId = CanonicalPostIdSchema.parse(commentId);
  await supabase.from('post_comments').delete().eq('id', cleanId);
  await supabase.from('collections').delete().eq('id', cleanId).eq('collection_name', 'comments');
  return true;
}
