const fs = require('fs');
const lines = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8').split('\n');
lines.forEach((l, i) => {
  if (l.includes('<AdvancedVideoPlayer')) {
    console.log(`--- Match at line ${i+1} ---`);
    for(let j=Math.max(0, i-5); j < Math.min(lines.length, i+15); j++){
      console.log(`${j+1}: ${lines[j]}`);
    }
  }
});
