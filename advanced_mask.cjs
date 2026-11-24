const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

const oldCropRegex = /<div\s+className=\{`w-\[24px\] h-\[24px\] shrink-0 flex items-center justify-start transition-all \$\{activeTab === 'stories' \? 'drop-shadow-md scale-110' : 'opacity-80 grayscale'\}`\}>\s*<div\s+className="w-\[20px\] h-\[24px\]"\s+style=\{\{\s+backgroundImage: `url\(\$\{seenlyLogo\}\)`,\s+backgroundSize: 'auto 100%',\s+backgroundPosition: 'left center',\s+backgroundRepeat: 'no-repeat'\s+\}\}\s+\/>\s*<\/div>/g;

const advancedMaskCrop = `<div className={\`w-[26px] h-[26px] shrink-0 flex items-center justify-start transition-all \${activeTab === 'stories' ? 'drop-shadow-md scale-110' : 'opacity-80 grayscale'}\`}>
    <div 
      className="w-full h-full"
      style={{ 
        backgroundImage: \`url(\${seenlyLogo})\`, 
        backgroundSize: 'auto 100%',
        backgroundPosition: 'left center',
        backgroundRepeat: 'no-repeat',
        // ADVANCED POLYGON MASK:
        // Keeps the top part full width (100%) so the eye overlapping the 'e' is not cut.
        // Cuts the bottom part inward to 72% width to completely hide the small 'e'.
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 42%, 72% 42%, 72% 100%, 0% 100%)'
      }}
    />
  </div>`;

if (jsxContent.match(oldCropRegex)) {
    jsxContent = jsxContent.replace(oldCropRegex, advancedMaskCrop);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Applied advanced clip-path mask!");
} else {
    // Fallback
    const fallbackRegex = /<div className=\{`w-\[24px\] h-\[24px\] shrink-0 flex items-center justify-start[^>]+>\s*<div\s+className="w-\[20px\] h-\[24px\]"[^>]+>\s*<\/div>\s*<\/div>/g;
    if (jsxContent.match(fallbackRegex)) {
        jsxContent = jsxContent.replace(fallbackRegex, advancedMaskCrop);
        fs.writeFileSync(jsxFile, jsxContent);
        console.log("Applied advanced clip-path mask via fallback!");
    } else {
        console.log("Failed to find the previous crop to apply advanced mask.");
    }
}
