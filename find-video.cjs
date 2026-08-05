const fs = require('fs');
const lines = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8').split('\n');
const start = lines.findIndex(l => l.includes('AdvancedVideoPlayer'));
if (start !== -1) {
  for(let i=Math.max(0, start-10); i < Math.min(lines.length, start+15); i++){
    console.log((i+1) + ': ' + lines[i]);
  }
}
