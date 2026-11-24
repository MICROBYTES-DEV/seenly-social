const fs = require('fs');
const path = require('path');
function walk(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;
  fs.readdirSync(dir).forEach(f => {
    if (f === 'node_modules' || f === '.git' || f === '.gemini' || f === 'scratch') return;
    let p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res.push(...walk(p));
    else res.push(p);
  });
  return res;
}
walk('.').forEach(f => {
  try {
    const content = fs.readFileSync(f, 'utf8');
    if (content.includes('1500648767791') || content.includes('unsplash.com/photo') || content.includes('ui-avatars.com')) {
      const lines = content.split('\n');
      lines.forEach((l, i) => {
        if (l.includes('1500648767791') || l.includes('unsplash.com/photo') || l.includes('ui-avatars.com')) {
          console.log(f + ':' + (i+1) + ': ' + l.trim());
        }
      });
    }
  } catch(e) {}
});
