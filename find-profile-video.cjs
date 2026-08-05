const fs = require('fs');
const lines = fs.readFileSync('src/components/ProfileDashboard.jsx', 'utf8').split('\n');
const idx = lines.findIndex(l => l.includes('<AdvancedVideoPlayer'));
if (idx !== -1) {
  for(let i=Math.max(0, idx-5); i < Math.min(lines.length, idx+15); i++){
    console.log((i+1) + ': ' + lines[i]);
  }
}
