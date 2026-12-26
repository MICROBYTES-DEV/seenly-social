/**
 * @project Seenly Social
 * Live Database Sitemap Generator (social routes first; study papers secondary)
 */

const fs = require('fs');
const path = require('path');
const { LOCALES } = require('./locales.cjs');

const DOMAIN = 'https://www.seenly.social';
const today = new Date().toISOString().split('T')[0];

function readEnvVars() {
  const env = { ...process.env };
  const envFile = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([^#=]+?)\s*=\s*(.+?)\s*$/);
      if (m && !env[m[1]]) {
        env[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim();
      }
    }
  }
  return env;
}

function xmlEscape(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchD1Json(apiOrigin, queryStr) {
  if (!apiOrigin) return [];
  try {
    const res = await fetch(`${apiOrigin}/api/db?${queryStr}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const payload = await res.json();
    return Array.isArray(payload?.data) ? payload.data : [];
  } catch (_) {
    return [];
  }
}

async function fetchSupabaseJson(sbUrl, sbKey, pathAndQuery) {
  if (!sbUrl || !sbKey) return [];
  try {
    const res = await fetch(`${sbUrl}/rest/v1/${pathAndQuery}`, {
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (_) {
    return [];
  }
}

function slugify(str = '') {
  return String(str).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'subject';
}

async function generateSitemap() {
  const env = readEnvVars();
  let branch = String(env.CF_PAGES_BRANCH || '').toLowerCase();
  if (!branch) {
    const headFile = path.resolve(__dirname, '../.git/HEAD');
    if (fs.existsSync(headFile)) {
      const m = fs.readFileSync(headFile, 'utf8').match(/ref:\s*refs\/heads\/(.+)/i);
      if (m) branch = m[1].trim().toLowerCase();
    }
  }
  const d1Origin = env.D1_GATEWAY_ORIGIN || (branch && branch !== 'main' ? 'https://staging.seenly-social.pages.dev' : 'https://www.seenly.social');
  const sbUrl = env.VITE_SUPABASE_URL || '';
  const sbKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY || '';

  const routes = [
    { path: '/', changefreq: 'daily', priority: '1.0', lastmod: today },
    { path: '/clips/', changefreq: 'hourly', priority: '0.95', lastmod: today },
    { path: '/app/', changefreq: 'weekly', priority: '0.9', lastmod: today },
    { path: '/discover/', changefreq: 'daily', priority: '0.9', lastmod: today },
    { path: '/threads/', changefreq: 'daily', priority: '0.85', lastmod: today },
    { path: '/faq/', changefreq: 'monthly', priority: '0.7', lastmod: today },
    { path: '/pyq/', changefreq: 'daily', priority: '0.6', lastmod: today },
    { path: '/privacy/', changefreq: 'monthly', priority: '0.5', lastmod: today },
    { path: '/terms/', changefreq: 'monthly', priority: '0.5', lastmod: today },
    { path: '/e2ee/', changefreq: 'monthly', priority: '0.6', lastmod: today },
    { path: '/security/', changefreq: 'monthly', priority: '0.6', lastmod: today },
    { path: '/architecture/', changefreq: 'monthly', priority: '0.6', lastmod: today },
  ];

  // Localized landing pages with reciprocal hreflang alternates.
  const localeAlternates = LOCALES.map(l => ({ hreflang: l.code, href: DOMAIN + l.path }));
  localeAlternates.push({ hreflang: 'x-default', href: DOMAIN + '/' });
  routes[0].alternates = localeAlternates;
  for (const loc of LOCALES) {
    if (loc.code === 'en') continue;
    routes.push({ path: loc.path, changefreq: 'weekly', priority: '0.85', lastmod: today, alternates: localeAlternates });
  }

  let [pyqRows, colRows] = await Promise.all([
    fetchD1Json(d1Origin, 'table=pyq_documents&select=id,subject,file_name,created_at&order=created_at.desc&limit=2000'),
    fetchD1Json(d1Origin, 'table=collections&select=id,collection_name,document,updated_at&collection_name_in=admins,reels,news&order=updated_at.desc&limit=400'),
  ]);

  if (pyqRows.length === 0 && sbUrl && sbKey) {
    pyqRows = await fetchSupabaseJson(sbUrl, sbKey, 'pyq_documents?select=id,subject,file_name,created_at&order=created_at.desc&limit=2000');
  }
  if (colRows.length === 0 && sbUrl && sbKey) {
    colRows = await fetchSupabaseJson(sbUrl, sbKey, 'collections?select=id,collection_name,document,updated_at&collection_name=in.(admins,reels,news)&order=updated_at.desc&limit=400');
  }

  const publicDir = path.resolve(__dirname, '../public');
  const existingSitemapPath = path.join(publicDir, 'sitemap.xml');
  if (pyqRows.length === 0 && fs.existsSync(existingSitemapPath)) {
    const existingXml = fs.readFileSync(existingSitemapPath, 'utf8');
    if ((existingXml.match(/<url>/g) || []).length > 20) {
      console.warn('⚠️ D1/Supabase returned 0 PYQs during build; preserving existing public/sitemap.xml cleanly.');
      const missing = LOCALES.filter(l => l.code !== 'en' && !existingXml.includes(`<loc>${DOMAIN}${l.path}</loc>`));
      if (missing.length) {
        const alt = LOCALES.map(l => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${DOMAIN}${l.path}"/>`).join('\n')
          + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${DOMAIN}/"/>`;
        const entries = missing.map(l => `  <url>\n    <loc>${DOMAIN}${l.path}</loc>\n${alt}\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>`).join('\n');
        let xml = existingXml.replace('</urlset>', entries + '\n</urlset>');
        if (!xml.includes('xmlns:xhtml')) {
          xml = xml.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">');
        }
        fs.writeFileSync(existingSitemapPath, xml, 'utf-8');
        console.log(`Added ${missing.length} localized URLs to preserved sitemap.`);
      }
      return;
    }
  }

  const subjectSlugs = new Set();
  for (const p of pyqRows) {
    if (!p?.id) continue;
    const mod = (p.created_at || today).split('T')[0];
    routes.push({
      path: `/pyq?paperId=${encodeURIComponent(p.id)}`,
      changefreq: 'weekly',
      priority: '0.5',
      lastmod: mod,
    });
    const subjectName = String(p.subject || p.file_name || '').split('//SEO//')[0].trim();
    if (subjectName) subjectSlugs.add(slugify(subjectName));
  }
  for (const slug of subjectSlugs) {
    routes.push({ path: `/pyq/subject/${slug}/`, changefreq: 'weekly', priority: '0.55', lastmod: today });
  }

  const seenUsernames = new Set();
  for (const row of colRows) {
    const doc = row?.document || {};
    const mod = (row?.updated_at || doc?.created_at || today).split('T')[0];
    if (row.collection_name === 'admins' && doc.username) {
      const uname = String(doc.username).trim().replace(/^@/, '');
      if (uname && !seenUsernames.has(uname.toLowerCase())) {
        seenUsernames.add(uname.toLowerCase());
        routes.push({
          path: `/@${encodeURIComponent(uname)}`,
          changefreq: 'weekly',
          priority: '0.7',
          lastmod: mod,
        });
      }
    } else if (row.collection_name === 'reels' && doc.visibility !== 'private') {
      routes.push({
        path: `/clips/${encodeURIComponent(row.id)}`,
        changefreq: 'weekly',
        priority: '0.75',
        lastmod: mod,
      });
    } else if (row.collection_name === 'news') {
      routes.push({
        path: `/?post=${encodeURIComponent(row.id)}`,
        changefreq: 'weekly',
        priority: '0.7',
        lastmod: mod,
      });
    }
  }

  const sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${routes.map(r => `  <url>
    <loc>${xmlEscape(DOMAIN + r.path)}</loc>${(r.alternates || []).map(a => `
    <xhtml:link rel="alternate" hreflang="${xmlEscape(a.hreflang)}" href="${xmlEscape(a.href)}"/>`).join('')}
    <lastmod>${xmlEscape(r.lastmod || today)}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  fs.writeFileSync(existingSitemapPath, sitemapContent, 'utf-8');
  console.log(`✅ Generated sitemap.xml with ${routes.length} URLs (${pyqRows.length} PYQs) in public/ directory successfully!`);
}

generateSitemap().catch((err) => {
  console.warn('Sitemap generation notice:', err?.message);
});
