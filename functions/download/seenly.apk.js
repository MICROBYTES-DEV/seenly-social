// Public stable Seenly APK download. The file lives in our own R2
// (MODEBOOK_BUCKET) behind the app gateway, which counts the download
// in D1 for the Dev Panel and serves the correct APK MIME type,
// filename, version and SHA-256 headers.
const GATEWAY = 'https://seenly-app-api.vipno1official.workers.dev/app/download';

async function proxy(context) {
  const { request } = context;
  const headers = new Headers();
  const range = request.headers.get('range');
  if (range) headers.set('range', range);
  // Forward attribution + client info so analytics can tell strip vs
  // popup vs direct and the real device/browser (hashed server-side).
  const referer = request.headers.get('referer');
  if (referer) headers.set('referer', referer);
  const ua = request.headers.get('user-agent');
  if (ua) headers.set('user-agent', ua);
  const src = new URL(request.url).searchParams.get('src');
  const gatewayUrl = src ? `${GATEWAY}?src=${encodeURIComponent(src)}` : GATEWAY;
  const upstream = await fetch(gatewayUrl, {
    method: request.method === 'HEAD' ? 'HEAD' : 'GET',
    headers,
  });
  const out = new Headers(upstream.headers);
  out.set('Content-Type', 'application/vnd.android.package-archive');
  if (!out.get('Content-Disposition')) {
    out.set('Content-Disposition',
      'attachment; filename="SeenlySocial-v1.0.1048.apk"');
  }
  out.set('Cache-Control', 'public, max-age=300');
  return new Response(request.method === 'HEAD' ? null : upstream.body, {
    status: upstream.status,
    headers: out,
  });
}

export const onRequestGet = proxy;
export const onRequestHead = proxy;
