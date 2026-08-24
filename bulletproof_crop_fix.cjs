const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

const bulletproofCrop = `<div 
    className={\`w-[24px] h-[24px] shrink-0 rounded-full flex items-center justify-center transition-all \${activeTab === 'stories' ? 'drop-shadow-md scale-110 ring-2 ring-purple-500/20' : 'opacity-80'}\`}
    style={{ 
      backgroundImage: \`url(\${seenlyLogo})\`, 
      backgroundSize: 'auto 160%',
      backgroundPosition: '2% 50%',
      backgroundRepeat: 'no-repeat'
    }}
  />`;

// Replace `<SeenlyClipsIcon ... />` with `bulletproofCrop`
jsxContent = jsxContent.replace(/<SeenlyClipsIcon[^>]+>/g, bulletproofCrop);

fs.writeFileSync(jsxFile, jsxContent);
console.log("Bulletproof crop injected!");
