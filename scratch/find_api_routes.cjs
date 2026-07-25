const fs = require('fs');
const content = fs.readFileSync('server/src/index.js', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('.get(') || l.includes('.post(') || l.includes('.put(') || l.includes('.patch(')) {
    if (l.includes('/api/')) {
      console.log(`${i+1}: ${l.trim()}`);
    }
  }
});
