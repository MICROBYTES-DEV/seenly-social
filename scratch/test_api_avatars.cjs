require('dotenv').config();
const API_URL = process.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
const GO_API_URL = process.env.VITE_GO_API_URL || 'https://seenly-go-engine.onrender.com';
console.log('API_URL:', API_URL);
console.log('GO_API_URL:', GO_API_URL);

async function testFetch() {
  try {
    const res = await fetch(`${API_URL}/api/reels?limit=5`);
    const data = await res.json();
    console.log('REELS DATA:', Array.isArray(data.data) ? data.data.length : data);
    if (data.data && data.data.length) {
      data.data.slice(0, 5).forEach((r, i) => {
        console.log(`Reel [${i}] title="${r.title}", creator="${r.creator_name}", avatar="${r.creator_avatar}"`);
      });
    }
  } catch(e) { console.error('Reels fetch err:', e.message); }

  try {
    const res = await fetch(`${API_URL}/api/news?limit=5`);
    const data = await res.json();
    console.log('NEWS/POSTS DATA:', Array.isArray(data.data) ? data.data.length : data);
    if (data.data && data.data.length) {
      data.data.slice(0, 5).forEach((p, i) => {
        console.log(`Post [${i}] title="${p.title}", author="${p.author_name}", avatar="${p.author_avatar}"`);
      });
    }
  } catch(e) { console.error('News fetch err:', e.message); }
  process.exit(0);
}
testFetch();
