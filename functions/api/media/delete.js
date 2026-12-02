const FOUNDER_EMAILS = ['vipno1official@gmail.com', 'preetam638863@gmail.com'];

const ALLOWED_ORIGINS = new Set([
  'https://www.seenly.social',
  'https://seenly.social',
  'https://seenly-social.pages.dev',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:4173',
]);

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowOrigin =
    ALLOWED_ORIGINS.has(origin) || origin.endsWith('.seenly-social.pages.dev')
      ? origin
      : 'https://www.seenly.social';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Firebase-Token',
    'Vary': 'Origin',
  };
}

function jsonResponse(request, payload, status = 200) {
  return Response.json(payload, { status, headers: corsHeaders(request) });
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: corsHeaders(context.request) });
}

function parseR2Target(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.includes('/api/pyq/file')) {
    try {
      const u = new URL(trimmed, 'https://www.seenly.social');
      const key = u.searchParams.get('key') || '';
      if (key) return { bucketHint: 'pyq', key: decodeURIComponent(key) };
    } catch (_) {}
  }

  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    const key = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    if (!key) return null;

    if (host.includes('pub-f318f227f2464969905ca4cee570d998')) {
      return { bucketHint: 'modebook', key };
    }
    if (host.includes('pub-08619822795846bca32d9bb9bf054717')) {
      return { bucketHint: 'videostories', key };
    }
    if (host.endsWith('.r2.dev') || host.includes('.r2.cloudflarestorage.com')) {
      return { bucketHint: 'auto', key };
    }
  } catch (_) {}

  return null;
}

function parseSupabaseStorageTarget(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const match = rawUrl.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+?)(?:\?|#|$)/i);
  if (!match) return null;
  return { bucket: match[1], path: decodeURIComponent(match[2]) };
}

