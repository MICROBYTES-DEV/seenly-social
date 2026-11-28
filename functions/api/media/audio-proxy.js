// Same-Origin Audio Proxy for Browser WebAudio / Mediabunny Muxing
// Strictly allowlisted to official Seenly & public music CDN domains (prevents SSRF).

const ALLOWED_AUDIO_HOSTS = [
  'saavncdn.com',
  'itunes.apple.com',
  'audius.co',
  'archive.org',
  'r2.dev',
  'supabase.co',
  'seenly.social',
];

function isAllowedHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  return ALLOWED_AUDIO_HOSTS.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Range',
    },
  });
}

export async function onRequestGet(context) {
  const { request } = context;
  const reqUrl = new URL(request.url);
  const target = reqUrl.searchParams.get('url') || '';

  if (!target) {
    return Response.json({ error: 'Missing url query parameter' }, { status: 400 });
  }

  let parsedTarget;
  try {
    parsedTarget = new URL(target);
  } catch {
    return Response.json({ error: 'Invalid target URL' }, { status: 400 });
  }

  if (parsedTarget.protocol !== 'https:' || !isAllowedHost(parsedTarget.hostname)) {
    return Response.json({ error: 'Audio host not in allowlist' }, { status: 403 });
  }

  try {
    const upstream = await fetch(parsedTarget.toString(), {
      headers: {
        'User-Agent': 'Seenly-Media-Proxy/1.0',
        'Accept': 'audio/*,video/mp4,*/*',
      },
    });

    if (!upstream.ok) {
      return Response.json({ error: `Upstream audio returned ${upstream.status}` }, { status: 502 });
    }

    const contentType = upstream.headers.get('content-type') || 'audio/mp4';
    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength > 25 * 1024 * 1024) {
      return Response.json({ error: 'Audio track exceeds 25MB proxy cap' }, { status: 413 });
    }

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(buffer.byteLength),
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    return Response.json({ error: err?.message || 'Audio proxy fetch failed' }, { status: 502 });
  }
}
