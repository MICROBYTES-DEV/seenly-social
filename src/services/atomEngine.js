/**
 * Seenly Atoms Engine (Zod + ULID + Supabase Realtime + O(N) Tree Builder)
 * Manages Root Posts -> Root Atoms (depth 0) -> Connected Molecules (depth 1..12)
 */
import { z } from 'zod';
import { ulid } from 'ulid';
import { supabase } from '../supabase';
import { normalizePostId, sanitizePlainText, recordTrace } from './postFramework';
import {
  CanonicalUserIdSchema,
  CanonicalDisplayNameSchema,
  assertCanonicalUserId,
  assertProfileExistsInDb,
} from './seenlyDataGuard';

export const CreateAtomSchema = z.object({
  postId: z.string().trim().min(1).max(128),
  parentId: z.string().uuid().nullable().optional(),
  rootId: z.string().uuid().nullable().optional(),
  depth: z.number().int().min(0).max(12).default(0),
  authorId: CanonicalUserIdSchema,
  authorName: CanonicalDisplayNameSchema,
  authorHandle: z.string().trim().min(2).max(80),
  avatarUrl: z.string().trim().max(1000).default(''),
  content: z.string().trim().min(1).max(2000),
});

export function buildAtomTree(flatRows = []) {
  const nodeMap = new Map();
  const sorted = [...flatRows].sort(
    (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
  );

  for (const row of sorted) {
    if (!row?.id) continue;
    nodeMap.set(row.id, { ...row, children: [] });
  }

  const roots = [];
  for (const node of nodeMap.values()) {
    if (node.parent_id && nodeMap.has(node.parent_id)) {
      nodeMap.get(node.parent_id).children.push(node);
    } else {
      roots.push(node);
    }
  }

  return {
    flat: sorted,
    roots,
    nodeMap,
    totalCount: nodeMap.size,
  };
}

export async function fetchPostAtomsTree(postId, userId = '') {
  const cleanPostId = normalizePostId(postId);
  if (!cleanPostId) return { flat: [], roots: [], nodeMap: new Map(), totalCount: 0, likedIds: new Set() };

  const { data: rows, error } = await supabase
    .from('atoms')
    .select('*')
    .eq('post_id', cleanPostId)
    .order('created_at', { ascending: true })
    .limit(300);

  if (error) {
    console.warn('[atomEngine] fetchPostAtomsTree error:', error.message);
    return { flat: [], roots: [], nodeMap: new Map(), totalCount: 0, likedIds: new Set() };
  }

  const cleanRows = Array.isArray(rows) ? rows : [];
  const likedIds = new Set();

  if (userId && cleanRows.length > 0) {
    const atomIds = cleanRows.map((r) => r.id).filter(Boolean);
    const { data: likesData } = await supabase
      .from('atom_likes')
      .select('atom_id')
      .eq('user_id', String(userId))
      .in('atom_id', atomIds);

    (likesData || []).forEach((l) => {
      if (l?.atom_id) likedIds.add(l.atom_id);
    });
  }

  return { ...buildAtomTree(cleanRows), likedIds };
}

export async function fetchAtomCountsMap(postIds = []) {
  const cleanIds = Array.from(new Set((postIds || []).map(normalizePostId).filter(Boolean)));
  if (cleanIds.length === 0) return {};

  const { data, error } = await supabase
    .from('atoms')
    .select('post_id')
    .in('post_id', cleanIds);

  if (error || !Array.isArray(data)) return {};

  const counts = {};
  for (const row of data) {
    if (row?.post_id) {
      counts[row.post_id] = (counts[row.post_id] || 0) + 1;
    }
  }
  return counts;
}

export async function createAtomNode(input) {
  const parsed = CreateAtomSchema.parse({
    ...input,
    postId: normalizePostId(input.postId),
    content: sanitizePlainText(input.content, 2000),
    authorName: sanitizePlainText(input.authorName || '', 80),
    authorHandle: sanitizePlainText((input.authorHandle || '').replace(/^@/, ''), 80),
  });
  await assertProfileExistsInDb(parsed.authorId);

  const traceId = `atm_${ulid()}`;
  const isRoot = !parsed.parentId;

  const insertPayload = {
    post_id: parsed.postId,
    parent_id: parsed.parentId || null,
    root_id: isRoot ? null : (parsed.rootId || parsed.parentId),
    depth: isRoot ? 0 : Math.min(12, Math.max(1, parsed.depth)),
    author_id: parsed.authorId,
    author_name: parsed.authorName,
    author_handle: parsed.authorHandle,
    avatar_url: parsed.avatarUrl || '',
    content: parsed.content,
    likes: 0,
    reply_count: 0,
    client_trace_id: traceId,
  };

  const { data: inserted, error } = await supabase
    .from('atoms')
    .insert([insertPayload])
    .select('*')
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || 'Failed to save atom');
  }

  // Self-anchor root_id for top-level root atoms
  if (isRoot && !inserted.root_id) {
    inserted.root_id = inserted.id;
    supabase.from('atoms').update({ root_id: inserted.id }).eq('id', inserted.id).then(() => {}).catch(() => {});
  }

  if (parsed.parentId) {
    supabase
      .from('atoms')
      .select('reply_count')
      .eq('id', parsed.parentId)
      .maybeSingle()
      .then(({ data }) => {
        const nextReplyCount = (data?.reply_count || 0) + 1;
        supabase.from('atoms').update({ reply_count: nextReplyCount }).eq('id', parsed.parentId).then(() => {}).catch(() => {});
      })
      .catch(() => {});
  }

  recordTrace({
    actorId: parsed.authorId,
    entityType: isRoot ? 'atom_root' : 'atom_molecule',
    entityId: inserted.id,
    action: 'create',
    details: { post_id: parsed.postId, parent_id: parsed.parentId || null, depth: inserted.depth, trace_id: traceId },
  });

  return inserted;
}

