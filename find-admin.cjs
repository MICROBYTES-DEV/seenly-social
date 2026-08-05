const fs = require('fs');
const code = fs.readFileSync('src/components/ReelsViewer.jsx', 'utf8');
const lines = code.split('\n');
lines.forEach((l, i) => {
  if (l.toLowerCase().includes('admin') || l.toLowerCase().includes('role')) {
    console.log(`${i+1}: ${l.trim()}`);
  }
});
