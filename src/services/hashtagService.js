/**
 * Seenly Hashtag Engine (Zod Validation, DB Indexing, Trending Velocity & Algorithm Bridge)
 */
import { z } from 'zod';
import { supabase } from '../supabase';
import { normalizePostId } from './postFramework';

export const HashtagSlugSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/^#+/, '').toLowerCase())
  .refine((v) => /^[\p{L}\p{N}_]{1,48}$/u.test(v), 'Invalid hashtag');

export function normalizeHashtag(raw) {
  const res = HashtagSlugSchema.safeParse(String(raw || ''));
  return res.success ? res.data : '';
}

export function extractValidHashtags(text = '', explicitTags = []) {
  const found = new Set();

  if (typeof text === 'string' && text) {
    const regex = /#([\p{L}\p{N}_]{1,48})/gu;
    let match;
    while ((match = regex.exec(text)) !== null) {
      const slug = normalizeHashtag(match[1]);
      if (slug) found.add(slug);
    }
  }

  if (Array.isArray(explicitTags)) {
    for (const rawTag of explicitTags) {
      const slug = normalizeHashtag(rawTag);
      if (slug) found.add(slug);
    }
  }

  return Array.from(found).slice(0, 15);
}

export async function syncPostHashtags({
  postId,
  targetType = 'post',
  authorId = '',
  text = '',
  tags = [],
}) {
  const cleanPostId = normalizePostId(postId);
  const validTags = extractValidHashtags(text, tags);
  if (!cleanPostId || validTags.length === 0) return [];

  const nowIso = new Date().toISOString();
  const allowedTags = [];

  for (const tagName of validTags) {
    try {
      const { data: existing } = await supabase
        .from('hashtags')
        .select('id, count, velocity_score, is_banned')
        .eq('name', tagName)
        .maybeSingle();

      if (existing?.is_banned) continue;

      if (existing?.id) {
        await supabase
          .from('hashtags')
          .update({
            count: (existing.count || 0) + 1,
            velocity_score: Number(existing.velocity_score || 0) + 2,
            last_used_at: nowIso,
          })
          .eq('id', existing.id);
      } else {
        await supabase.from('hashtags').insert([
          {
            name: tagName,
            display_name: `#${tagName}`,
            count: 1,
            clicks_count: 0,
            velocity_score: 2,
            is_banned: false,
            last_used_at: nowIso,
          },
        ]);
      }

      allowedTags.push(tagName);
    } catch (_) {}
  }

  if (allowedTags.length > 0) {
    const rows = allowedTags.map((hashtag_name) => ({
      post_id: cleanPostId,
      target_type: targetType === 'clip' || targetType === 'atom' ? targetType : 'post',
      hashtag_name,
      author_id: String(authorId || '').trim(),
    }));
    await supabase
      .from('post_hashtags')
      .upsert(rows, { onConflict: 'post_id,hashtag_name' })
      .catch(() => {});
  }

  return allowedTags;
}

export async function recordHashtagClick(tag) {
  const slug = normalizeHashtag(tag);
  if (!slug) return '';
  try {
    const { data: existing } = await supabase
      .from('hashtags')
      .select('id, clicks_count, velocity_score, is_banned')
      .eq('name', slug)
      .maybeSingle();

    if (existing?.is_banned) return '';
    if (existing?.id) {
      await supabase
        .from('hashtags')
        .update({
          clicks_count: (existing.clicks_count || 0) + 1,
          velocity_score: Number(existing.velocity_score || 0) + 1.5,
        })
        .eq('id', existing.id);
    }
  } catch (_) {}
  return slug;
}

export async function fetchTrendingHashtags(limit = 16, feedPosts = [], reelsList = []) {
  try {
    const { data, error } = await supabase
      .from('hashtags')
      .select('name, display_name, count, clicks_count, velocity_score')
      .eq('is_banned', false)
      .order('velocity_score', { ascending: false })
      .order('count', { ascending: false })
      .limit(limit);

    if (!error && Array.isArray(data) && data.length > 0) {
      return data;
    }
  } catch (_) {}

  // Fast local fallback computed directly from active feed/reels
  const counts = new Map();
  [...feedPosts, ...reelsList].forEach((item) => {
    const text = `${item?.title || ''} ${item?.caption || ''} ${item?.content || ''}`;
    extractValidHashtags(text, item?.tags).forEach((slug) => {
      counts.set(slug, (counts.get(slug) || 0) + 1);
    });
  });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({
      name,
      display_name: `#${name}`,
      count,
      clicks_count: 0,
      velocity_score: count,
    }));
}

export async function searchContentByHashtag(rawTag, { feed = [], reels = [] } = {}) {
  const slug = normalizeHashtag(rawTag);
  if (!slug) return { slug: '', posts: [], reels: [], postIds: new Set() };

  const matchedPostIds = new Set();
  try {
    const { data } = await supabase
      .from('post_hashtags')
      .select('post_id')
      .eq('hashtag_name', slug)
      .order('created_at', { ascending: false })
      .limit(120);

    (data || []).forEach((r) => {
      if (r?.post_id) matchedPostIds.add(String(r.post_id));
    });
  } catch (_) {}

  const matchesTag = (item) => {
    const id = String(item?.id || item?._id || '');
    if (id && matchedPostIds.has(id)) return true;
    const text = `${item?.title || ''} ${item?.caption || ''} ${item?.content || ''} ${item?.excerpt || ''}`;
    return extractValidHashtags(text, item?.tags).includes(slug);
  };

  return {
    slug,
    postIds: matchedPostIds,
    posts: (feed || []).filter(matchesTag),
    reels: (reels || []).filter(matchesTag),
  };
}
