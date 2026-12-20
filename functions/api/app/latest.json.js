// Stable APK metadata (version, size, SHA-256, download count) from
// the app gateway — the PYQ banner shows exactly what will download.
export async function onRequestGet() {
  const upstream = await fetch(
    'https://seenly-app-api.vipno1official.workers.dev/app/latest.json');
  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
