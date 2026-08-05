const fs = require('fs');
const lines = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8').split('\n');
const idx = lines.findIndex(l => l.includes('withAsyncTransition ='));
if (idx !== -1) {
  for(let i=Math.max(0, idx-2); i < Math.min(lines.length, idx+15); i++){
    console.log(`${i+1}: ${lines[i]}`);
  }
}
