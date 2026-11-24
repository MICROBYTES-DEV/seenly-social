const fs = require('fs');
const path = require('path');
function walk(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;
  fs.readdirSync(dir).forEach(f => {
    let p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res.push(...walk(p));
    else if (p.endsWith('.jsx') || p.endsWith('.js')) res.push(p);
  });
  return res;
}
walk('./src').forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  if (content.includes('reels') || content.includes('posts') || content.includes('/api/reels') || content.includes('/api/posts') || content.includes('reelsData') || content.includes('postsData')) {
    const lines = content.split('\n');
    lines.forEach((l, i) => {
      if (l.includes('fetch') || l.includes('axios') || l.includes('from(') || l.includes('fallback') || l.includes('Data') || l.includes('avatar')) {
        if (l.includes('reel') || l.includes('post') || l.includes('Reel') || l.includes('Post') || l.includes('avatar')) {
          console.log(f + ':' + (i+1) + ': ' + l.trim());
        }
      }
    });
  }
});
