const fs = require('fs');
const code = fs.readFileSync('src/components/ProfileDashboard.jsx', 'utf8');
const lines = code.split('\n');
lines.forEach((l, i) => { if (l.includes('<video')) console.log(`${i+1}: ${l.trim()}`) });
