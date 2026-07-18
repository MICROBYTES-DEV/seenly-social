const fs = require('fs');
const lines = fs.readFileSync('src/components/ReelsViewer.jsx', 'utf8').split('\n');
lines.forEach((l, i) => {
  if (l.includes('isNearActive')) console.log(i + 1, l.trim());
});
