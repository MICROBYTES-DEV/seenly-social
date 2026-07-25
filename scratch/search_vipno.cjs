const fs = require('fs');
const path = require('path');
function walk(dir) {
  let res = [];
  fs.readdirSync(dir).forEach(f => {
    let p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res.push(...walk(p));
    else if (p.endsWith('.jsx') || p.endsWith('.js') || p.endsWith('.json')) res.push(p);
  });
  return res;
}
walk('./src').forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  if (content.toLowerCase().includes('vipno') || content.toLowerCase().includes('demo') || content.toLowerCase().includes('dicebear') || content.toLowerCase().includes('default_avatar')) {
     const lines = content.split('\n');
     lines.forEach((l, i) => {
        if (l.toLowerCase().includes('vipno') || l.toLowerCase().includes('dicebear') || l.toLowerCase().includes('ui-avatars') || l.toLowerCase().includes('default_avatar') || l.toLowerCase().includes('demo')) {
           console.log(f + ':' + (i+1) + ': ' + l.trim());
        }
     });
  }
});
