const fs = require('fs');
const content = fs.readFileSync('src/assets/seenly-logo.svg', 'utf8');
console.log('SVG Length:', content.length);
const paths = content.match(/<path[^>]*>/g);
if (paths) {
  console.log('Total paths:', paths.length);
  console.log('First 3 paths:', paths.slice(0, 3).join('\n'));
} else {
  console.log('No paths found.');
}
console.log('Start of file:', content.substring(0, 250));
