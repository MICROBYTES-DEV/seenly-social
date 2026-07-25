const fs = require('fs');
const path = require('path');
function walk(dir) {
  let res = [];
  fs.readdirSync(dir).forEach(f => {
    let p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res.push(...walk(p));
    else if (p.endsWith('.jsx') || p.endsWith('.js')) res.push(p);
  });
  return res;
}
walk('./src').forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  if (content.includes('resolveMediaUrl') || content.includes('ui-avatars') || content.includes('dicebear')) {
     const lines = content.split('\n');
     lines.forEach((l, i) => {
        if (l.includes('resolveMediaUrl') || l.includes('ui-avatars') || l.includes('dicebear')) {
           console.log(f + ':' + (i+1) + ': ' + l.trim());
        }
     });
  }
});
