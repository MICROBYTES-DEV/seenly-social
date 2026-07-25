const fs = require('fs');
const reels = JSON.parse(fs.readFileSync('data/reels_fallback.json', 'utf8'));
console.log('REELS FALLBACK AVATARS:');
reels.forEach((r, idx) => {
  console.log(`Reel ${idx}: creator=${r.creator_name}, avatar=${r.creator_avatar || r.avatar_url}`);
});
const posts = JSON.parse(fs.readFileSync('data/posts_fallback.json', 'utf8'));
console.log('POSTS FALLBACK AVATARS:');
posts.forEach((p, idx) => {
  console.log(`Post ${idx}: author=${p.author_name}, avatar=${p.author_avatar || p.avatar_url}`);
});
