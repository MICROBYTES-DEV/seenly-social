const fs = require('fs');
const path = require('path');

function checkDir(dir) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(file => {
    if (file === 'node_modules' || file === '.git' || file === 'dist') return;
    const p = path.join(dir, file);
    if (fs.statSync(p).isDirectory()) {
      checkDir(p);
    } else {
      try {
        const txt = fs.readFileSync(p, 'utf8');
        if (txt.includes('photo-1500648767791')) {
          console.log(`FOUND photo-1500648767791 in ${p}`);
        }
      } catch(e) {}
    }
  });
}
checkDir('src');
checkDir('server');
checkDir('data');
