const fs = require('fs');
const path = require('path');
const { LOCALES } = require('./locales.cjs');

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

function slugify(str = '') {
  return String(str).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'subject';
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

    const createPage = (routePath, title, description, canonicalUrl, contentHtml, jsonLd, opts = {}) => {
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
      newHtml = newHtml.replace(/<meta name="twitter:title" content=".*?"\s*\/>/, `<meta name="twitter:title" content="${escHtml(title)}" />`);
      newHtml = newHtml.replace(/<meta name="twitter:description" content=".*?"\s*\/>/, `<meta name="twitter:description" content="${escHtml(description)}" />`);
      newHtml = newHtml.replace(/<meta name="twitter:url" content=".*?"\s*\/>/, `<meta name="twitter:url" content="${escHtml(canonicalUrl)}" />`);
      if (opts.lang) {
        newHtml = newHtml.replace(/<html lang="[^"]*"( dir="[^"]*")?>/, `<html lang="${opts.lang}"${opts.dir ? ` dir="${opts.dir}"` : ''}>`);
      }
      if (opts.ogLocale) {
        newHtml = newHtml.replace(/<meta property="og:locale" content=".*?"\s*\/>/, `<meta property="og:locale" content="${opts.ogLocale}" />`);
      }
      if (!opts.keepHreflang) {
        // hreflang alternates in index.html describe the home page and its
        // localized versions only; other routes must not inherit them.
        newHtml = newHtml.replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*" \/>/g, '');
      }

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
      fetchD1(d1Origin, 'table=pyq_documents&select=id,subject,course,dept,keywords,file_name,created_at&order=created_at.desc&limit=2000'),
      fetchD1(d1Origin, 'table=collections&select=id,collection_name,document,updated_at&collection_name_in=admins,reels,news&order=updated_at.desc&limit=300'),
    ]);
    if (pyqs.length === 0 && sbUrl && sbKey) {
      pyqs = await fetchSupabase(sbUrl, sbKey, 'pyq_documents?select=id,subject,course,dept,keywords,file_name,created_at&order=created_at.desc&limit=2000');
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
            <a href="/clips">Clips</a>
            <a href="/discover">Discover</a>
            <a href="/threads">Threads</a>
            <a href="/app">Get the App</a>
            <a href="/faq">FAQ</a>
            <a href="/pyq">Study Papers (PYQ)</a>
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms</a>
            <a href="/security">Security</a>
          </nav>
        </header>
        ${content}
        <footer style="border-top:1px solid #e5d9c3;padding-top:12px;margin-top:24px;font-size:13px;">
          <nav aria-label="Languages" style="display:flex;gap:12px;flex-wrap:wrap;">
            ${LOCALES.map(l => `<a href="${l.path}" hreflang="${l.code}" lang="${l.code}">${escHtml(l.name)}</a>`).join('')}
          </nav>
          <nav style="margin-top:8px;display:flex;gap:14px;flex-wrap:wrap;">
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms of Service</a>
            <a href="/security">Security</a>
            <a href="/e2ee">End-to-End Encryption</a>
          </nav>
        </footer>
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
      `${SITE}/pyq/`,
      pyqHtml,
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "PYQ PARKING — Delhi University Question Papers",
        "url": `${SITE}/pyq/`,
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
    createPage('clips', 'Trending Short Clips & Videos | Seenly Social', 'Watch 24h trending short-form videos and creator clips on Seenly Social.', `${SITE}/clips/`, clipsHtml, {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": "Trending Short Clips | Seenly",
      "url": `${SITE}/clips/`
    });

    const discoverHtml = generateAppShell(`
      <h1>Discover Creators &amp; Clips | Seenly Social</h1>
      <p>Explore creators, hashtags, music and short-form clips on Seenly Social.</p>
      <h2>Featured Creators</h2>
      <ul>
        ${users.slice(0, 50).map(u => `<li><a href="/@${encodeURIComponent(u.username)}">${escHtml(u.name || u.username)} (@${escHtml(u.username)})</a></li>`).join('')}
      </ul>
    `);
    createPage('discover', 'Discover Creators & Trending Clips | Seenly Social', 'Discover popular creators, trending tags, and viral videos on Seenly Social.', `${SITE}/discover/`, discoverHtml, null);

    const threadsHtml = generateAppShell(`
      <h1>Community Posts &amp; Threads | Seenly Social</h1>
      <ul>
        ${posts.slice(0, 40).map(p => `<li><strong>${escHtml(p.author_name || 'Creator')}</strong>: ${escHtml((p.content || p.caption || p.title || '').slice(0, 180))}</li>`).join('')}
      </ul>
    `);
    createPage('threads', 'Community Discussions & Threads | Seenly Social', 'Read community posts, student discussions, and updates on Seenly Social.', `${SITE}/threads/`, threadsHtml, null);


    // 2b. App download landing (/app + /download) — social-first
    const appHtml = generateAppShell(`
      <h1>Seenly Social App — Clips, Posts, Creators, Music &amp; Messages</h1>
      <p>Seenly Social ka Android app download karo: short Clips dekho aur banao, Posts share karo, Creators ko follow karo, Music ke saath clips banao aur private Messages bhejo. Students ke liye app ke andar study-papers (PYQ) section bhi hai.</p>
      <p><a href="/download/seenly.apk?src=landing"><strong>Download Seenly Social APK</strong></a></p>
      <h2>Install steps</h2>
      <ol>
        <li>Upar wale link se APK download karo.</li>
        <li>Download complete hone par file open karo; browser puche to is site se install allow karo.</li>
        <li>Install ke baad Seenly Social open karke login karo — wahi account jo website par hai.</li>
      </ol>
      <p>App aur website ek hi Seenly account aur ek hi content use karte hain: jo post/clip app me hai wahi site par dikhta hai.</p>
    `);
    const appSchema = {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "SoftwareApplication", "name": "Seenly Social", "operatingSystem": "Android", "applicationCategory": "SocialNetworkingApplication",
          "url": `${SITE}/app/`, "downloadUrl": `${SITE}/download/seenly.apk`,
          "description": "Privacy-first social app for Clips, Posts, Creators, Music and private Messages, with a study-papers section inside for students.",
          "offers": { "@type": "Offer", "price": "0", "priceCurrency": "INR" } },
        { "@type": "BreadcrumbList", "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Seenly Social", "item": `${SITE}/` },
          { "@type": "ListItem", "position": 2, "name": "Get the App", "item": `${SITE}/app/` } ] }
      ]
    };
    createPage('app', 'Seenly Social App Download — Clips, Posts, Creators & Messages', 'Download the Seenly Social Android app: Clips, Posts, Creators, Music and private Messages in one privacy-first social app.', `${SITE}/app/`, appHtml, appSchema);
    createPage('download', 'Seenly Social App Download — Clips, Posts, Creators & Messages', 'Download the Seenly Social Android app: Clips, Posts, Creators, Music and private Messages in one privacy-first social app.', `${SITE}/app/`, appHtml, appSchema);

    // 2c. FAQ (answer-first, real facts only)
    const faqItems = [
      ['Seenly Social kya hai?', 'Seenly Social ek privacy-first social platform hai: short-form Clips, community Posts, Creators, Music aur end-to-end encrypted Messages. Students ke liye iske andar ek study-papers (PYQ) section bhi hai, lekin Seenly ka main purpose social hai.'],
      ['Seenly app kaise download karun?', 'seenly.social/app par jao aur Download Seenly Social APK par tap karo. APK download hone ke baad file open karke install karo; browser puche to is site se install allow karo.'],
      ['Kya app aur website ka account ek hi hai?', 'Haan. Ek hi Seenly account app aur website dono par chalta hai, aur posts/clips dono jagah ek hi dikhte hain.'],
      ['Kya Seenly par private messages safe hain?', 'Private 1:1 messages end-to-end encrypted hain (WebCrypto ECDH + AES-GCM). Details ke liye /e2ee page dekho.'],
      ['Study papers (PYQ) kahan milenge?', 'Seenly ke andar study-papers section me Delhi University ke previous year question papers subject, UPC code, year aur semester ke hisaab se milte hain: seenly.social/pyq. Ye ek extra facility hai; Seenly koi official university website nahi hai.'],
      ['Kya Seenly free hai?', 'Haan, Seenly Social website aur Android app free hain.'],
    ];
    const faqHtml = generateAppShell(`
      <h1>Seenly Social — Frequently Asked Questions</h1>
      ${faqItems.map(([q, a]) => `<h2>${escHtml(q)}</h2><p>${escHtml(a)}</p>`).join('')}
    `);
    createPage('faq', 'Seenly Social FAQ — App, Clips, Posts, Messages & Privacy', 'Seenly Social FAQ: app download, one account for app and website, private messages, privacy and the study-papers section inside.', `${SITE}/faq/`, faqHtml, {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "FAQPage", "mainEntity": faqItems.map(([q, a]) => ({ "@type": "Question", "name": q, "acceptedAnswer": { "@type": "Answer", "text": a } })) },
        { "@type": "BreadcrumbList", "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Seenly Social", "item": `${SITE}/` },
          { "@type": "ListItem", "position": 2, "name": "FAQ", "item": `${SITE}/faq/` } ] }
      ]
    });

    // 2c-i18n. Localized social-first landing pages (one per market;
    // English stays at the root). Reciprocal hreflang comes from
    // index.html; canonical is self; no geo/local-presence claims.
    for (const loc of LOCALES) {
      if (loc.code === 'en') continue;
      const L = loc.labels;
      const localeHtml = generateAppShell(`
        <h1>${escHtml(loc.h1)}</h1>
        <p>${escHtml(loc.intro)}</p>
        <p><a href="/app/"><strong>${escHtml(loc.cta)}</strong></a></p>
        <nav style="display:flex;gap:14px;flex-wrap:wrap;font-size:14px;">
          <a href="/">${escHtml(L.home)}</a>
          <a href="/clips/">${escHtml(L.clips)}</a>
          <a href="/app/">${escHtml(L.app)}</a>
          <a href="/faq/">${escHtml(L.faq)}</a>
          <a href="/privacy/">${escHtml(L.privacy)}</a>
          <a href="/terms/">${escHtml(L.terms)}</a>
          <a href="/security/">${escHtml(L.security)}</a>
        </nav>
        <h2>${escHtml(loc.faqTitle)}</h2>
        ${loc.faqs.map(([q, a]) => `<h3>${escHtml(q)}</h3><p>${escHtml(a)}</p>`).join('')}
      `);
      createPage(loc.code, loc.title, loc.description, `${SITE}${loc.path}`, localeHtml, {
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebPage", "name": loc.title, "url": `${SITE}${loc.path}`,
            "description": loc.description, "inLanguage": loc.code,
            "isPartOf": { "@id": `${SITE}/#website` } },
          { "@type": "FAQPage", "inLanguage": loc.code,
            "mainEntity": loc.faqs.map(([q, a]) => ({ "@type": "Question", "name": q, "acceptedAnswer": { "@type": "Answer", "text": a } })) },
          { "@type": "BreadcrumbList", "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Seenly Social", "item": `${SITE}/` },
            { "@type": "ListItem", "position": 2, "name": loc.name, "item": `${SITE}${loc.path}` } ] }
        ]
      }, { lang: loc.code, dir: loc.dir, ogLocale: loc.ogLocale, keepHreflang: true });
    }
    console.log(`Prerendered ${LOCALES.length - 1} localized landing pages.`);

    // 2d. Subject hub pages for the study-papers section (secondary)
    const bySubject = new Map();
    for (const p of pyqs) {
      const name = String(p.subject || p.file_name || '').split('//SEO//')[0].trim();
      if (!name) continue;
      const slug = slugify(name);
      if (!bySubject.has(slug)) bySubject.set(slug, { name, papers: [] });
      bySubject.get(slug).papers.push(p);
    }
    for (const [slug, group] of bySubject) {
      const hubHtml = generateAppShell(`
        <h1>${escHtml(group.name)} — Study Papers (PYQ)</h1>
        <p>${group.papers.length} previous year question paper(s) for ${escHtml(group.name)} in the study-papers section of Seenly Social.</p>
        <ul>${group.papers.map(p => `<li><a href="/pyq?paperId=${encodeURIComponent(p.id)}">${escHtml(String(p.subject || p.file_name || 'Question Paper').split('//SEO//')[0])}</a> <span>— ${escHtml(p.dept || '')} ${escHtml(p.course || '')} ${escHtml(p.keywords || '')}</span></li>`).join('')}</ul>
        <p><a href="/pyq">All study papers</a> · <a href="/">Seenly Social home</a></p>
      `);
      createPage(`pyq/subject/${slug}`, `${group.name} PYQ — Previous Year Question Papers | Seenly`, `${group.papers.length} ${group.name} previous year question papers with free PDF view and download in Seenly's study-papers section.`, `${SITE}/pyq/subject/${slug}/`, hubHtml, {
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "CollectionPage", "name": `${group.name} — Study Papers`, "url": `${SITE}/pyq/subject/${slug}/`, "numberOfItems": group.papers.length },
          { "@type": "BreadcrumbList", "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Seenly Social", "item": `${SITE}/` },
            { "@type": "ListItem", "position": 2, "name": "Study Papers (PYQ)", "item": `${SITE}/pyq/` },
            { "@type": "ListItem", "position": 3, "name": group.name, "item": `${SITE}/pyq/subject/${slug}/` } ] }
        ]
      });
    }
    console.log(`Prerendered /app, /download, /faq and ${bySubject.size} subject hub pages.`);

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
        aggregatedDocs += rawHTML.replace(/<h1>/g, '<h2>').replace(/<\/h1>/g, '</h2>');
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
      <h1>Seenly Social — Clips, Posts, Creators &amp; Private Messages</h1>
      <p>Seenly Social is a privacy-first social platform: short-form Clips, community Posts, Creators, Music and end-to-end encrypted Messages. <a href="/app">Get the Android app</a> or read the <a href="/faq">FAQ</a>.</p>
      <h2>Latest Posts</h2>
      <ul>${posts.slice(0, 20).map(p => `<li><strong>${escHtml(p.author_name || 'Creator')}</strong>: ${escHtml((p.content || p.title || '').slice(0, 140))}</li>`).join('')}</ul>
      <h2>Trending Clips</h2>
      <ul>${reels.slice(0, 20).map(r => `<li><a href="/clips/${encodeURIComponent(r.id)}">${escHtml(r.title || r.caption || 'Seenly Clip')}</a> — @${escHtml(r.creator_handle || r.creator_name || 'creator')}</li>`).join('')}</ul>
      <h2>Top Creators</h2>
      <ul>${users.slice(0, 30).map(u => `<li><a href="/@${encodeURIComponent(u.username)}">@${escHtml(u.username)}</a></li>`).join('')}</ul>
      <h2>Also inside Seenly: Study Papers (PYQ)</h2>
      <p>Students can open the study-papers section inside Seenly (${pyqs.length} papers listed). <a href="/pyq">Browse study papers</a>.</p>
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
