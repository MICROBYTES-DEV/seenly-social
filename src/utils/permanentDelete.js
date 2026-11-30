import { auth } from '../firebase';
import { supabase } from '../supabase';
import { isFounderEmail } from './adminAuth';
import { realtimeSyncService } from '../services/realtimeSyncService';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
const EDGE_FALLBACK_ORIGINS = [
  'https://www.seenly.social',
  'https://seenly-social.pages.dev',
];

const DELETED_SESSION_KEY = 'SEENLY_RECENTLY_DELETED_IDS';
const DELETED_TOMBSTONE_KEY = 'SEENLY_DELETED_TOMBSTONES_V1';

export function recordRecentlyDeletedId(id) {
  if (!id) return;
  const cleanId = String(id);
  const now = Date.now();
  try {
    const raw = JSON.parse(sessionStorage.getItem(DELETED_SESSION_KEY) || '{}');
    const clean = {};
    for (const [k, ts] of Object.entries(raw)) {
      if (now - Number(ts) < 24 * 60 * 60 * 1000) clean[k] = ts;
    }
    clean[cleanId] = now;
    sessionStorage.setItem(DELETED_SESSION_KEY, JSON.stringify(clean));
  } catch (_) {}
  try {
    const rawLs = JSON.parse(localStorage.getItem(DELETED_TOMBSTONE_KEY) || '{}');
    const cleanLs = {};
    for (const [k, ts] of Object.entries(rawLs)) {
      if (now - Number(ts) < 7 * 24 * 60 * 60 * 1000) cleanLs[k] = ts;
    }
    cleanLs[cleanId] = now;
    localStorage.setItem(DELETED_TOMBSTONE_KEY, JSON.stringify(cleanLs));
  } catch (_) {}
}

export function getRecentlyDeletedIdsSet() {
  const set = new Set();
  const now = Date.now();
  try {
    const raw = JSON.parse(sessionStorage.getItem(DELETED_SESSION_KEY) || '{}');
    for (const [k, ts] of Object.entries(raw)) {
      if (now - Number(ts) < 24 * 60 * 60 * 1000) set.add(String(k));
    }
  } catch (_) {}
  try {
    const rawLs = JSON.parse(localStorage.getItem(DELETED_TOMBSTONE_KEY) || '{}');
    for (const [k, ts] of Object.entries(rawLs)) {
      if (now - Number(ts) < 7 * 24 * 60 * 60 * 1000) set.add(String(k));
    }
  } catch (_) {}
  return set;
}

