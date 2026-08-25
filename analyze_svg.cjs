const fs = require('fs');
const content = fs.readFileSync('src/assets/seenly-logo.svg', 'utf8');

// Find all paths and extract their X coordinates to find the leftmost point (which is the eye)
const paths = content.match(/<path[^>]*d="([^"]+)"/g);
if (paths) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  
  // Just analyze the first 50 paths (the eye is on the left, probably drawn first)
  for (let i = 0; i < 50; i++) {
    const d = paths[i].match(/d="([^"]+)"/)[1];
    const coords = d.match(/[\d\.]+/g);
    if (coords) {
      for (let j = 0; j < coords.length; j+=2) {
        const x = parseFloat(coords[j]);
        const y = parseFloat(coords[j+1]); // approximate, just for bounding
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  console.log(`First 50 paths BBox: X[${minX} - ${maxX}] Y[${minY} - ${maxY}]`);
  
  // Let's get the absolute minX of ALL paths
  let globalMinX = Infinity;
  paths.forEach(p => {
    const d = p.match(/d="([^"]+)"/)[1];
    const match = d.match(/[\d\.]+/g);
    if (match) {
        match.forEach((val, index) => {
           if (index % 2 === 0) {
               const x = parseFloat(val);
               if (x < globalMinX) globalMinX = x;
           }
        });
    }
  });
  const out = `Global Min X of entire SVG: ${globalMinX}, First 50: X[${minX} - ${maxX}]`;
  fs.writeFileSync('svg_out.txt', out);
}
