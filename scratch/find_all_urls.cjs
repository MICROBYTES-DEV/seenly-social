const fs = require('fs');
const path = require('path');
function walk(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;
  fs.readdirSync(dir).forEach(f => {
    let p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res.push(...walk(p));
    else if (p.endsWith('.jsx') || p.endsWith('.js') || p.endsWith('.json')) res.push(p);
  });
  return res;
}
const urls = new Set();
walk('./src').concat(walk('./data')).forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const matches = content.match(/https?:\/\/[^\s"'`<>]+/g);
  if (matches) {
    matches.forEach(m => {
      if (m.includes('unsplash') || m.includes('avatar') || m.includes('png') || m.includes('jpg') || m.includes('jpeg') || m.includes('googleusercontent') || m.includes('r2.dev') || m.includes('ui-avatars')) {
        console.log(f + ' -> ' + m);
      }
    });
  }
});
