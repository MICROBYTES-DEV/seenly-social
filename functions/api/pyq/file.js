// Serves PYQ PDFs & images directly from the bound Cloudflare R2 bucket (PYQ_BUCKET = pyq-parking-storage)
export async function onRequestGet(context) {
  const { request, env } = context;

  try {
    if (!env?.PYQ_BUCKET) {
      return Response.json({ success: false, error: 'PYQ_BUCKET binding is not configured' }, { status: 500 });
    }

    const url = new URL(request.url);
    const key = url.searchParams.get('key');
    if (!key) {
      return Response.json({ success: false, error: 'Missing key parameter' }, { status: 400 });
    }

    const object = await env.PYQ_BUCKET.get(key);
    if (!object) {
      return new Response('File not found in R2 storage', { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    if (!headers.get('Content-Type')) {
      headers.set('Content-Type', key.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
    }
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Access-Control-Allow-Origin', '*');

    const downloadName = url.searchParams.get('filename');
    if (url.searchParams.get('download') === '1') {
      const safeName = (downloadName || key.split('/').pop() || 'document.pdf').replace(/"/g, '');
      headers.set('Content-Disposition', `attachment; filename="${safeName}"`);
    } else {
      headers.set('Content-Disposition', 'inline');
    }

    return new Response(object.body, {
      status: 200,
      headers
    });
  } catch (err) {
    return Response.json({ success: false, error: err?.message || 'Failed to read from R2' }, { status: 500 });
  }
}
