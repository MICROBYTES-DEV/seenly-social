// Site-wide Cloudflare Pages Edge Rate Limiting + Dynamic Per-Route SEO & OpenGraph Meta Injector
// Protects all routes and /api/* endpoints on www.seenly.social & seenly-social.pages.dev

const RATE_BUCKETS = new Map();
const MAX_TRACKED_KEYS = 5000;
const CANONICAL_ORIGIN = 'https://www.seenly.social';

function cleanupExpired(now) {
  if (RATE_BUCKETS.size <= MAX_TRACKED_KEYS) return;
  for (const [key, entry] of RATE_BUCKETS.entries()) {
    if (now > entry.resetAt) RATE_BUCKETS.delete(key);
  }
}

async function resolveEdgePageMeta(url, env) {
  const cleanPath = url.pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const tabParam = (url.searchParams.get('tab') || url.searchParams.get('page') || '').toLowerCase();
  const paperId = url.searchParams.get('paperId') || url.searchParams.get('pyqId') || '';

  // 1. Specific PYQ Paper Share Card / Deep Link SEO (Cloudflare D1 primary, Supabase fallback)
  if ((cleanPath === '/pyq' || tabParam === 'pyq' || paperId) && paperId) {
    try {
      let p = null;
      if (env?.DB) {
        p = await env.DB
          .prepare('SELECT id, subject, course, dept, keywords, file_name FROM pyq_documents WHERE id = ? LIMIT 1')
          .bind(paperId)
          .first()
          .catch(() => null);
      }
      if (!p) {
        const sbUrl = env?.VITE_SUPABASE_URL || '';
        const sbKey = env?.VITE_SUPABASE_ANON_KEY || '';
        if (sbUrl && sbKey) {
          const res = await fetch(
            `${sbUrl}/rest/v1/pyq_documents?select=id,subject,course,dept,keywords,file_name&id=eq.${encodeURIComponent(paperId)}&limit=1`,
            { headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` } }
          ).catch(() => null);
          if (res?.ok) {
            const rows = await res.json().catch(() => []);
            p = Array.isArray(rows) ? rows[0] : null;
          }
        }
      }
      if (p) {
          const cleanSubject = String(p.subject || p.file_name || 'DU Question Paper').split('//SEO//')[0].trim();
          const metaParts = [p.dept, p.course, p.keywords].filter(Boolean).join(' • ');
          const title = `${cleanSubject} (${p.course || p.dept || 'DU'}) — PYQ PARKING | Seenly`;
          const description = `View & Free Download Delhi University (DU) ${cleanSubject} Question Paper PDF (${metaParts || 'Official PYQ'}) on Seenly PYQ PARKING.`;
          const canonical = `${CANONICAL_ORIGIN}/pyq?paperId=${encodeURIComponent(paperId)}`;
          return { title, description, canonical };
      }
    } catch (_) {}
  }

  // 2. Route-specific SEO
  if (cleanPath === '/pyq' || tabParam === 'pyq') {
    return {
      title: 'PYQ PARKING — Delhi University (DU) Question Papers PDF | Seenly',
      description: 'Search, view online & download Delhi University (DU) Previous Year Question Papers organized by Subject, UPC Code, Year & Semester on Seenly PYQ PARKING.',
      canonical: `${CANONICAL_ORIGIN}/pyq`,
    };
  }
  if (cleanPath === '/clips' || cleanPath === '/reels' || cleanPath.startsWith('/clips/') || tabParam === 'clips') {
    return {
      title: 'Trending Short Clips & Videos | Seenly Social',
      description: 'Watch 24h trending short-form videos, creator routines, and viral clips on Seenly Social.',
      canonical: `${CANONICAL_ORIGIN}${cleanPath === '/reels' ? '/clips' : cleanPath}`,
    };
  }
  if (cleanPath === '/discover' || cleanPath === '/explore' || tabParam === 'explore' || tabParam === 'discover') {
    return {
      title: 'Discover Creators, Clips & Trending Tags | Seenly Social',
      description: 'Explore top creators, trending hashtags, and popular routines across Seenly Social.',
      canonical: `${CANONICAL_ORIGIN}/discover`,
    };
  }
  if (cleanPath === '/threads' || tabParam === 'threads') {
    return {
      title: 'Community Discussions & Threads | Seenly Social',
      description: 'Join public discussions, student updates, and community threads on Seenly Social.',
      canonical: `${CANONICAL_ORIGIN}/threads`,
    };
  }
  if (cleanPath.startsWith('/@')) {
    const handle = decodeURIComponent(cleanPath.slice(2)).replace(/[^a-zA-Z0-9._-]/g, '');
    if (handle) {
      return {
        title: `@${handle} — Profile & Clips | Seenly Social`,
        description: `View posts, clips, and profile updates from @${handle} on Seenly Social.`,
        canonical: `${CANONICAL_ORIGIN}/@${handle}`,
      };
    }
  }

  return null;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname.toLowerCase();

  // Skip immutable static assets & media files so UI assets always load fast
  if (
    path.startsWith('/assets/') ||
    /\.(?:js|css|png|jpg|jpeg|webp|svg|ico|woff2?|ttf|webmanifest|xml|txt)$/i.test(path)
  ) {
    return next();
  }

  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';

  const isApi = path.startsWith('/api/');
  const isDbApi = path === '/api/db';
  const isWrite = request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS';

  const tier = isDbApi ? 'api_db' : (isApi ? (isWrite ? 'api_write' : 'api_read') : 'page');
  const limit = isDbApi ? 180 : (isApi ? (isWrite ? 30 : 90) : 180);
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

  const host = url.hostname.toLowerCase();
  // Any branch/hash preview subdomain of the Pages project is staging;
  // only the bare seenly-social.pages.dev and the custom domain are production.
  const isStagingOrPreview =
    host.startsWith('staging.') ||
    host.endsWith('.seenly-social.pages.dev');

  resHeaders.set('X-Seenly-Environment', isStagingOrPreview ? 'staging' : 'production');
  if (isStagingOrPreview) {
    resHeaders.set('X-Robots-Tag', 'noindex, nofollow');
  }

  const contentType = resHeaders.get('Content-Type') || '';

  if (!isApi && (request.method === 'GET' || request.method === 'HEAD') && contentType.includes('text/html')) {
    const clean = path.replace(/\/+$/, '') || '/';
    const LOCALES = ['zh', 'ru', 'ko', 'ja', 'es', 'pt', 'ar', 'fr', 'de', 'id', 'hi', 'it', 'tr', 'vi', 'th', 'pl', 'nl'];
    const KNOWN = new Set(['/', '/index.html', '/demo.html', '/app', '/download', '/faq', '/pyq', '/clips',
      '/discover', '/explore', '/threads', '/reels', '/stories', '/privacy', '/terms', '/e2ee', '/security',
      '/architecture', '/admin', '/dev', '/developer', '/messages', '/chat', '/profile', '/account',
      '/create', '/add', '/settings', '/notifications', '/search', '/login', '/signup', '/seenly-editor',
      ...LOCALES.map(c => '/' + c)]);
    const KNOWN_PREFIX = ['/@', '/clips/', '/reels/', '/stories/', '/pyq/', '/seenly-editor/', '/download/',
      '/.well-known/', '/profile/', '/messages/', '/chat/', '/settings/'];
    const isKnown = KNOWN.has(clean) || KNOWN_PREFIX.some(pfx => clean.startsWith(pfx));
    if (!isKnown) {
      resHeaders.set('Content-Type', 'text/html; charset=utf-8');
      resHeaders.set('X-Robots-Tag', 'noindex, nofollow');
      const body = request.method === 'HEAD' ? null : `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Page not found | Seenly Social</title></head><body style="font-family:sans-serif;max-width:640px;margin:40px auto;padding:24px;line-height:1.6"><h1>Page not found</h1><p>This page does not exist on Seenly Social.</p><nav><a href="/">Home</a> · <a href="/clips/">Clips</a> · <a href="/app/">Get the App</a> · <a href="/faq/">FAQ</a> · <a href="/hi/">हिन्दी</a></nav></body></html>`;
      return new Response(body, { status: 404, headers: resHeaders });
    }
  }

  if (!isApi && request.method === 'GET' && contentType.includes('text/html') && typeof HTMLRewriter !== 'undefined') {
    const pageMeta = await resolveEdgePageMeta(url, env);
    if (pageMeta) {
      const wrapped = new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: resHeaders,
      });
      let rewriter = new HTMLRewriter()
        .on('title', {
          element(el) {
            el.setInnerContent(pageMeta.title);
          }
        })
        .on('meta[name="title"], meta[property="og:title"], meta[name="twitter:title"]', {
          element(el) {
            el.setAttribute('content', pageMeta.title);
          }
        })
        .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', {
          element(el) {
            el.setAttribute('content', pageMeta.description);
          }
        })
        .on('meta[property="og:url"], meta[name="twitter:url"]', {
          element(el) {
            el.setAttribute('content', pageMeta.canonical);
          }
        })
        .on('link[rel="canonical"]', {
          element(el) {
            el.setAttribute('href', pageMeta.canonical);
          }
        });

      if (isStagingOrPreview) {
        rewriter = rewriter.on('meta[name="robots"], meta[name="googlebot"], meta[name="bingbot"]', {
          element(el) {
            el.setAttribute('content', 'noindex, nofollow');
          }
        });
      }

      return rewriter.transform(wrapped);
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: resHeaders
  });
}
