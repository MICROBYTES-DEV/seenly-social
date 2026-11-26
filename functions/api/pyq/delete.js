export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env?.PYQ_BUCKET) {
      return Response.json({ success: false, skipped: true }, { status: 501 });
    }

    const body = await request.json().catch(() => ({}));
    const fileUrl = String(body?.file_url || '');
    let key = String(body?.key || '');

    if (!key && fileUrl.includes('/api/pyq/file')) {
      try {
        const parsed = new URL(fileUrl, 'https://www.seenly.social');
        key = parsed.searchParams.get('key') || '';
      } catch (_) {}
    }

    if (!key && fileUrl.includes('.r2.dev/')) {
      key = fileUrl.split('.r2.dev/')[1].split('?')[0];
    }

    if (!key) {
      return Response.json({ success: false, error: 'Missing R2 object key' }, { status: 400 });
    }

    await env.PYQ_BUCKET.delete(key);
    return Response.json({ success: true, deleted_key: key });
  } catch (err) {
    return Response.json(
      { success: false, error: err?.message || 'Cloudflare R2 delete failed' },
      { status: 500 }
    );
  }
}
