const fs = require('fs');
const lines = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8').split('\n');
const idx = lines.findIndex(l => l.includes('return (') && lines[lines.indexOf(l)+1] && lines[lines.indexOf(l)+1].includes('<div className="w-full max-w-[420px]'));
if (idx !== -1) {
  for(let i=Math.max(0, idx-5); i < Math.min(lines.length, idx+15); i++){
    console.log(`${i+1}: ${lines[i]}`);
  }
}
