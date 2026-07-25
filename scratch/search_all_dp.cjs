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
  const lines = content.split('\n');
  lines.forEach((l, i) => {
    if (l.includes('avatar') || l.includes('Avatar') || l.includes('creator_avatar') || l.includes('author_avatar') || l.includes('dp') || l.includes('DP') || l.includes('profile_pic') || l.includes('fallbackSrc')) {
      if (l.includes('http') || l.includes('api') || l.includes('url') || l.includes('src=') || l.includes('fallback')) {
        console.log(f + ':' + (i+1) + ': ' + l.trim());
      }
    }
  });
});
