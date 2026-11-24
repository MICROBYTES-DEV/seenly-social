const API_URL = 'https://alok-backend-qyll.onrender.com';

async function testFetch() {
  try {
    const res = await fetch(`${API_URL}/api/reels?limit=10`);
    const data = await res.json();
    console.log('REELS DATA:', Array.isArray(data.data) ? data.data.length : data);
    if (data.data && data.data.length) {
      data.data.slice(0, 10).forEach((r, i) => {
        console.log(`Reel [${i}] id="${r._id||r.id}", title="${r.title}", creator="${r.creator_name}", avatar="${r.creator_avatar}"`);
      });
    }
  } catch(e) { console.error('Reels fetch err:', e.message); }

  try {
    const res = await fetch(`${API_URL}/api/news?limit=10`);
    const data = await res.json();
    console.log('NEWS/POSTS DATA:', Array.isArray(data.data) ? data.data.length : data);
    if (data.data && data.data.length) {
      data.data.slice(0, 10).forEach((p, i) => {
        console.log(`Post [${i}] id="${p._id||p.id}", title="${p.title}", author="${p.author_name}", avatar="${p.author_avatar}"`);
      });
    }
  } catch(e) { console.error('News fetch err:', e.message); }
  process.exit(0);
}
testFetch();
