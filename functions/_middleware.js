// Site-wide Cloudflare Pages Edge Rate Limiting Middleware
// Protects all routes and /api/* endpoints on www.seenly.social & seenly-social.pages.dev

const RATE_BUCKETS = new Map();
const MAX_TRACKED_KEYS = 5000;

function cleanupExpired(now) {
  if (RATE_BUCKETS.size <= MAX_TRACKED_KEYS) return;
  for (const [key, entry] of RATE_BUCKETS.entries()) {
    if (now > entry.resetAt) RATE_BUCKETS.delete(key);
  }
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const path = url.pathname.toLowerCase();

  // Skip immutable static assets & media files so UI assets always load fast
  if (
    path.startsWith('/assets/') ||
    /\.(?:js|css|png|jpg|jpeg|webp|svg|ico|woff2?|ttf|webmanifest)$/i.test(path)
  ) {
    return next();
  }

  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';

  const isApi = path.startsWith('/api/');
  const isWrite = request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS';

  const tier = isApi ? (isWrite ? 'api_write' : 'api_read') : 'page';
  const limit = isApi ? (isWrite ? 30 : 90) : 180;
  const windowMs = 60 * 1000;

  const now = Date.now();
  cleanupExpired(now);

  const bucketKey = `${tier}:${ip}`;
  let record = RATE_BUCKETS.get(bucketKey);
  if (!record || now > record.resetAt) {
    record = { count: 0, resetAt: now + windowMs };
  }

  record.count += 1;
  RATE_BUCKETS.set(bucketKey, record);

  const remaining = Math.max(0, limit - record.count);
  const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));

  if (record.count > limit) {
    const headers = new Headers({
      'Retry-After': String(retryAfterSec),
      'X-RateLimit-Limit': String(limit),
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': String(Math.ceil(record.resetAt / 1000)),
      'Content-Type': isApi ? 'application/json' : 'text/plain; charset=utf-8'
    });
    const body = isApi
      ? JSON.stringify({
          success: false,
          error: `Rate limit exceeded. Please retry in ${retryAfterSec}s.`
        })
      : `Too many requests. Please wait ${retryAfterSec} seconds and refresh.`;

    return new Response(body, { status: 429, headers });
  }

  const response = await next();
  const resHeaders = new Headers(response.headers);
  resHeaders.set('X-RateLimit-Limit', String(limit));
  resHeaders.set('X-RateLimit-Remaining', String(remaining));
  resHeaders.set('X-RateLimit-Reset', String(Math.ceil(record.resetAt / 1000)));

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: resHeaders
  });
}