async function verifyCallerIdentity(request, env, body) {
  const firebaseApiKey = env?.VITE_FIREBASE_API_KEY || '';
  const apiUrl = env?.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
  const sbUrl = env?.VITE_SUPABASE_URL || 'https://bpjqyonuxemikswnakki.supabase.co';
  const sbKey = env?.SUPABASE_SERVICE_ROLE_KEY || env?.VITE_SUPABASE_ANON_KEY || '';

  const fbToken =
    request.headers.get('X-Firebase-Token') ||
    body?.firebaseIdToken ||
    '';
  const authHeader = request.headers.get('Authorization') || '';
  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim();

  let verifiedEmail = '';
  let verifiedUid = '';
  let verifiedRole = '';
  let verifiedHandle = '';
  const callerIds = new Set();
  const callerHandles = new Set();

  // 1. Cryptographically verify Firebase ID Token via official Firebase REST API
  if (fbToken && firebaseApiKey) {
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: fbToken }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const fbUser = data?.users?.[0];
        if (fbUser) {
          verifiedUid = String(fbUser.localId || '').trim();
          verifiedEmail = String(fbUser.email || '').trim().toLowerCase();
          if (verifiedUid) callerIds.add(verifiedUid);
        }
      }
    } catch (_) {}
  }

  // 2. Also allow verified Render JWT if not authenticated via Firebase token
  if (!verifiedEmail && !verifiedUid && bearerToken && bearerToken.split('.').length === 3 && !bearerToken.startsWith('firebase_session_') && !bearerToken.startsWith('local_session_')) {
    try {
      const profRes = await fetch(`${apiUrl}/api/profile`, {
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
      if (profRes.ok) {
        const profJson = await profRes.json().catch(() => ({}));
        const u = profJson?.data || profJson;
        if (u && (u._id || u.id || u.email)) {
          verifiedUid = String(u._id || u.id || u.firebase_uid || '').trim();
          verifiedEmail = String(u.email || '').trim().toLowerCase();
          verifiedRole = String(u.role || '').trim().toLowerCase();
          verifiedHandle = String(u.username || u.handle || '').trim().toLowerCase();
          if (verifiedUid) callerIds.add(verifiedUid);
          if (u.id) callerIds.add(String(u.id));
          if (u._id) callerIds.add(String(u._id));
          if (verifiedHandle) callerHandles.add(verifiedHandle);
        }
      }
    } catch (_) {}
  }

  if (!verifiedUid && !verifiedEmail) {
    return { authenticated: false };
  }

  // 3. Resolve all canonical IDs, handles & admin privileges from Cloudflare D1 `admins` collection (with Supabase fallback)
  let isAdmin = FOUNDER_EMAILS.includes(verifiedEmail) || ['admin', 'superadmin', 'developer'].includes(verifiedRole);
  if (env?.DB && (verifiedEmail || verifiedUid)) {
    try {
      const orClauses = [];
      const bindParams = [];
      if (verifiedEmail) {
        orClauses.push("json_extract(document, '$.email') = ?");
        bindParams.push(verifiedEmail);
      }
      if (verifiedUid) {
        orClauses.push('id = ?');
        bindParams.push(verifiedUid);
        orClauses.push("json_extract(document, '$.firebase_uid') = ?");
        bindParams.push(verifiedUid);
        orClauses.push("json_extract(document, '$.uid') = ?");
        bindParams.push(verifiedUid);
      }
      const sql = `SELECT id, document FROM collections WHERE collection_name = 'admins' AND (${orClauses.join(' OR ')})`;
      const d1Res = await env.DB.prepare(sql).bind(...bindParams).all();
      for (const row of d1Res.results || []) {
        let d = row?.document || {};
        if (typeof d === 'string') {
          try { d = JSON.parse(d); } catch { d = {}; }
        }
        if (row?.id) callerIds.add(String(row.id));
        if (d.id) callerIds.add(String(d.id));
        if (d._id) callerIds.add(String(d._id));
        if (d.firebase_uid) callerIds.add(String(d.firebase_uid));
        if (d.uid) callerIds.add(String(d.uid));
        const h = String(d.username || d.handle || '').trim().toLowerCase();
        if (h) callerHandles.add(h);
        const r = String(d.role || '').trim().toLowerCase();
        if (['admin', 'superadmin', 'developer'].includes(r)) {
          isAdmin = true;
        }
      }
    } catch (_) {}
  } else if (sbUrl && sbKey) {
    try {
      const filters = [];
      if (verifiedEmail) filters.push(`document->>email.eq.${encodeURIComponent(verifiedEmail)}`);
      if (verifiedUid) {
        filters.push(`id.eq.${encodeURIComponent(verifiedUid)}`);
        filters.push(`document->>firebase_uid.eq.${encodeURIComponent(verifiedUid)}`);
        filters.push(`document->>uid.eq.${encodeURIComponent(verifiedUid)}`);
      }
      if (filters.length > 0) {
        const qUrl = `${sbUrl}/rest/v1/collections?select=id,document&collection_name=eq.admins&or=(${filters.join(',')})`;
        const sbRes = await fetch(qUrl, {
          headers: {
            apikey: sbKey,
            Authorization: `Bearer ${sbKey}`,
          },
        });
        if (sbRes.ok) {
          const rows = await sbRes.json().catch(() => []);
          for (const row of (Array.isArray(rows) ? rows : [])) {
            const d = row?.document || {};
            if (row?.id) callerIds.add(String(row.id));
            if (d.id) callerIds.add(String(d.id));
            if (d._id) callerIds.add(String(d._id));
            if (d.firebase_uid) callerIds.add(String(d.firebase_uid));
            if (d.uid) callerIds.add(String(d.uid));
            const h = String(d.username || d.handle || '').trim().toLowerCase();
            if (h) callerHandles.add(h);
            const r = String(d.role || '').trim().toLowerCase();
            if (['admin', 'superadmin', 'developer'].includes(r)) {
              isAdmin = true;
            }
          }
        }
      }
    } catch (_) {}
  }

  return {
    authenticated: true,
    verifiedEmail,
    verifiedUid,
    isAdmin,
    callerIds,
    callerHandles,
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json().catch(() => ({}));
    const itemId = String(body?.id || '').trim();
    const collectionType = body?.collection_name === 'reels' ? 'reels' : 'news';

    if (!itemId) {
      return jsonResponse(request, { success: false, error: 'Missing content id.' }, 400);
    }

    const caller = await verifyCallerIdentity(request, env, body);
    if (!caller.authenticated) {
      return jsonResponse(request, { success: false, error: 'Authentication failed. Please sign in again.' }, 401);
    }

    const sbUrl = env?.VITE_SUPABASE_URL || 'https://bpjqyonuxemikswnakki.supabase.co';
    const sbKey = env?.SUPABASE_SERVICE_ROLE_KEY || env?.VITE_SUPABASE_ANON_KEY || '';
    const apiUrl = env?.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

    // 1. Load target DB row from Cloudflare D1 `collections` or `posts` (with Supabase fallback)
    let dbDoc = null;
    let foundCollection = collectionType;
    if (env?.DB) {
      const [collRow, postRow] = await env.DB.batch([
        env.DB.prepare('SELECT id, collection_name, document FROM collections WHERE id = ? LIMIT 1').bind(itemId),
        env.DB.prepare('SELECT id, kind, author_id, author_handle, media_url, cover_url, storage_key FROM posts WHERE id = ? LIMIT 1').bind(itemId),
      ]);
      const cRow = collRow?.results?.[0];
      if (cRow?.document) {
        let parsedDoc = cRow.document;
        if (typeof parsedDoc === 'string') {
          try { parsedDoc = JSON.parse(parsedDoc); } catch { parsedDoc = {}; }
        }
        dbDoc = parsedDoc;
        foundCollection = cRow.collection_name || collectionType;
      }
      const pRow = postRow?.results?.[0];
      if (pRow) {
        dbDoc = dbDoc ? { ...pRow, ...dbDoc } : pRow;
        if (!dbDoc.collection_name && (pRow.kind === 'clip' || pRow.kind === 'reel')) {
          foundCollection = 'reels';
        }
      }
    } else if (sbUrl && sbKey) {
      const [collRes, postRes] = await Promise.all([
        fetch(
          `${sbUrl}/rest/v1/collections?select=id,collection_name,document&id=eq.${encodeURIComponent(itemId)}&limit=1`,
          { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }
        ),
        fetch(
          `${sbUrl}/rest/v1/posts?select=id,kind,author_id,author_handle,media_url,cover_url,storage_key&id=eq.${encodeURIComponent(itemId)}&limit=1`,
          { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }
        )
      ]);
      if (collRes.ok) {
        const rows = await collRes.json().catch(() => []);
        if (Array.isArray(rows) && rows[0]?.document) {
          dbDoc = rows[0].document;
          foundCollection = rows[0].collection_name || collectionType;
        }
      }
      if (postRes.ok) {
        const pRows = await postRes.json().catch(() => []);
        if (Array.isArray(pRows) && pRows[0]) {
          const p = pRows[0];
          dbDoc = dbDoc ? { ...p, ...dbDoc } : p;
          if (!dbDoc.collection_name && (p.kind === 'clip' || p.kind === 'reel')) {
            foundCollection = 'reels';
          }
        }
      }
    }

    // Fallback check against Render backend if missing from Supabase
    if (!dbDoc) {
      try {
        const endpoint = collectionType === 'reels' ? 'reels' : 'news';
        const rRes = await fetch(`${apiUrl}/api/${endpoint}/${encodeURIComponent(itemId)}`);
        if (rRes.ok) {
          const j = await rRes.json().catch(() => ({}));
          if (j?.data) dbDoc = j.data;
        }
      } catch (_) {}
    }

    if (!dbDoc && !caller.isAdmin) {
      return jsonResponse(request, { success: false, error: 'Post/Clip not found.' }, 404);
    }

    // 2. Ownership check against authentic DB metadata (or verified Admin/SuperAdmin)
    let isAuthorized = caller.isAdmin;
    if (!isAuthorized && dbDoc) {
      const docOwnerIds = [
        dbDoc.author_id,
        dbDoc.creator_id,
        dbDoc.user_id,
        dbDoc.uploader_id,
        dbDoc.uploaderId,
      ].map(v => String(v || '').trim()).filter(Boolean);

      const docOwnerEmails = [
        dbDoc.author_email,
        dbDoc.creator_email,
        dbDoc.email,
      ].map(v => String(v || '').trim().toLowerCase()).filter(Boolean);

      const docOwnerHandles = [
        dbDoc.creator_handle,
        dbDoc.author_handle,
        dbDoc.author_username,
      ].map(v => String(v || '').trim().toLowerCase()).filter(Boolean);

      const idMatch = docOwnerIds.some(id => caller.callerIds.has(id));
      const emailMatch = caller.verifiedEmail && docOwnerEmails.includes(caller.verifiedEmail);
      const handleMatch = docOwnerHandles.some(h => caller.callerHandles.has(h));
      isAuthorized = idMatch || emailMatch || handleMatch;
    }

    if (!isAuthorized) {
      return jsonResponse(request, { success: false, error: 'Permission denied. Only Admin or the post author can delete this.' }, 403);
    }

    // 3. Gather all storage references strictly from DB doc (+ validated URLs for admin cleanup)
    const rawUrls = new Set();
    if (dbDoc) {
      [
        dbDoc.video_url,
        dbDoc.image_url,
        dbDoc.cover_image_url,
        dbDoc.media_url,
        dbDoc.thumbnail_url,
        dbDoc.file_url,
        dbDoc.fileUrl,
        dbDoc.video_file_url,
        dbDoc.cover_file_url,
      ].forEach(u => {
        if (typeof u === 'string' && u.trim() && (u.includes('.r2.dev') || u.includes('/storage/') || u.includes('/api/pyq/file'))) {
          rawUrls.add(u.trim());
        }
      });
    }
    if ((caller.isAdmin || isAuthorized) && Array.isArray(body?.mediaUrls)) {
      body.mediaUrls.forEach(u => {
        if (typeof u === 'string' && u.trim()) rawUrls.add(u.trim());
      });
    }

    // 4. Permanently delete every referenced R2 & Supabase Storage file
    const deletedStorage = [];
    const failedStorage = [];
    const bucketBindings = {
      modebook: env?.MODEBOOK_BUCKET || null,
      videostories: env?.VIDEOSTORIES_BUCKET || null,
      pyq: env?.PYQ_BUCKET || null,
    };

    for (const urlStr of rawUrls) {
      const r2Target = parseR2Target(urlStr);
      if (r2Target) {
        let removed = false;
        const candidates = r2Target.bucketHint === 'auto'
          ? ['modebook', 'videostories', 'pyq']
          : [r2Target.bucketHint, 'modebook', 'videostories', 'pyq'].filter((v, idx, arr) => arr.indexOf(v) === idx);

        for (const bName of candidates) {
          const binding = bucketBindings[bName];
          if (!binding) continue;
          try {
            const exists = await binding.head(r2Target.key);
            if (exists) {
              await binding.delete(r2Target.key);
              deletedStorage.push({ bucket: bName, key: r2Target.key });
              removed = true;
              break;
            }
          } catch (_) {}
        }
        if (!removed) {
          // Issue idempotent delete on primary hinted bucket in case head wasn't supported or already removed
          const primaryBinding = bucketBindings[r2Target.bucketHint];
          if (primaryBinding) {
            try {
              await primaryBinding.delete(r2Target.key);
              deletedStorage.push({ bucket: r2Target.bucketHint, key: r2Target.key, idempotent: true });
            } catch (delErr) {
              failedStorage.push({ key: r2Target.key, error: delErr?.message || 'R2 delete failed' });
            }
          }
        }
        continue;
      }

      const sbStorageTarget = parseSupabaseStorageTarget(urlStr);
      if (sbStorageTarget && sbUrl && sbKey) {
        try {
          const storageDelRes = await fetch(
            `${sbUrl}/storage/v1/object/${encodeURIComponent(sbStorageTarget.bucket)}/${sbStorageTarget.path.split('/').map(encodeURIComponent).join('/')}`,
            {
              method: 'DELETE',
              headers: {
                apikey: sbKey,
                Authorization: `Bearer ${sbKey}`,
              },
            }
          );
          if (storageDelRes.ok || storageDelRes.status === 404) {
            deletedStorage.push({ bucket: `supabase:${sbStorageTarget.bucket}`, key: sbStorageTarget.path });
          } else {
            failedStorage.push({ key: sbStorageTarget.path, status: storageDelRes.status });
          }
        } catch (sErr) {
          failedStorage.push({ key: sbStorageTarget.path, error: sErr?.message || 'Supabase storage delete error' });
        }
      }
    }

    // 5. Permanently delete DB rows from Cloudflare D1 (with Supabase fallback if DB unbound)
    let supabaseDeleted = false;
    if (env?.DB) {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM collections WHERE id = ?').bind(itemId),
        env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(itemId),
        env.DB.prepare('DELETE FROM media_objects WHERE post_id = ?').bind(itemId),
        env.DB.prepare('DELETE FROM media_render_records WHERE post_id = ?').bind(itemId),
        env.DB.prepare('DELETE FROM post_hashtags WHERE post_id = ?').bind(itemId),
        env.DB.prepare('DELETE FROM post_likes WHERE post_id = ?').bind(itemId),
        env.DB.prepare('DELETE FROM post_comments WHERE post_id = ?').bind(itemId),
        env.DB.prepare('DELETE FROM saved_reels WHERE reel_id = ?').bind(itemId),
        env.DB.prepare('DELETE FROM archived_posts WHERE post_id = ?').bind(itemId),
        env.DB.prepare("DELETE FROM collections WHERE collection_name IN ('comments', 'reel_comments', 'saved_reels', 'interactions') AND (json_extract(document, '$.reel_id') = ? OR json_extract(document, '$.target_id') = ?)").bind(itemId, itemId),
      ]);
      supabaseDeleted = true;
    } else if (sbUrl && sbKey) {
      const sbHeaders = {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
        Prefer: 'return=representation',
      };
      const [delCollRes, delPostRes] = await Promise.all([
        fetch(`${sbUrl}/rest/v1/collections?id=eq.${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: sbHeaders }),
        fetch(`${sbUrl}/rest/v1/posts?id=eq.${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: sbHeaders }),
        fetch(`${sbUrl}/rest/v1/media_objects?post_id=eq.${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }),
        fetch(`${sbUrl}/rest/v1/post_hashtags?post_id=eq.${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }),
        fetch(`${sbUrl}/rest/v1/likes?post_id=eq.${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }),
        fetch(`${sbUrl}/rest/v1/comments?post_id=eq.${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }),
        fetch(`${sbUrl}/rest/v1/saves?post_id=eq.${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }),
      ]);
      supabaseDeleted = delCollRes.ok || delPostRes.ok;

      // Also clean up related comments / saved entries / news / reels in `collections`
      await Promise.allSettled([
        fetch(`${sbUrl}/rest/v1/collections?collection_name=in.(reel_comments,saved_reels,interactions)&or=(document->>reel_id.eq.${encodeURIComponent(itemId)},document->>target_id.eq.${encodeURIComponent(itemId)})`, {
          method: 'DELETE',
          headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
        }),
      ]);
    }

    // 6. Add deleted reel tombstones in Render/Redis if Render backend is reachable
    try {
      const endpoint = foundCollection === 'reels' ? 'reels' : 'news';
      const reqHeaders = {};
      if (fbToken) reqHeaders['X-Firebase-Token'] = fbToken;
      if (authHeader) reqHeaders['Authorization'] = authHeader;
      await fetch(`${apiUrl}/api/${endpoint}/${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
        headers: reqHeaders,
      }).catch(() => {});
    } catch (_) {}

    return jsonResponse(request, {
      success: supabaseDeleted || deletedStorage.length > 0,
      id: itemId,
      collection: foundCollection,
      supabaseDeleted,
      deletedStorage,
      failedStorage,
    });
  } catch (err) {
    return jsonResponse(
      request,
      { success: false, error: err?.message || 'Edge deletion failed' },
      500
    );
  }
}
