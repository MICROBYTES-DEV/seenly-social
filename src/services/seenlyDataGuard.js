/**
 * @project Seenly Social - Lifetime Canonical Data & Integrity Guard Engine
 * @description Single centralized Zod-powered enforcement layer for every read, write, and render path.
 * Blocks fake/synthetic IDs, banned placeholder display names, ephemeral blob URLs, and unverified authors.
 * @license GPL-3.0
 */
import { z } from 'zod';
import { supabase } from '../supabase';

export const SYNTHETIC_ID_REGEX =
  /^(anon|anonymous|custom|dev|usr|creator|fake|demo|temp|test|guest|placeholder)[_-]/i;

export const BANNED_EXACT_IDS = new Set([
  'anonymous',
  'guest',
  'system',
  'unknown',
  'null',
  'undefined',
  'user',
  'admin',
  'administrator',
  'seenly',
  'root',
  'root_admin',
  'creator',
  'default',
  'test_author',
]);

export const BANNED_EXACT_HANDLES = new Set([
  'anonymous',
  'guest',
  'system',
  'unknown',
  'null',
  'undefined',
  'user',
  'admin',
  'administrator',
  'root',
  'root_admin',
  'creator',
  'default',
  'test_author',
  'test_handle',
]);

export const BANNED_DISPLAY_NAMES = new Set([
  'seenly creator',
  'anonymous',
  'anonymous creator',
  'scholarly creator',
  'seen.ly demo',
  'seenly demo',
  'seen.ly boy',
  'seen.ly girl',
  'seen.ly scribe',
  'demo creator',
  'guest user',
  'loading...',
  'test_name',
]);

export const LEGACY_IDENTITY_ALIAS_MAP = {
  zhacat7eusvwqumvid7n: '69d663c300013ae31bb4',
  seenly: '69d663c300013ae31bb4',
};

export const ALLOWED_COLLECTION_NAMES = new Set([
  'news',
  'reels',
  'admins',
  'email_identity_map',
  'username_registry',
  'user_preferences_interests',
  'user_account_settings_ext',
  'user_follows',
  'comments',
  'interactions',
  'settings',
  'admin_trending_music',
  'ai_user_profiles',
  'business_profiles',
]);

const verifiedProfileCache = new Map();
const PROFILE_CACHE_TTL_MS = 120_000;

export function isFakeOrSyntheticId(rawId) {
  const id = String(rawId || '').trim();
  if (!id || id.length < 8 || id.length > 128) return true;
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return true;
  if (BANNED_EXACT_IDS.has(id.toLowerCase())) return true;
  if (SYNTHETIC_ID_REGEX.test(id)) return true;
  return false;
}

export function isFakeOrSyntheticHandle(rawHandle) {
  const handle = String(rawHandle || '').trim().replace(/^@+/, '').toLowerCase();
  if (!handle || handle.length < 3 || handle.length > 32) return true;
  if (!/^[a-z0-9_.]+$/.test(handle)) return true;
  if (BANNED_EXACT_HANDLES.has(handle)) return true;
  if (SYNTHETIC_ID_REGEX.test(handle)) return true;
  return false;
}

export function isBannedDisplayName(rawName) {
  const name = String(rawName || '').trim().toLowerCase();
  if (!name) return false;
  return BANNED_DISPLAY_NAMES.has(name);
}

export function resolveLegacyIdAlias(rawId) {
  const clean = String(rawId || '').trim();
  if (!clean) return '';
  return LEGACY_IDENTITY_ALIAS_MAP[clean.toLowerCase()] || clean;
}

export const CanonicalUserIdSchema = z
  .string()
  .trim()
  .min(8, 'Valid canonical account ID required')
  .max(128, 'User ID too long')
  .refine((v) => !isFakeOrSyntheticId(v), {
    message: 'Synthetic, anonymous, or unauthenticated user IDs are strictly blocked',
  });

