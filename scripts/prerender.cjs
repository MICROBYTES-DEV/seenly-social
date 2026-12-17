const fs = require('fs');
const path = require('path');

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

function escHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchD1(apiOrigin, queryStr) {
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

async function fetchSupabase(sbUrl, sbKey, pathAndQuery) {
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

async function generatePrerenderedPages() {
  console.log('Generating statically prerendered HTML pages for SEO...');
  try {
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
    const SITE = 'https://www.seenly.social';

    const distPath = path.join(__dirname, '../dist');
    const indexHtmlPath = path.join(distPath, 'index.html');

    if (!fs.existsSync(indexHtmlPath)) {
      console.error('dist/index.html not found! Run this after vite build.');
      return;
    }

    let baseHtml = fs.readFileSync(indexHtmlPath, 'utf8');
    baseHtml = baseHtml.replace(/<noscript>.*?<\/noscript>/s, '');
    baseHtml = baseHtml.replace(/<div class="seo-content" id="seo-fallback">.*?<\/div>/s, '');

    const createPage = (routePath, title, description, canonicalUrl, contentHtml, jsonLd) => {
      const folderPath = path.join(distPath, routePath);
      if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath, { recursive: true });
      }

      let newHtml = baseHtml;
      newHtml = newHtml.replace(/<title>.*?<\/title>/, `<title>${escHtml(title)}</title>`);
      newHtml = newHtml.replace(/<meta name="title" content=".*?"\s*\/>/, `<meta name="title" content="${escHtml(title)}" />`);
      newHtml = newHtml.replace(/<meta name="description" content=".*?"\s*\/>/, `<meta name="description" content="${escHtml(description)}" />`);
      newHtml = newHtml.replace(/<link rel="canonical" href=".*?"\s*\/>/, `<link rel="canonical" href="${escHtml(canonicalUrl)}" />`);
      newHtml = newHtml.replace(/<meta property="og:title" content=".*?"\s*\/>/, `<meta property="og:title" content="${escHtml(title)}" />`);
      newHtml = newHtml.replace(/<meta property="og:description" content=".*?"\s*\/>/, `<meta property="og:description" content="${escHtml(description)}" />`);
      newHtml = newHtml.replace(/<meta property="og:url" content=".*?"\s*\/>/, `<meta property="og:url" content="${escHtml(canonicalUrl)}" />`);

      if (jsonLd) {
        newHtml = newHtml.replace(
          '</head>',
          `  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n  </head>`
        );
      }

      const crawlerDiv = `<div id="root"></div>\n    <div class="seo-content" id="seo-fallback">\n      ${contentHtml}\n    </div>`;
      newHtml = newHtml.replace('<div id="root"></div>', crawlerDiv);

      fs.writeFileSync(path.join(folderPath, 'index.html'), newHtml);
    };

    let [pyqs, colRows] = await Promise.all([
      fetchD1(d1Origin, 'table=pyq_documents&select=id,subject,course,dept,keywords,file_name,created_at&order=created_at.desc&limit=400'),
      fetchD1(d1Origin, 'table=collections&select=id,collection_name,document,updated_at&collection_name_in=admins,reels,news&order=updated_at.desc&limit=300'),
    ]);
    if (pyqs.length === 0 && sbUrl && sbKey) {
      pyqs = await fetchSupabase(sbUrl, sbKey, 'pyq_documents?select=id,subject,course,dept,keywords,file_name,created_at&order=created_at.desc&limit=400');
    }
    if (colRows.length === 0 && sbUrl && sbKey) {
      colRows = await fetchSupabase(sbUrl, sbKey, 'collections?select=id,collection_name,document,updated_at&collection_name=in.(admins,reels,news)&order=updated_at.desc&limit=300');
    }

    const users = colRows.filter(r => r.collection_name === 'admins' && r.document?.username).map(r => ({ ...r.document, id: r.id }));
    const reels = colRows.filter(r => r.collection_name === 'reels' && r.document && r.document.visibility !== 'private').map(r => ({ ...r.document, id: r.id }));
    const posts = colRows.filter(r => r.collection_name === 'news' && r.document).map(r => ({ ...r.document, id: r.id }));

    const generateAppShell = (content) => `
      <main style="max-width:900px;margin:0 auto;padding:24px;font-family:sans-serif;line-height:1.6;">
        <header style="border-bottom:1px solid #e5d9c3;padding-bottom:12px;margin-bottom:20px;">
          <a href="/" style="font-weight:900;font-size:20px;color:#142a20;text-decoration:none;">Seenly Social</a>
          <nav style="margin-top:8px;display:flex;gap:14px;flex-wrap:wrap;font-size:13px;">
            <a href="/">Home</a>
            <a href="/pyq">PYQ PARKING (DU Papers)</a>
            <a href="/clips">Clips</a>
            <a href="/discover">Discover</a>
            <a href="/threads">Threads</a>
          </nav>
        </header>
        ${content}
      </main>
    `;

    // 1. Prerender Dedicated /pyq Catalog Page (Full DU Question Bank SEO)
    const pyqHtml = generateAppShell(`
      <h1>PYQ PARKING — Delhi University (DU) Previous Year Question Papers</h1>
      <p>Search, view online &amp; free download Delhi University (DU) PYQs organized by Subject, Department, Course, UPC Subject Code, Year, and Semester.</p>
      <ul>
        ${pyqs.map(p => `
          <li>
            <a href="/pyq?paperId=${encodeURIComponent(p.id)}">
              <strong>${escHtml((p.subject || p.file_name || 'Question Paper').split('//SEO//')[0])}</strong>
            </a>
            <span> — ${escHtml(p.dept || '')} ${escHtml(p.course || '')} ${escHtml(p.keywords || '')}</span>
          </li>`).join('')}
      </ul>
    `);
    createPage(
      'pyq',
      'PYQ PARKING — Delhi University (DU) Question Papers PDF | Seenly',
      `Browse ${pyqs.length || 'all'} Delhi University (DU) Previous Year Question Papers by Subject, UPC Code, Year & Semester with free PDF view & download on Seenly PYQ PARKING.`,
      `${SITE}/pyq`,
      pyqHtml,
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "PYQ PARKING — Delhi University Question Papers",
        "url": `${SITE}/pyq`,
        "description": "Free Delhi University (DU) previous year question papers archive with UPC, Year and Semester filters.",
        "numberOfItems": pyqs.length
      }
    );

    // 2. Prerender Dedicated /clips, /discover, /threads Pages
    const clipsHtml = generateAppShell(`
      <h1>Trending Short Clips on Seenly</h1>
      <p>Watch viral creator clips and 24-hour trending routines on Seenly Social.</p>
      <ul>
        ${reels.slice(0, 60).map(r => `<li><a href="/clips/${encodeURIComponent(r.id)}">${escHtml(r.title || r.caption || 'Seenly Clip')}</a> — @${escHtml(r.creator_handle || r.creator_name || 'creator')}</li>`).join('')}
      </ul>
    `);
    createPage('clips', 'Trending Short Clips & Videos | Seenly Social', 'Watch 24h trending short-form videos and creator clips on Seenly Social.', `${SITE}/clips`, clipsHtml, {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": "Trending Short Clips | Seenly",
      "url": `${SITE}/clips`
    });

    const discoverHtml = generateAppShell(`
      <h1>Discover Creators, Clips &amp; DU Study Resources | Seenly</h1>
      <p>Explore creators, hashtags, short-form clips, and Delhi University PYQ PARKING.</p>
      <h2>Featured Creators</h2>
      <ul>
        ${users.slice(0, 50).map(u => `<li><a href="/@${encodeURIComponent(u.username)}">${escHtml(u.name || u.username)} (@${escHtml(u.username)})</a></li>`).join('')}
      </ul>
    `);
    createPage('discover', 'Discover Creators & Trending Clips | Seenly Social', 'Discover popular creators, trending tags, and viral videos on Seenly Social.', `${SITE}/discover`, discoverHtml, null);

    const threadsHtml = generateAppShell(`
      <h1>Community Posts &amp; Threads | Seenly Social</h1>
      <ul>
        ${posts.slice(0, 40).map(p => `<li><strong>${escHtml(p.author_name || 'Creator')}</strong>: ${escHtml((p.content || p.caption || p.title || '').slice(0, 180))}</li>`).join('')}
      </ul>
    `);
    createPage('threads', 'Community Discussions & Threads | Seenly Social', 'Read community posts, student discussions, and updates on Seenly Social.', `${SITE}/threads`, threadsHtml, null);

    // 3. Prerender Legal / Architecture Documentation Pages
    const docs = [
      { route: 'privacy', file: 'PRIVACY.md', title: 'Privacy Policy | Seenly' },
      { route: 'e2ee', file: 'E2EE.md', title: 'End-to-End Encryption | Seenly' },
      { route: 'security', file: 'SECURITY.md', title: 'Security | Seenly' },
      { route: 'architecture', file: 'ARCHITECTURE.md', title: 'Architecture | Seenly' },
      { route: 'terms', file: 'LICENSE.md', title: 'Terms & License | Seenly' },
    ];

    let aggregatedDocs = '';
    for (const doc of docs) {
      const docPath = path.join(__dirname, '../', doc.file);
      let content = '';
      if (fs.existsSync(docPath)) {
        const md = fs.readFileSync(docPath, 'utf8');
        const htmlContent = md
          .replace(/^### (.*$)/gim, '<h3>$1</h3>')
          .replace(/^## (.*$)/gim, '<h2>$1</h2>')
          .replace(/^# (.*$)/gim, '<h1>$1</h1>')
          .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
          .replace(/\n$/gim, '<br />');
        const rawHTML = `<article id="${doc.route}">${htmlContent}</article>`;
        content = generateAppShell(rawHTML);
        aggregatedDocs += rawHTML;
      } else {
        content = generateAppShell(`<article><h1>${doc.title}</h1></article>`);
      }

      createPage(doc.route, doc.title, `Read the official Seenly ${doc.title}`, `${SITE}/${doc.route}`, content, {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": doc.title,
        "url": `${SITE}/${doc.route}`
      });
    }

    // 4. Inject home shell + PYQ + Clips + Posts + Creators into dist/index.html
    const homeShell = generateAppShell(`
      <h1>Seenly Social — Privacy-First Clips, Feed &amp; DU PYQ PARKING</h1>
      <p>Short-form creator clips, community posts, E2EE encrypted chat, and Delhi University Question Papers (PYQ PARKING).</p>
      <h2>Latest Posts</h2>
      <ul>${posts.slice(0, 20).map(p => `<li><strong>${escHtml(p.author_name || 'Creator')}</strong>: ${escHtml((p.content || p.title || '').slice(0, 140))}</li>`).join('')}</ul>
      <h2>Delhi University PYQ PARKING (${pyqs.length} Papers)</h2>
      <ul>${pyqs.slice(0, 40).map(p => `<li><a href="/pyq?paperId=${encodeURIComponent(p.id)}">${escHtml((p.subject || p.file_name || 'PYQ').split('//SEO//')[0])}</a> (${escHtml(p.course || p.dept || 'DU')})</li>`).join('')}</ul>
      <h2>Top Creators</h2>
      <ul>${users.slice(0, 30).map(u => `<li><a href="/@${encodeURIComponent(u.username)}">@${escHtml(u.username)}</a></li>`).join('')}</ul>
      ${aggregatedDocs}
    `);

    let mainIndexHtml = baseHtml;
    mainIndexHtml = mainIndexHtml.replace('<div id="root"></div>', `<div id="root"></div>\n    <div class="seo-content" id="seo-fallback">\n      ${homeShell}\n    </div>`);
    fs.writeFileSync(indexHtmlPath, mainIndexHtml);
    console.log('Updated dist/index.html with detailed native HTML shell and embedded documentation.');
    console.log(`Successfully prerendered ${users.length} profiles, ${reels.length} clips, ${pyqs.length} PYQs, ${posts.length} posts, and ${docs.length} documentation pages!`);
  } catch (error) {
    console.error('Failed to run prerenderer:', error);
  }
}

generatePrerenderedPages().finally(() => {
  process.exit(0);
});
