const fs = require('fs');
const lines = fs.readFileSync('src/components/ProfileDashboard.jsx', 'utf8').split('\n');
lines.forEach((l, i) => {
  if (l.includes('setShowSettingsModal')) {
    console.log(`${i+1}: ${l.trim()}`);
  }
});
