const fs = require('fs');
let code = fs.readFileSync('src/components/AdvancedVideoPlayer.jsx', 'utf8');

// 1. Remove the 600px observer
const observerRegex = /\/\/ Observer for preloading when near viewport \(600px away\)[\s\S]*?}, \[\]\);/m;
code = code.replace(observerRegex, '');

// 2. Add setPreloadState('auto') when isIntersecting
code = code.replace('setIsVisible(true);', "setIsVisible(true);\n          setPreloadState('auto');");

// 3. Add setPreloadState('auto') to togglePlay
code = code.replace('if (!videoRef.current) return;', "if (!videoRef.current) return;\n    setPreloadState('auto');");

fs.writeFileSync('src/components/AdvancedVideoPlayer.jsx', code);
console.log('AdvancedVideoPlayer patched.');
