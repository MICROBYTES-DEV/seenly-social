const fs = require('fs');
const path = require('path');

function search(dir) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).forEach(file => {
    if (file === 'node_modules' || file === '.git' || file === 'dist') return;
    const p = path.join(dir, file);
    if (fs.statSync(p).isDirectory()) {
      search(p);
    } else {
      try {
        const content = fs.readFileSync(p, 'utf8');
        if (content.includes('unsplash') || content.includes('1500648767791') || content.includes('ui-avatars')) {
          const lines = content.split('\n');
          lines.forEach((l, i) => {
            if (l.includes('unsplash') || l.includes('1500648767791') || l.includes('ui-avatars')) {
              console.log(`${p}:${i+1}: ${l.trim()}`);
            }
          });
        }
      } catch(e) {}
    }
  });
}
search('server');
search('functions');
search('app');
search('data');
