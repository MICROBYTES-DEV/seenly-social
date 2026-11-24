const fs = require('fs');
const lines = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8').split('\n');
const idx = lines.findIndex(l => l.includes('<div className="fixed inset-0'));
if (idx !== -1) {
  for(let i=Math.max(0, idx-5); i < Math.min(lines.length, idx+20); i++){
    console.log(`${i+1}: ${lines[i]}`);
  }
}
