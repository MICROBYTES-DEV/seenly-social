const fs = require('fs');
const text = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');
const lines = text.split('\n');
lines.forEach((l, i) => {
  if (l.includes('})()') || l.includes(')()')) {
    console.log(lines.slice(i-2, i+5).join('\n'));
  }
});
