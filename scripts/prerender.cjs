const fs = require('fs');
const path = require('path');
const { Client, Databases } = require('node-appwrite');

const APPWRITE_ENDPOINT = process.env.VITE_APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID || '69d60fbe002bae1e32d5';
const APPWRITE_DB_ID = process.env.APPWRITE_DB_ID || '69d60fe8000c9bd92750';

async function generatePrerenderedPages() {
  console.log('Generating statically prerendered HTML pages for SEO...');
  try {
    const client = new Client();
    client
      .setEndpoint(APPWRITE_ENDPOINT)
      .setProject(APPWRITE_PROJECT_ID);
      
    if (process.env.APPWRITE_API_KEY) {
      client.setKey(process.env.APPWRITE_API_KEY);
    }

    const databases = new Databases(client);
    
    // Read the compiled index.html
    const distPath = path.join(__dirname, '../dist');
    const indexHtmlPath = path.join(distPath, 'index.html');
    
    if (!fs.existsSync(indexHtmlPath)) {
      console.error('dist/index.html not found! Run this after vite build.');
      return;
    }

    let baseHtml = fs.readFileSync(indexHtmlPath, 'utf8');

    // Strip out the generic JavaScript Required message (legacy) or default SEO fallback
    baseHtml = baseHtml.replace(/<noscript>.*?<\/noscript>/s, '');
    baseHtml = baseHtml.replace(/<div class="seo-content" id="seo-fallback">.*?<\/div>/s, '');
    baseHtml = baseHtml.replace(/<div id="root">\s*<div style="opacity:0; position:absolute; z-index:-1; pointer-events:none;">.*?<\/div>\s*<\/div>/s, '<div id="root"></div>');

    // Helper to generate the static page
    const createPage = (routePath, title, description, contentHtml, jsonLd) => {
      const folderPath = path.join(distPath, routePath);
      if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath, { recursive: true });
      }

      let newHtml = baseHtml;
      
      // Inject meta tags
      newHtml = newHtml.replace(
        /<title>.*?<\/title>/,
        `<title>${title}</title>`
      );
      newHtml = newHtml.replace(
        /<meta name="description" content=".*?">/,
        `<meta name="description" content="${description}">`
      );

      // Inject JSON-LD
      if (jsonLd) {
        newHtml = newHtml.replace(
          '</head>',
          `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script></head>`
        );
      }

      // Inject crawler-readable body content outside root for dual rendering
      const crawlerFriendlyDiv = `<div id="root"></div>\n    <div class="seo-content" id="seo-fallback">\n      ${contentHtml}\n    </div>`;
      newHtml = newHtml.replace('<div id="root"></div>', crawlerFriendlyDiv);

      fs.writeFileSync(path.join(folderPath, 'index.html'), newHtml);
    };

    let users = [];
    let reels = [];

    try {
      const usersRes = await databases.listDocuments(APPWRITE_DB_ID, 'admin', []);
      users = usersRes.documents;
    } catch(e) { console.warn('Could not fetch users for prerendering.', e.message); }

    try {
      const reelsRes = await databases.listDocuments(APPWRITE_DB_ID, 'reels', []);
      reels = reelsRes.documents.filter(r => r.visibility !== 'private');
    } catch(e) { console.warn('Could not fetch reels for prerendering.', e.message); }

    // Detailed App Shell for Native-Looking HTML
    const generateAppShell = (content, activeTab = 'home') => `
      <div class="flex flex-col md:flex-row min-h-screen bg-[#080210] text-white font-sans">
        <!-- Sidebar -->
        <aside class="hidden md:flex flex-col w-64 border-r border-gray-800 p-4">
          <div class="flex items-center gap-3 mb-8">
            <img src="/seenly-logo-hd.png" alt="Seenly" class="h-8" />
            <h1 class="text-xl font-bold">Seenly</h1>
          </div>
          <nav class="flex flex-col gap-4">
            <a href="/" class="text-lg font-medium hover:text-gray-300">Home</a>
            <a href="/explore" class="text-lg font-medium hover:text-gray-300">Trending</a>
            <a href="/privacy" class="text-sm text-gray-400 hover:text-white mt-auto">Privacy Policy</a>
            <a href="/e2ee" class="text-sm text-gray-400 hover:text-white">End-to-End Encryption</a>
          </nav>
        </aside>
        
        <!-- Main Content -->
        <main class="flex-1 flex flex-col min-w-0 pb-20 md:pb-0 relative">
          <!-- Mobile Header -->
          <header class="md:hidden flex items-center p-4 border-b border-gray-800">
            <img src="/seenly-logo-hd.png" alt="Seenly" class="h-6" />
          </header>
          
          <div class="p-4 md:p-8 max-w-3xl mx-auto w-full">
            ${content}
          </div>
        </main>
      </div>
    `;

    // 1. Generate Home Page fallback with links
    const homeLinks = generateAppShell(`
      <h2 class="text-3xl font-bold mb-4">Welcome to Seenly Social</h2>
      <p class="text-gray-300 mb-8">Explore privacy-first short form clips, trending videos, and secure messaging.</p>
      
      <h3 class="text-xl font-semibold mb-4 text-purple-400">Top Creators</h3>
      <div class="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        ${users.filter(u=>u.username).map(u => `
          <a href="/@${u.username}" class="block p-4 border border-gray-800 rounded-xl hover:bg-gray-900">
            <div class="font-bold">${u.name || u.username}</div>
            <div class="text-sm text-gray-400">@${u.username}</div>
          </a>`).join('')}
      </div>

      <h3 class="text-xl font-semibold mb-4 text-pink-400">Trending Clips</h3>
      <div class="flex flex-col gap-4">
        ${reels.map(r => `
          <a href="/clips/${r.$id}" class="block p-4 border border-gray-800 rounded-xl hover:bg-gray-900">
            <div class="font-medium">${r.caption || 'Watch Clip'}</div>
            <div class="text-xs text-gray-500 mt-2">Posted on Seenly</div>
          </a>`).join('')}
      </div>
    `);
    
    // 2. Generate Documentation / Legal Pages (Fully Rendered HTML for Crawlers)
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
        // Simple Markdown to Detailed Tailwind HTML for crawlers
        const htmlContent = md
          .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold mt-6 mb-3 text-white">$1</h3>')
          .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold mt-8 mb-4 text-purple-400 border-b border-gray-800 pb-2">$1</h2>')
          .replace(/^# (.*$)/gim, '<h1 class="text-4xl font-black mb-6 text-white">$1</h1>')
          .replace(/^\> (.*$)/gim, '<blockquote class="border-l-4 border-purple-500 pl-4 py-1 my-4 bg-gray-900/50 italic text-gray-300">$1</blockquote>')
          .replace(/\*\*(.*)\*\*/gim, '<strong class="font-bold text-white">$1</strong>')
          .replace(/\*(.*)\*/gim, '<em class="italic text-gray-300">$1</em>')
          .replace(/!\[(.*?)\]\((.*?)\)/gim, "<img alt='$1' src='$2' class='rounded-xl border border-gray-800 my-4 max-w-full' />")
          .replace(/\[(.*?)\]\((.*?)\)/gim, "<a href='$2' class='text-purple-400 hover:text-purple-300 underline'>$1</a>")
          .replace(/\n$/gim, '<br />');

        const rawHTML = `
          <article class="prose prose-invert max-w-none text-gray-300 mb-12" id="${doc.route}">
            ${htmlContent.split('\n\n').map(p => {
              if (p.startsWith('<h') || p.startsWith('<blockquote') || p.startsWith('<img')) return p;
              return `<p class="mb-4 leading-relaxed">${p}</p>`;
            }).join('')}
          </article>
        `;
        content = generateAppShell(rawHTML);
        aggregatedDocs += rawHTML;
      } else {
        content = generateAppShell(`<article><h1 class="text-3xl font-bold mb-4">${doc.title}</h1><p class="text-gray-400">Documentation is being updated.</p></article>`);
      }

      createPage(doc.route, doc.title, `Read the official Seenly ${doc.title}`, content, {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": doc.title,
        "description": `Official ${doc.title} for Seenly Social.`
      });
    }

    // FINALLY: Inject the home HTML and ALL aggregated docs directly into dist/index.html
    // This perfectly bypasses Vercel SPA routing because the root '/' path will contain EVERYTHING.
    let mainIndexHtml = baseHtml;
    mainIndexHtml = mainIndexHtml.replace('<div id="root"></div>', `<div id="root"></div>\n    <div class="seo-content" id="seo-fallback">\n      ${homeLinks}\n      <div class="mt-20 border-t border-gray-800 pt-10">\n        <h2 class="text-3xl font-bold mb-8 text-white">Platform Documentation & Architecture</h2>\n        ${aggregatedDocs}\n      </div>\n    </div>`);
    fs.writeFileSync(indexHtmlPath, mainIndexHtml);
    console.log('Updated dist/index.html with detailed native HTML shell and embedded documentation.');

    console.log(`Successfully prerendered ${users.length} profiles, ${reels.length} clips, and ${docs.length} documentation pages!`);
  } catch (error) {
    console.error('Failed to run prerenderer:', error);
  }
}

generatePrerenderedPages().finally(() => {
  process.exit(0);
});

