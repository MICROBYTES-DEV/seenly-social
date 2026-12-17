#!/usr/bin/env node
/**
 * Systematic Staging Verification Tool for Seenly
 * Verifies live https://staging.seenly-social.pages.dev before promoting to production.
 */
import fs from 'node:fs';
import path from 'node:path';

const argUrl = process.argv.find((a) => a.startsWith('--url='));
const BASE_URL = (argUrl ? argUrl.slice(6) : 'https://staging.seenly-social.pages.dev').replace(/\/+$/, '');
const isStagingHost = BASE_URL.includes('staging.');

const results = [];

function record(name, ok, detail) {
  results.push({ name, ok, detail });
  const icon = ok ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${name} — ${detail}`);
}

async function fetchWithTiming(url, opts = {}) {
  const t0 = performance.now();
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(12000),
    headers: { 'Cache-Control': 'no-cache', ...(opts.headers || {}) },
    ...opts
  });
  const text = await res.text();
  const ms = Math.round(performance.now() - t0);
  return { res, text, ms };
}

function readWranglerVars() {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), 'wrangler.jsonc'), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed?.vars || {};
  } catch {
    return {};
  }
}

async function main() {
  console.log(`\n=== Seenly Systematic Staging Verification ===`);
  console.log(`Target: ${BASE_URL}\n`);

  // 1. Core Routes + Edge Middleware Headers + Staging Isolation
  const routes = [
    { path: '/', expectTitle: 'Seenly' },
    { path: '/pyq', expectTitle: 'PYQ PARKING' },
    { path: '/clips', expectTitle: 'Clips' },
    { path: '/discover', expectTitle: 'Discover' },
    { path: '/threads', expectTitle: 'Threads' }
  ];

  let homeHtml = '';

  for (const r of routes) {
    try {
      const { res, text, ms } = await fetchWithTiming(`${BASE_URL}${r.path}?_v=${Date.now()}`);
      if (r.path === '/') homeHtml = text;

      const titleMatch = text.match(/<title>([^<]+)<\/title>/i);
      const title = titleMatch ? titleMatch[1].trim() : '';
      const envHdr = res.headers.get('x-seenly-environment');
      const robotsHdr = res.headers.get('x-robots-tag') || '';
      const rateHdr = res.headers.get('x-ratelimit-limit');

      const routeOk =
        res.status === 200 &&
        title.toLowerCase().includes(r.expectTitle.toLowerCase()) &&
        (!isStagingHost || (envHdr === 'staging' && robotsHdr.includes('noindex')));

      record(
        `Route ${r.path}`,
        routeOk,
        `HTTP ${res.status} (${ms}ms) | title="${title.slice(0, 48)}" | env=${envHdr || 'none'} | rate=${rateHdr || 'none'}`
      );
    } catch (err) {
      record(`Route ${r.path}`, false, err.message);
    }
  }

  // 2. Compiled CSS (Tailwind v4) & Main JS Bundle Check
  try {
    const cssMatch = homeHtml.match(/\/assets\/index-[^"']+\.css/);
    const jsMatch = homeHtml.match(/\/assets\/index-[^"']+\.js/);

    if (!cssMatch) {
      record('CSS Bundle', false, 'No /assets/index-*.css found in HTML');
    } else {
      const { res, text, ms } = await fetchWithTiming(`${BASE_URL}${cssMatch[0]}`);
      const hasBottom0 = text.includes('.bottom-0');
      const hasInset0 = text.includes('.inset-0');
      const hasSpacing = text.includes('--spacing:');
      const hasLayerBase = text.includes('@layer base');
      const hasRawTailwindBase = text.includes('@tailwind base');
      const cssOk = res.status === 200 && hasBottom0 && hasInset0 && hasSpacing && hasLayerBase && !hasRawTailwindBase;
      record(
        'Tailwind v4 CSS Bundle',
        cssOk,
        `${cssMatch[0]} (${res.status}, ${Math.round(text.length / 1024)}KB, ${ms}ms) | bottom-0=${hasBottom0}, inset-0=${hasInset0}, spacing=${hasSpacing}`
      );
    }

    if (!jsMatch) {
      record('Main JS Bundle', false, 'No /assets/index-*.js found in HTML');
    } else {
      const { res, text, ms } = await fetchWithTiming(`${BASE_URL}${jsMatch[0]}`);
      record(
        'Main JS Bundle',
        res.status === 200 && text.length > 50000,
        `${jsMatch[0]} (${res.status}, ${Math.round(text.length / 1024)}KB, ${ms}ms)`
      );
    }
  } catch (err) {
    record('Asset Bundles', false, err.message);
  }

  // 3. SEO Files: robots.txt, sitemap.xml, llms.txt
  for (const file of ['/robots.txt', '/sitemap.xml', '/llms.txt']) {
    try {
      const { res, text, ms } = await fetchWithTiming(`${BASE_URL}${file}`);
      let valid = res.status === 200 && text.trim().length > 30;
      let extra = `${Math.round(text.length / 1024)}KB`;
      if (file === '/sitemap.xml') {
        const urlCount = (text.match(/<url>/g) || []).length;
        valid = valid && urlCount > 10;
        extra = `${urlCount} URLs`;
      }
      record(`SEO Asset ${file}`, valid, `HTTP ${res.status} (${ms}ms) | ${extra}`);
    } catch (err) {
      record(`SEO Asset ${file}`, false, err.message);
    }
  }

  // 4. Live Cloudflare D1 Database Health + Core Schema + Edge Dynamic ?paperId= Meta Injection
  try {
    const health = await fetchWithTiming(`${BASE_URL}/api/db?health=1`);
    let healthJson = {};
    try { healthJson = JSON.parse(health.text); } catch {}
    const healthOk =
      health.res.status === 200 &&
      healthJson.ok === true &&
      healthJson.backend === 'cloudflare-d1' &&
      Number(healthJson?.counts?.pyq_documents || 0) > 0;
    record(
      'Cloudflare D1 Health & Row Counts',
      healthOk,
      `HTTP ${health.res.status} (${health.ms}ms) | pyqs=${healthJson?.counts?.pyq_documents ?? 0}, posts=${healthJson?.counts?.posts ?? 0}, profiles=${healthJson?.counts?.profiles ?? 0}`
    );

    const queryTable = (table, cols = 'id') =>
      fetchWithTiming(`${BASE_URL}/api/db`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'select', table, columns: cols, limit: 1 }),
      });

    const [pyqRes, likesRes, cmtRes, postsRes, mediaRes, tracesRes, presetsRes] = await Promise.all([
      queryTable('pyq_documents', 'id, subject'),
      queryTable('post_likes', 'id'),
      queryTable('post_comments', 'id'),
      queryTable('posts', 'id'),
      queryTable('media_objects', 'id'),
      queryTable('audit_traces', 'id'),
      queryTable('media_filter_presets', 'id, code'),
    ]);

    let sample = null;
    try {
      const pyqPayload = JSON.parse(pyqRes.text);
      sample = Array.isArray(pyqPayload?.data) ? pyqPayload.data[0] : null;
    } catch {}
    record('D1 PYQ Read', pyqRes.res.status === 200 && !!sample?.id, `HTTP ${pyqRes.res.status} (${pyqRes.ms}ms) | sample=${sample?.id || 'none'}`);

    const tablesOk =
      likesRes.res.status === 200 &&
      cmtRes.res.status === 200 &&
      postsRes.res.status === 200 &&
      mediaRes.res.status === 200 &&
      tracesRes.res.status === 200 &&
      presetsRes.res.status === 200;
    record(
      'D1 Core Schema (posts/media/likes/comments/traces/filters)',
      tablesOk,
      `posts=${postsRes.res.status}, media=${mediaRes.res.status}, likes=${likesRes.res.status}, comments=${cmtRes.res.status}, traces=${tracesRes.res.status}, presets=${presetsRes.res.status}`
    );

    if (sample?.id) {
      const cleanSubj = String(sample.subject || '').split('//SEO//')[0].trim().slice(0, 24);
      const deep = await fetchWithTiming(`${BASE_URL}/pyq?paperId=${encodeURIComponent(sample.id)}`);
      const deepTitle = (deep.text.match(/<title>([^<]+)<\/title>/i) || [])[1] || '';
      const deepOk = deep.res.status === 200 && (!cleanSubj || deepTitle.toLowerCase().includes(cleanSubj.toLowerCase()));
      record('Dynamic PYQ Deep Link SEO', deepOk, `HTTP ${deep.res.status} (${deep.ms}ms) | title="${deepTitle.slice(0, 55)}"`);
    }
  } catch (err) {
    record('Cloudflare D1 + Deep Link Check', false, err.message);
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;
  console.log(`\n=== Summary: ${passed}/${results.length} passed, ${failed} failed ===`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
