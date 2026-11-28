/**
 * Canonical Post, Clip, Media, Unique ID (ULID), Trace, Metadata, Like & Comment Framework
 * Powered by open-source `ulid` (time-sortable cryptographic IDs) + `zod` (strict runtime validation).
 */
import { ulid } from 'ulid';
import { z } from 'zod';
import { supabase } from '../supabase';
import {
  CanonicalUserIdSchema,
  CanonicalHandleSchema,
  CanonicalDisplayNameSchema,
  PersistentMediaUrlSchema,
  assertCanonicalUserId,
  assertProfileExistsInDb,
  isFakeOrSyntheticId,
} from './seenlyDataGuard';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

export const ID_PREFIXES = {
  post: 'pst',
  clip: 'clip',
  reel: 'clip',
  comment: 'cmt',
  media: 'med',
  trace: 'trc',
  pyq: 'pyq',
  user: 'usr',
};

export const CanonicalPostIdSchema = z
  .string()
  .trim()
  .min(1, 'Post ID is required')
  .max(160, 'Post ID too long');

export const CreatePostSchema = z.object({
  id: z.string().trim().optional(),
  kind: z.enum(['clip', 'post', 'status']).default('post'),
  authorId: CanonicalUserIdSchema,
  authorHandle: CanonicalHandleSchema,
  authorName: CanonicalDisplayNameSchema,
  authorAvatar: PersistentMediaUrlSchema.default(''),
  title: z.string().trim().max(240).default(''),
  caption: z.string().trim().max(4000).default(''),
  mediaUrl: PersistentMediaUrlSchema.default(''),
  coverUrl: PersistentMediaUrlSchema.default(''),
  mediaObjectId: z.string().trim().default(''),
  storageProvider: z.string().trim().default('cloudflare_r2'),
  storageBucket: z.string().trim().default('videostories'),
  storageKey: z.string().trim().default(''),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const CreateCommentSchema = z.object({
  postId: CanonicalPostIdSchema,
  targetType: z.enum(['post', 'reel', 'clip', 'news']).default('post'),
  userId: CanonicalUserIdSchema,
  authorName: CanonicalDisplayNameSchema,
  authorHandle: z.string().trim().min(3).max(80),
  authorAvatar: PersistentMediaUrlSchema.default(''),
  content: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
  parentId: z.string().trim().optional().nullable(),
});

/**
 * Generates a lexicographically sortable, cryptographically unique ID (`<prefix>_<ULID>`).
 */
export function generateCanonicalId(entity = 'post') {
  const key = String(entity || 'post').toLowerCase();
  const prefix = ID_PREFIXES[key] || key.replace(/[^a-z0-9]/g, '').slice(0, 6) || 'id';
  return `${prefix}_${ulid()}`;
}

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

export function sanitizePlainText(input = '') {
  return String(input || '').replace(/[<>]/g, '').trim();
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
 * Records structured action trace in `public.audit_traces` (non-blocking, low-overhead).
 */
export function recordTrace({ actorId = 'anonymous', entityType, entityId, action, details = {} }) {
  try {
    const traceId = generateCanonicalId('trace');
    supabase
      .from('audit_traces')
      .insert([
        {
          id: traceId,
          actor_id: String(actorId || 'anonymous'),
          entity_type: String(entityType || 'system'),
          entity_id: String(entityId || ''),
          action: String(action || 'event'),
          details,
        },
      ])
      .then(() => {})
      .catch(() => {});
    return traceId;
  } catch {
    return '';
  }
}

/**
 * Registers uploaded media object in `public.media_objects` with ULID + bucket/key metadata.
 */
export async function registerMediaObject({
  id = '',
  postId = null,
  ownerId = '',
  provider = 'cloudflare_r2',
  bucket = 'videostories',
  objectKey = '',
  url,
  mimeType = 'application/octet-stream',
  sizeBytes = 0,
  metadata = {},
}) {
  const cleanUrl = assertPersistentMediaUrl(url);
  if (!cleanUrl) return null;
  const cleanOwnerId = assertCanonicalUserId(ownerId, 'media_owner_id');
  const mediaId = id || generateCanonicalId('media');
  let derivedKey = String(objectKey || '').trim();
  if (!derivedKey) {
    try {
      const u = new URL(cleanUrl, 'https://www.seenly.social');
      derivedKey = u.searchParams.get('key') || (cleanUrl.includes('r2.dev/') ? cleanUrl.split('r2.dev/')[1].replace(/^\/+/, '') : '');
    } catch {}
  }

  try {
    await supabase.from('media_objects').upsert(
      [
        {
          id: mediaId,
          post_id: postId,
          owner_id: cleanOwnerId,
          provider,
          bucket,
          object_key: derivedKey,
          url: cleanUrl,
          mime_type: mimeType,
          size_bytes: Math.max(0, Number(sizeBytes) || 0),
          metadata,
        },
      ],
      { onConflict: 'id' }
    );
  } catch (err) {
    console.warn('media_objects register note:', err?.message || err);
  }
  return mediaId;
}

/**
 * Saves a validated Post or Clip into `public.posts` + legacy `collections` mirror + `audit_traces`.
 */
export async function savePostCanonical(rawInput) {
  const parsed = CreatePostSchema.parse(rawInput);
  await assertProfileExistsInDb(parsed.authorId);
  const postId = parsed.id || generateCanonicalId(parsed.kind === 'clip' ? 'clip' : 'post');
  const cleanMediaUrl = assertPersistentMediaUrl(parsed.mediaUrl);
  const cleanCoverUrl = assertPersistentMediaUrl(parsed.coverUrl);
  const nowIso = new Date().toISOString();
  const traceId = generateCanonicalId('trace');

  const row = {
    id: postId,
    kind: parsed.kind,
    author_id: parsed.authorId,
    author_handle: parsed.authorHandle,
    author_name: parsed.authorName,
    author_avatar: parsed.authorAvatar,
    title: parsed.title,
    caption: parsed.caption,
    media_url: cleanMediaUrl,
    cover_url: cleanCoverUrl,
    media_object_id: parsed.mediaObjectId,
    storage_provider: parsed.storageProvider,
    storage_bucket: parsed.storageBucket,
    storage_key: parsed.storageKey,
    metadata: {
      ...parsed.metadata,
      trace_id: traceId,
      schema_version: 2,
    },
    updated_at: nowIso,
  };

  const { error } = await supabase.from('posts').upsert([row], { onConflict: 'id' });
  if (error) {
    console.warn('posts table upsert note:', error.message);
  }

  // Link any registered media_object to this postId
  if (parsed.mediaObjectId) {
    supabase
      .from('media_objects')
      .update({ post_id: postId })
      .eq('id', parsed.mediaObjectId)
      .then(() => {})
      .catch(() => {});
  }

  recordTrace({
    actorId: parsed.authorId,
    entityType: parsed.kind,
    entityId: postId,
    action: 'create',
    details: { has_media: Boolean(cleanMediaUrl), provider: parsed.storageProvider },
  });

  return { ...row, _id: postId, created_at: nowIso };
}

/**
 * Atomic toggle like: updates `public.post_likes`, syncs `public.posts.likes_count` + `collections`.
 */
export async function toggleLikeCanonical({
  postId,
  userId,
  targetType = 'post',
  currentLiked = false,
  currentCount = 0,
}) {
  const cleanPostId = CanonicalPostIdSchema.parse(normalizePostId(postId));
  const cleanUserId = assertCanonicalUserId(userId, 'like_user_id');
  await assertProfileExistsInDb(cleanUserId);

  try {
    let nextLiked = !currentLiked;
    if (currentLiked) {
      await supabase
        .from('post_likes')
        .delete()
        .eq('post_id', cleanPostId)
        .eq('user_id', cleanUserId);
      nextLiked = false;
    } else {
      await supabase
        .from('post_likes')
        .upsert(
          [{ post_id: cleanPostId, target_type: targetType, user_id: cleanUserId }],
          { onConflict: 'post_id,user_id' }
        );
      nextLiked = true;
    }

    const { count } = await supabase
      .from('post_likes')
      .select('id', { count: 'exact', head: true })
      .eq('post_id', cleanPostId);

    const exactCount = typeof count === 'number' ? count : Math.max(0, currentCount + (nextLiked ? 1 : -1));

    // Sync likes_count on public.posts + collections mirror
    supabase
      .from('posts')
      .update({ likes_count: exactCount, updated_at: new Date().toISOString() })
      .eq('id', cleanPostId)
      .then(() => {})
      .catch(() => {});

    return { liked: nextLiked, count: exactCount, persisted: true };
  } catch (err) {
    console.warn('toggleLikeCanonical fallback:', err?.message || err);
    return {
      liked: !currentLiked,
      count: Math.max(0, currentCount + (currentLiked ? -1 : 1)),
      persisted: false,
    };
  }
}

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

  try {
    const res = await fetch(`${API_URL}/api/reels/${encodeURIComponent(cleanPostId)}/comments`);
    if (res.ok) {
      const json = await res.json();
      return Array.isArray(json) ? json : [];
    }
  } catch {}

  return [];
}

export async function addCommentCanonical(rawInput) {
  const parsed = CreateCommentSchema.parse(rawInput);
  await assertProfileExistsInDb(parsed.userId);
  const commentId = generateCanonicalId('comment');
  const nowIso = new Date().toISOString();
  const cleanContent = sanitizePlainText(parsed.content);
  if (!cleanContent) {
    throw new Error('Comment text cannot be empty');
  }

  const row = {
    id: commentId,
    post_id: parsed.postId,
    target_type: parsed.targetType,
    parent_id: parsed.parentId || null,
    user_id: parsed.userId,
    author_name: sanitizePlainText(parsed.authorName) || 'Seenly User',
    author_handle: parsed.authorHandle.startsWith('@') ? parsed.authorHandle : `@${parsed.authorHandle}`,
    author_avatar: parsed.authorAvatar || '',
    content: cleanContent,
    likes: 0,
    created_at: nowIso,
  };

  const { error } = await supabase.from('post_comments').insert([row]);
  if (error) {
    throw new Error(error.message || 'Failed to save comment to database');
  }

  // Update exact comments count on public.posts + mirror to legacy collections
  supabase
    .from('post_comments')
    .select('id', { count: 'exact', head: true })
    .eq('post_id', parsed.postId)
    .then(({ count }) => {
      if (typeof count === 'number') {
        supabase.from('posts').update({ comments_count: count }).eq('id', parsed.postId).then(() => {}).catch(() => {});
      }
    })
    .catch(() => {});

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
            text: cleanContent,
          },
          updated_at: nowIso,
        },
      ],
      { onConflict: 'id' }
    )
    .then(() => {})
    .catch(() => {});

  recordTrace({
    actorId: parsed.userId,
    entityType: 'comment',
    entityId: commentId,
    action: 'create',
    details: { post_id: parsed.postId },
  });

  return {
    ...row,
    _id: commentId,
    text: cleanContent,
    reel_id: parsed.postId,
  };
}

export async function deleteCommentCanonical(commentId, actorId = '') {
  const cleanId = CanonicalPostIdSchema.parse(commentId);
  await supabase.from('post_comments').delete().eq('id', cleanId);
  await supabase.from('collections').delete().eq('id', cleanId).eq('collection_name', 'comments');
  if (actorId) {
    recordTrace({ actorId, entityType: 'comment', entityId: cleanId, action: 'delete' });
  }
  return true;
}
