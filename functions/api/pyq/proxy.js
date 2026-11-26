// Same-origin PDF/Image proxy on Cloudflare Pages so pdfjs-dist & Blob downloads never hit CORS blocks
const ALLOWED_HOST_SUFFIXES = [
  '.r2.dev',
  '.supabase.co',
  'nyc.cloud.appwrite.io',
  'cloud.appwrite.io'
];

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const target = url.searchParams.get('url');
  if (!target) {
    return Response.json({ success: false, error: 'Missing url parameter' }, { status: 400 });
  }

  let parsedTarget;
  try {
    parsedTarget = new URL(target);
  } catch {
    return Response.json({ success: false, error: 'Invalid url parameter' }, { status: 400 });
  }

  if (parsedTarget.protocol !== 'https:') {
    return Response.json({ success: false, error: 'Only HTTPS URLs are allowed' }, { status: 400 });
  }

  const host = parsedTarget.hostname.toLowerCase();
  const isAllowed = ALLOWED_HOST_SUFFIXES.some((suffix) => host === suffix.replace(/^\./, '') || host.endsWith(suffix));
  if (!isAllowed) {
    return Response.json({ success: false, error: 'Host not permitted for proxy' }, { status: 403 });
  }

  try {
    const upstream = await fetch(parsedTarget.toString(), {
      method: 'GET',
      headers: { Accept: 'application/pdf,image/*,*/*' }
    });

    if (!upstream.ok) {
      return new Response(`Upstream returned HTTP ${upstream.status}`, { status: upstream.status });
    }

    const headers = new Headers();
    headers.set('Content-Type', upstream.headers.get('Content-Type') || 'application/pdf');
    headers.set('Cache-Control', 'public, max-age=3600');
    headers.set('Access-Control-Allow-Origin', '*');

    return new Response(upstream.body, {
      status: 200,
      headers
    });
  } catch (err) {
    return Response.json({ success: false, error: err?.message || 'Proxy fetch failed' }, { status: 502 });
  }
}
