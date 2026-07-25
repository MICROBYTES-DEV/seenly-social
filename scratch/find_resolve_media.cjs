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
  if (content.includes('function resolveMediaUrl') || content.includes('const resolveMediaUrl')) {
    console.log('Found resolveMediaUrl in:', f);
    const lines = content.split('\n');
    lines.forEach((l, i) => {
      if (l.includes('resolveMediaUrl') || i < 30) {
        // console.log((i+1) + ': ' + l);
      }
    });
  }
});
