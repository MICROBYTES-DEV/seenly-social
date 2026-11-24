const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// We are going to replace the custom SVG (SeenlyClipsIcon) usage with a bulletproof background-image crop.
// First, find the `<SeenlyClipsIcon ... />` usage.

const svgUsageRegex = /<SeenlyClipsIcon size=\{24\} strokeWidth=\{activeTab === 'stories' \? 3 : 2\.2\} \/>/g;

const bulletproofCrop = `<div 
    className={\`w-[24px] h-[24px] shrink-0 rounded-full flex items-center justify-center transition-all \${activeTab === 'stories' ? 'drop-shadow-md scale-110 ring-2 ring-purple-500/20' : 'opacity-80'}\`}
    style={{ 
      backgroundImage: \`url(\${seenlyLogo})\`, 
      backgroundSize: 'auto 160%',
      backgroundPosition: '2% 50%',
      backgroundRepeat: 'no-repeat'
    }}
  />`;

if (jsxContent.match(svgUsageRegex)) {
    jsxContent = jsxContent.replace(svgUsageRegex, bulletproofCrop);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Replaced SVG with bulletproof background crop!");
} else {
    console.log("Could not find SeenlyClipsIcon usage to replace.");
}
