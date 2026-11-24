const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

code = code.replace(/duration = 400/g, 'duration = 800');
code = code.replace(/setActiveTabRaw\(tab\), 250\)/g, 'setActiveTabRaw(tab), 600)');

fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
console.log('Increased simulated latency durations');
