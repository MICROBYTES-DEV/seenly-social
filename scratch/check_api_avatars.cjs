async function check() {
  const baseUrl = 'https://alok-backend-qyll.onrender.com';
  try {
    console.log('--- REELS ---');
    const r1 = await fetch(`${baseUrl}/api/reels`);
    if (r1.ok) {
      const data = await r1.json();
      const reels = Array.isArray(data) ? data : (data.reels || data.data || []);
      reels.forEach((r, i) => {
        console.log(`Reel[${i}] creator="${r.creator_name||r.creator}" handle="${r.creator_handle}" avatar="${r.creator_avatar||r.avatar||r.avatar_url}"`);
      });
    }
    console.log('\n--- NEWS/POSTS ---');
    const r2 = await fetch(`${baseUrl}/api/news`);
    if (r2.ok) {
      const data = await r2.json();
      const news = Array.isArray(data) ? data : (data.news || data.posts || data.data || []);
      news.forEach((n, i) => {
        console.log(`Post[${i}] author="${n.author_name||n.author}" handle="${n.author_handle}" avatar="${n.author_avatar||n.avatar||n.avatar_url}" source="${n.source}"`);
      });
    }
    console.log('\n--- PROFILES ---');
    const r3 = await fetch(`${baseUrl}/api/profiles`);
    if (r3.ok) {
      const data = await r3.json();
      const profs = Array.isArray(data) ? data : (data.profiles || data.users || data.data || []);
      profs.forEach((p, i) => {
        console.log(`Prof[${i}] name="${p.name||p.username}" avatar="${p.avatar_url||p.avatar}"`);
      });
    }
  } catch (e) {
    console.error('Error fetching API:', e);
  }
}
check();
