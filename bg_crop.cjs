const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

const tempClapperboard = /<Clapperboard size=\{24\} strokeWidth=\{activeTab === 'stories' \? 3 : 2\.2\} \/>/g;

// Create a very clean background-image crop!
const bgCropLogo = `<div 
    className={\`w-[24px] h-[24px] shrink-0 transition-all \${activeTab === 'stories' ? 'drop-shadow-md scale-110' : 'grayscale opacity-70'}\`}
    style={{ 
      backgroundImage: \`url(\${seenlyLogo})\`, 
      backgroundSize: 'auto 180%',
      backgroundPosition: '0% 50%',
      backgroundRepeat: 'no-repeat',
      mixBlendMode: 'multiply'
    }}
  />`;

if (jsxContent.match(tempClapperboard)) {
    jsxContent = jsxContent.replace(tempClapperboard, bgCropLogo);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Successfully injected background-crop logo!");
} else {
    console.log("Could not find Clapperboard to replace.");
}