export function canUserDeleteItem(item, adminId, adminData) {
  if (!item) return false;
  const fbUser = auth?.currentUser;
  const storedId = typeof window !== 'undefined' ? localStorage.getItem('adminId') : '';
  const storedRole = typeof window !== 'undefined' ? localStorage.getItem('userRole') : '';
  const storedEmail = typeof window !== 'undefined' ? localStorage.getItem('userEmail') : '';
  const storedHandle = typeof window !== 'undefined' ? localStorage.getItem('userHandle') : '';

  const hasSession = Boolean(adminId || storedId || fbUser?.uid);
  if (!hasSession) return false;

  const role = String(adminData?.role || storedRole || '').trim().toLowerCase();
  const userEmail = String(adminData?.email || fbUser?.email || storedEmail || '').trim().toLowerCase();
  if (role === 'admin' || role === 'superadmin' || role === 'developer' || isFounderEmail(userEmail)) {
    return true;
  }

  const callerIds = new Set(
    [
      adminId,
      storedId,
      adminData?.id,
      adminData?._id,
      adminData?.$id,
      adminData?.uid,
      adminData?.firebase_uid,
      fbUser?.uid,
    ]
      .map(v => String(v || '').trim())
      .filter(Boolean)
  );

  const itemOwnerIds = [
    item.author_id,
    item.creator_id,
    item.user_id,
    item.uploader_id,
    item.uploaderId,
  ]
    .map(v => String(v || '').trim())
    .filter(Boolean);

  if (itemOwnerIds.some(ownerId => callerIds.has(ownerId))) {
    return true;
  }

  if (userEmail) {
    const itemEmails = [item.author_email, item.creator_email, item.email]
      .map(v => String(v || '').trim().toLowerCase())
      .filter(Boolean);
    if (itemEmails.includes(userEmail)) return true;
  }

  const callerHandles = new Set(
    [adminData?.username, adminData?.handle, storedHandle]
      .map(v => String(v || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const itemHandles = [item.creator_handle, item.author_handle, item.author_username]
    .map(v => String(v || '').trim().toLowerCase())
    .filter(Boolean);

  return itemHandles.some(h => callerHandles.has(h));
}

export function purgeItemFromLocalCaches(itemId) {
  if (!itemId) return;
  const target = String(itemId);
  const cacheKeys = [
    'SEENLY_CACHE_FEED',
    'SEENLY_CACHE_REELS',
    'SEENLY_CACHE_ALL_REELS',
    'SEENLY_CACHE_STATUSES',
  ];
  for (const key of cacheKeys) {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(list)) {
        const filtered = list.filter(item => String(item?.id || item?._id || item?.$id || '') !== target);
        localStorage.setItem(key, JSON.stringify(filtered));
      }
    } catch (_) {}
  }
}

export async function permanentlyDeleteMediaItem({
  id,
  type = 'news',
  item = null,
  token = '',
  adminId = '',
  adminData = null,
}) {
  const cleanId = String(id || '').trim();
  if (!cleanId) throw new Error('Invalid item ID.');

  const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('adminToken') || '' : '');
  let firebaseIdToken = '';
  try {
    if (auth?.currentUser) {
      firebaseIdToken = await auth.currentUser.getIdToken();
    }
  } catch (_) {}

  const mediaUrls = item
    ? [
        item.video_url,
        item.image_url,
        item.cover_image_url,
        item.media_url,
        item.thumbnail_url,
        item.file_url,
        item.video_file_url,
        item.cover_file_url,
      ].filter(Boolean)
    : [];

  const headers = {
    'Content-Type': 'application/json',
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(firebaseIdToken ? { 'X-Firebase-Token': firebaseIdToken } : {}),
  };

  let edgeSucceeded = false;
  let edgeDeniedError = '';
  const payload = JSON.stringify({
    id: cleanId,
    collection_name: type === 'reels' ? 'reels' : 'news',
    mediaUrls,
    firebaseIdToken,
  });

  // 1. Primary: Cloudflare Edge Function (deletes R2 modebook/videostories/pyq files + Supabase row + clears Render)
  const candidateEndpoints = ['/api/media/delete'];
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    EDGE_FALLBACK_ORIGINS.forEach(origin => candidateEndpoints.push(`${origin}/api/media/delete`));
  }

  for (const endpoint of candidateEndpoints) {
    try {
      const res = await fetch(endpoint, { method: 'POST', headers, body: payload });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.success) {
          edgeSucceeded = true;
          break;
        }
      } else if (res.status === 401 || res.status === 403) {
        const errJson = await res.json().catch(() => ({}));
        edgeDeniedError = errJson?.error || 'Permission denied to delete this item.';
        break;
      }
    } catch (_) {}
  }

  if (edgeDeniedError) {
    throw new Error(edgeDeniedError);
  }

  // 2. Render Backend Sync (clears MongoDB, Redis 30s cache, tombstones & Appwrite fallback)
  let renderSucceeded = false;
  let renderError = '';
  try {
    const endpoint = type === 'reels' ? 'reels' : 'news';
    const renderHeaders = {
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(firebaseIdToken ? { 'X-Firebase-Token': firebaseIdToken } : {}),
    };
    const rRes = await fetch(`${API_URL}/api/${endpoint}/${encodeURIComponent(cleanId)}`, {
      method: 'DELETE',
      headers: renderHeaders,
    });
    if (rRes.ok || rRes.status === 204 || rRes.status === 404) {
      renderSucceeded = rRes.ok || rRes.status === 204;
    } else if (rRes.status === 401 || rRes.status === 403) {
      const rJson = await rRes.json().catch(() => ({}));
      renderError = rJson?.error || `Backend rejected delete (${rRes.status})`;
    }
  } catch (_) {}

  // 3. Authoritative Supabase cleanup (`collections` + `posts` + `media_objects` + `post_hashtags` + Supabase storage)
  let sbDeleted = edgeSucceeded;
  if (canUserDeleteItem(item || { author_id: adminId }, adminId, adminData)) {
    try {
      const [delColl, delPost] = await Promise.all([
        supabase.from('collections').delete().eq('id', cleanId),
        supabase.from('posts').delete().eq('id', cleanId),
        supabase.from('media_objects').delete().eq('post_id', cleanId),
        supabase.from('post_hashtags').delete().eq('post_id', cleanId)
      ]);
      if (!delColl.error || !delPost.error) sbDeleted = true;

      // Also clean Supabase Storage files if Edge didn't run
      if (!edgeSucceeded && mediaUrls.length > 0) {
        for (const u of mediaUrls) {
          const m = String(u).match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+?)(?:\?|#|$)/i);
          if (m) {
            await supabase.storage.from(m[1]).remove([decodeURIComponent(m[2])]).catch(() => {});
          }
        }
      }
    } catch (_) {}
  }

  if (!edgeSucceeded && !renderSucceeded && !sbDeleted) {
    throw new Error(renderError || 'Failed to delete post/video from server and storage.');
  }

  recordRecentlyDeletedId(cleanId);
  purgeItemFromLocalCaches(cleanId);
  realtimeSyncService.broadcastMirror('delete_item', { id: cleanId, itemType: type });
  return {
    success: true,
    id: cleanId,
    edgeSucceeded,
    renderSucceeded,
    sbDeleted,
  };
}
