const fs = require('fs');
let code = fs.readFileSync('src/components/PixelPerfectSocialApp.jsx', 'utf8');

// 1. Add import
if (!code.includes('NetworkStatusBanner')) {
  code = code.replace("import GlobalLoaderOverlay from './GlobalLoaderOverlay';", "import GlobalLoaderOverlay from './GlobalLoaderOverlay';\nimport NetworkStatusBanner from './NetworkStatusBanner';");
}

// 2. Add component inside the return
const target = `<GlobalLoaderOverlay isVisible={isInitialLoading} />`;
if (!code.includes('<NetworkStatusBanner />')) {
  code = code.replace(target, target + "\n      <NetworkStatusBanner />");
}

fs.writeFileSync('src/components/PixelPerfectSocialApp.jsx', code);
console.log('NetworkStatusBanner injected.');
