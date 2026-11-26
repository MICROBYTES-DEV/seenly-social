export async function onRequestGet() {
  return Response.json({
    ok: true,
    runtime: 'cloudflare-pages',
    sleepMode: false,
    timestamp: new Date().toISOString()
  });
}
