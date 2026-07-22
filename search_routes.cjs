const fs = require('fs');
const text = fs.readFileSync('server/src/index.js', 'utf8');
const lines = text.split('\n');
lines.forEach((l, i) => {
  if (l.includes('express.static') || l.includes('app.listen') || l.includes('PORT')) {
    console.log(`${i+1}: ${l}`);
  }
});
