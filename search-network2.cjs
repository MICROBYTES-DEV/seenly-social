const fs = require('fs');
const lines = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8').split('\n');
const matches = [];
lines.forEach((l, i) => {
  if (l.includes('<NetworkStatusBanner />')) {
    matches.push(i);
  }
});
matches.forEach(idx => {
  for(let i=Math.max(0, idx-2); i < Math.min(lines.length, idx+3); i++){
    console.log(`${i+1}: ${lines[i]}`);
  }
});
