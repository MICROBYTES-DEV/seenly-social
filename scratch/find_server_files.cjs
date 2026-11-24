const fs = require('fs');
const path = require('path');

function findFiles(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  fs.readdirSync(dir).forEach(file => {
    if (file === 'node_modules' || file === '.git' || file === '.gemini' || file === 'dist') return;
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      results = results.concat(findFiles(fullPath));
    } else if (file.includes('.env') || file === 'package.json' || file.includes('index.js') || file.includes('server')) {
      results.push(fullPath);
    }
  });
  return results;
}

console.log(findFiles('.').slice(0, 30));
