// Same-origin Cloudflare R2 Media Streaming Endpoint with HTTP 206 Range Support
// Prevents mobile video seek/playback failures and CORS errors.

function parseRangeHeader(rangeHeader, totalSize) {
  if (!rangeHeader || !rangeHeader.startsWith('bytes=')) return null;
  const part = rangeHeader.replace(/^bytes=/, '').split(',')[0].trim();
  const [startStr, endStr] = part.split('-');
  let start = startStr ? Number(startStr) : 0;
  let end = endStr ? Number(endStr) : totalSize - 1;

  if (Number.isNaN(start)) start = 0;
  if (Number.isNaN(end) || end >= totalSize) end = totalSize - 1;
  if (start < 0 || start > end || start >= totalSize) return null;

  return { start, end, length: end - start + 1 };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const key = url.searchParams.get('key') || '';
  const bucketChoice = String(url.searchParams.get('bucket') || 'videostories').toLowerCase();

  if (!key) {
    return new Response('Missing media key', { status: 400 });
  }

  const bucket =
    bucketChoice === 'pyq'
      ? env?.PYQ_BUCKET
      : bucketChoice === 'modebook'
      ? env?.MODEBOOK_BUCKET
      : env?.VIDEOSTORIES_BUCKET;

  if (!bucket) {
    return new Response('R2 bucket binding unavailable', { status: 501 });
  }

  try {
    const rangeHeader = request.headers.get('Range');
    if (rangeHeader) {
      const head = await bucket.head(key);
      if (!head) return new Response('Media not found', { status: 404 });

      const parsed = parseRangeHeader(rangeHeader, head.size);
      if (!parsed) {
        return new Response('Range Not Satisfiable', {
          status: 416,
          headers: { 'Content-Range': `bytes */${head.size}` },
        });
      }

      const obj = await bucket.get(key, {
        range: { offset: parsed.start, length: parsed.length },
      });
      if (!obj) return new Response('Media not found', { status: 404 });

      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('Content-Type', headers.get('Content-Type') || 'application/octet-stream');
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Content-Range', `bytes ${parsed.start}-${parsed.end}/${head.size}`);
      headers.set('Content-Length', String(parsed.length));
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      headers.set('Access-Control-Allow-Origin', '*');

      return new Response(obj.body, { status: 206, headers });
    }

    const obj = await bucket.get(key);
    if (!obj) return new Response('Media not found', { status: 404 });

    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set('Content-Type', headers.get('Content-Type') || 'application/octet-stream');
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Length', String(obj.size));
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Access-Control-Allow-Origin', '*');

    return new Response(obj.body, { status: 200, headers });
  } catch (err) {
    return new Response(err?.message || 'Failed to read media from R2', { status: 500 });
  }
}
