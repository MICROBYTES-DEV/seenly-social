const fs = require('fs');
const content = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('getRefinedAvatar')) console.log((i+1) + ': ' + l.trim());
});