export const CanonicalHandleSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/^@+/, '').toLowerCase())
  .refine((v) => /^[a-z0-9_.]{3,32}$/.test(v), {
    message: 'Handle must be 3-32 characters of lowercase letters, numbers, dot, or underscore',
  })
  .refine(
    (v) => !SYNTHETIC_ID_REGEX.test(v) && !BANNED_EXACT_HANDLES.has(v),
    'Reserved or synthetic handles cannot be used'
  );

export const CanonicalDisplayNameSchema = z
  .string()
  .trim()
  .min(1, 'Display name cannot be empty')
  .max(120, 'Display name too long')
  .refine((v) => !isBannedDisplayName(v), {
    message: 'Placeholder or generic creator names are forbidden',
  });

export const PersistentMediaUrlSchema = z
  .string()
  .trim()
  .refine((v) => {
    if (!v) return true;
    const lower = v.toLowerCase();
    if (lower.startsWith('blob:') || lower.startsWith('javascript:') || lower.startsWith('data:text/html')) {
      return false;
    }
    return lower.startsWith('https://') || lower.startsWith('http://') || lower.startsWith('/');
  }, 'Temporary blob: or unsafe media URLs are forbidden in database');

export const RequiredMediaUrlSchema = PersistentMediaUrlSchema.refine(
  (v) => v.length > 0,
  'Persistent media URL is required'
);

export function assertCanonicalUserId(rawId, label = 'user_id') {
  const res = CanonicalUserIdSchema.safeParse(String(rawId || ''));
  if (!res.success) {
    throw new Error(`[SeenlyDataGuard:${label}] ${res.error.issues[0]?.message || 'Invalid canonical user ID'}`);
  }
  return res.data;
}

export function assertNotBannedDisplayName(rawName, fallback = '') {
  const clean = String(rawName || '').trim();
  if (!clean || isBannedDisplayName(clean)) {
    if (fallback && !isBannedDisplayName(fallback)) return fallback;
    throw new Error('[SeenlyDataGuard:name] Placeholder creator names are strictly blocked');
  }
  return clean;
}

/**
 * Verifies against `public.profiles(id)` before DB write so non-existent/fake IDs are rejected client-side too.
 */
export async function assertProfileExistsInDb(userId) {
  const uid = assertCanonicalUserId(userId, 'profile_fk');
  const cached = verifiedProfileCache.get(uid);
  if (cached && Date.now() - cached.ts < PROFILE_CACHE_TTL_MS) {
    if (cached.exists) return cached.profile;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url')
    .eq('id', uid)
    .maybeSingle();

  if (error) {
    // Allow fallback when network offline only if ID itself passed strict CanonicalUserIdSchema; DB trigger still guards server-side
    return null;
  }

  if (!data?.id) {
    verifiedProfileCache.set(uid, { exists: false, ts: Date.now(), profile: null });
    throw new Error(
      `[SeenlyDataGuard] Account "${uid}" is not registered in profiles. Please sign in cleanly before posting.`
    );
  }

  verifiedProfileCache.set(uid, { exists: true, ts: Date.now(), profile: data });
  return data;
}

export function invalidateVerifiedProfileCache(userId = '') {
  if (!userId) verifiedProfileCache.clear();
  else verifiedProfileCache.delete(String(userId).trim());
}

/**
 * Normalizes any post/reel author metadata before UI rendering so fake/legacy IDs never misrender.
 */
export function normalizeRenderAuthor(item = {}, fallback = {}) {
  const rawId = item.author_id || item.creator_id || item.user_id || fallback.id || '';
  const canonicalId = resolveLegacyIdAlias(rawId);
  const rawName = String(item.author_name || item.creator_name || fallback.name || '').trim();
  const rawHandle = String(item.author_handle || item.creator_handle || fallback.username || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();

  const safeName = rawName && !isBannedDisplayName(rawName) ? rawName : rawHandle || 'Seenly Member';
  const safeHandle = rawHandle && !SYNTHETIC_ID_REGEX.test(rawHandle) ? rawHandle : 'member';

  return {
    authorId: canonicalId,
    name: safeName,
    username: safeHandle,
  };
}
