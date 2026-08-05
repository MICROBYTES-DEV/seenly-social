const fs = require('fs');
const path = require('path');
const p = path.resolve('src/components/PixelPerfectSocialApp.jsx');
const lines = fs.readFileSync(p, 'utf8').split('\n');
lines.forEach((l, i) => {
  if (l.toLowerCase().includes('comments')) {
    console.log(`${i+1}: ${l.trim()}`);
  }
});
