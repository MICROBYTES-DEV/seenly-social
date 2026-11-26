export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    if (!env?.PYQ_BUCKET) {
      return Response.json(
        { success: false, error: 'R2 binding PYQ_BUCKET not configured; using direct cloud storage fallback.' },
        { status: 501 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return Response.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    const safeName = String(file.name || 'document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `pyq/${Date.now()}_${safeName}`;

    await env.PYQ_BUCKET.put(key, await file.arrayBuffer(), {
      httpMetadata: {
        contentType: file.type || 'application/pdf'
      }
    });

    // Serve directly via same-origin /api/pyq/file so it ALWAYS works from PYQ_BUCKET (pyq-parking-storage)
    const reqUrl = new URL(request.url);
    const fileUrl = `${reqUrl.origin}/api/pyq/file?key=${encodeURIComponent(key)}`;

    return Response.json({
      success: true,
      data: {
        key,
        file_url: fileUrl,
        file_name: file.name
      }
    });
  } catch (err) {
    return Response.json(
      { success: false, error: err?.message || 'Cloudflare R2 upload failed' },
      { status: 500 }
    );
  }
}
