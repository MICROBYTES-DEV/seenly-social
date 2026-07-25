async function check() {
  const baseUrl = 'https://alok-backend-qyll.onrender.com';
  try {
    console.log('=== REELS ===');
    const r1 = await fetch(`${baseUrl}/api/reels`);
    if (r1.ok) {
      const data = await r1.json();
      const reels = Array.isArray(data) ? data : (data.reels || data.data || []);
      console.log(`Total reels: ${reels.length}`);
      const ids = reels.map(r => r.id || r._id);
      const uniqueIds = [...new Set(ids)];
      console.log(`Unique IDs: ${uniqueIds.length}`);
      if (ids.length !== uniqueIds.length) {
        console.log('⚠️ DUPLICATES FOUND IN REELS!');
        const counts = {};
        ids.forEach(id => { counts[id] = (counts[id]||0)+1; });
        Object.entries(counts).filter(([,c]) => c > 1).forEach(([id,c]) => console.log(`  Duplicate: ${id} appears ${c} times`));
      }
      // Show creator diversity
      const creators = [...new Set(reels.map(r => r.creator_name || r.creator))];
      console.log(`Unique creators: ${creators.length} => ${creators.join(', ')}`);
      reels.forEach((r, i) => {
        console.log(`  Reel[${i}] id="${r.id||r._id}" creator="${r.creator_name}" handle="${r.creator_handle}" avatar="${(r.creator_avatar||'').substring(0,60)}..."`);
      });
    }

    console.log('\n=== NEWS/POSTS ===');
    const r2 = await fetch(`${baseUrl}/api/news`);
    if (r2.ok) {
      const data = await r2.json();
      const news = Array.isArray(data) ? data : (data.news || data.posts || data.data || []);
      console.log(`Total posts: ${news.length}`);
      const ids = news.map(n => n.id || n._id);
      const uniqueIds = [...new Set(ids)];
      console.log(`Unique IDs: ${uniqueIds.length}`);
      if (ids.length !== uniqueIds.length) {
        console.log('⚠️ DUPLICATES FOUND IN NEWS!');
        const counts = {};
        ids.forEach(id => { counts[id] = (counts[id]||0)+1; });
        Object.entries(counts).filter(([,c]) => c > 1).forEach(([id,c]) => console.log(`  Duplicate: ${id} appears ${c} times`));
      }
      const authors = [...new Set(news.map(n => n.author_name || n.author))];
      console.log(`Unique authors: ${authors.length} => ${authors.join(', ')}`);
      news.forEach((n, i) => {
        console.log(`  Post[${i}] id="${n.id||n._id}" author="${n.author_name}" handle="${n.author_handle}" slug="${n.slug}"`);
      });
    }

    console.log('\n=== PROFILES ===');
    const r3 = await fetch(`${baseUrl}/api/profiles`);
    if (r3.ok) {
      const data = await r3.json();
      const profs = Array.isArray(data) ? data : (data.profiles || data.users || data.data || []);
      console.log(`Total profiles: ${profs.length}`);
      profs.forEach((p, i) => {
        console.log(`  Prof[${i}] id="${p.id||p._id}" name="${p.name}" username="${p.username}"`);
      });
    }
  } catch (e) {
    console.error('Error:', e);
  }
}
check();
