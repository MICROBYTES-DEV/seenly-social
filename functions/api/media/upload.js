// Same-origin Cloudflare R2 Media Upload Function
// Uses VIDEOSTORIES_BUCKET (or MODEBOOK_BUCKET / PYQ_BUCKET) bound in wrangler.jsonc

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Firebase-Token',
    },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const formData = await request.formData();
    const file = formData.get('file') || formData.get('media');
    if (!file || typeof file === 'string') {
      return Response.json({ success: false, error: 'No media file provided' }, { status: 400 });
    }

    const mime = String(file.type || '').toLowerCase();
    const isAllowedMime =
      mime === '' ||
      ((mime.startsWith('image/') && !mime.includes('svg')) ||
        mime.startsWith('video/') ||
        mime.startsWith('audio/') ||
        mime === 'application/pdf');
    if (!isAllowedMime) {
      return Response.json(
        { success: false, error: `Unsupported or unsafe file type (${mime || 'unknown'})` },
        { status: 415 }
      );
    }

    const maxBytes = 100 * 1024 * 1024; // 100MB safety limit
    if ((file.size || 0) > maxBytes) {
      return Response.json({ success: false, error: 'File exceeds 100MB upload limit' }, { status: 413 });
    }

    const bucketChoice = String(formData.get('bucket') || 'videostories').toLowerCase();
    const bucket =
      bucketChoice === 'pyq'
        ? env?.PYQ_BUCKET
        : bucketChoice === 'modebook'
        ? env?.MODEBOOK_BUCKET
        : env?.VIDEOSTORIES_BUCKET;

    if (!bucket) {
      return Response.json(
        { success: false, error: `R2 bucket "${bucketChoice}" is not bound in Cloudflare Pages.` },
        { status: 501 }
      );
    }

    const rawFolder = String(formData.get('folder') || (file.type?.startsWith('video/') ? 'videos' : 'images'))
      .toLowerCase()
      .replace(/[^a-z0-9/_-]/g, '');
    const folder = rawFolder || 'uploads';
    const safeName = String(file.name || 'media.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
    const rand = Math.random().toString(36).slice(2, 8);
    const key = `${folder}/${Date.now()}_${rand}_${safeName}`;

    await bucket.put(key, await file.arrayBuffer(), {
      httpMetadata: {
        contentType: file.type || 'application/octet-stream',
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });

    const reqUrl = new URL(request.url);
    const sameOriginUrl = `${reqUrl.origin}/api/media/file?bucket=${encodeURIComponent(bucketChoice)}&key=${encodeURIComponent(key)}`;
    const r2PublicBase = String(env?.R2_PUBLIC_URL || '').replace(/\/+$/, '');
    const publicR2Url = bucketChoice === 'videostories' && r2PublicBase ? `${r2PublicBase}/${key}` : '';

    return Response.json({
      success: true,
      data: {
        bucket: bucketChoice,
        key,
        url: sameOriginUrl,
        public_url: publicR2Url || sameOriginUrl,
        content_type: file.type || 'application/octet-stream',
        size: file.size || 0,
      },
    });
  } catch (err) {
    return Response.json(
      { success: false, error: err?.message || 'R2 media upload failed' },
      { status: 500 }
    );
  }
}