export async function toggleAtomLike({ atomId, userId, currentLiked, currentLikes = 0 }) {
  if (!atomId || !userId) return { liked: currentLiked, likes: currentLikes };
  const cleanUser = assertCanonicalUserId(userId, 'atom_like_user_id');

  if (currentLiked) {
    await supabase.from('atom_likes').delete().eq('atom_id', atomId).eq('user_id', cleanUser);
    const nextLikes = Math.max(0, Number(currentLikes || 0) - 1);
    await supabase.from('atoms').update({ likes: nextLikes }).eq('id', atomId);
    return { liked: false, likes: nextLikes };
  }

  const { error } = await supabase.from('atom_likes').insert([{ atom_id: atomId, user_id: cleanUser }]);
  if (error && !String(error.message || '').includes('duplicate')) {
    throw error;
  }
  const nextLikes = Number(currentLikes || 0) + 1;
  await supabase.from('atoms').update({ likes: nextLikes }).eq('id', atomId);
  return { liked: true, likes: nextLikes };
}

export async function deleteAtomNode({ atomId, authorId }) {
  if (!atomId) return false;
  // Delete direct child molecules first so branches stay clean
  await supabase.from('atoms').delete().eq('parent_id', atomId);
  const query = supabase.from('atoms').delete().eq('id', atomId);
  if (authorId) query.eq('author_id', String(authorId));
  const { error } = await query;
  if (error) throw error;
  return true;
}

export function subscribeToPostAtoms(postId, onEvent) {
  const cleanPostId = normalizePostId(postId);
  if (!cleanPostId) return () => {};

  const channel = supabase
    .channel(`atoms-live:${cleanPostId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'atoms',
        filter: `post_id=eq.${cleanPostId}`,
      },
      (payload) => {
        if (typeof onEvent === 'function') {
          onEvent(payload);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
