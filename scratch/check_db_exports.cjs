const fs = require('fs');
const content = fs.readFileSync('server/src/db.js', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('export') || l.includes('const ') && (l.includes('= {') || l.includes('Model'))) {
    console.log(`${i+1}: ${l.trim()}`);
  }
});
