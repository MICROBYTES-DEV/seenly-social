const fs = require('fs');
const path = require('path');
function walk(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;
  fs.readdirSync(dir).forEach(f => {
    if (f === 'node_modules' || f === '.git' || f === 'dist' || f === 'build' || f === 'scratch') return;
    let p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res.push(...walk(p));
    else res.push(p);
  });
  return res;
}
walk('.').forEach(f => {
  try {
    const content = fs.readFileSync(f, 'utf8');
    if (content.toLowerCase().includes('vipno')) {
      const lines = content.split('\n');
      lines.forEach((l, i) => {
        if (l.toLowerCase().includes('vipno')) console.log(f + ':' + (i+1) + ': ' + l.trim());
      });
    }
  } catch(e){}
});
