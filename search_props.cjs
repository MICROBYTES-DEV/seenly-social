const fs = require('fs');
const lines = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8').split('\n');
lines.forEach((l, i) => {
  if (l.includes('<ReelsViewer')) console.log(i + 1, l);
});
