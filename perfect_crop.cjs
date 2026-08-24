const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// Find the previous bulletproof crop
const oldCropRegex = /<div\s+className=\{`w-\[24px\] h-\[24px\] shrink-0 rounded-full flex items-center justify-center transition-all[^\}]+\}`\}\s+style=\{\{\s+backgroundImage: `url\(\$\{seenlyLogo\}\)`,\s+backgroundSize: 'auto 160%',\s+backgroundPosition: '2% 50%',\s+backgroundRepeat: 'no-repeat'\s+\}\}\s+\/>/g;

const perfectlyMaskedCrop = `<div className={\`w-[24px] h-[24px] shrink-0 flex items-center justify-start transition-all \${activeTab === 'stories' ? 'drop-shadow-md scale-110' : 'opacity-80 grayscale'}\`}>
    <div 
      className="w-[20px] h-[24px]"
      style={{ 
        backgroundImage: \`url(\${seenlyLogo})\`, 
        backgroundSize: 'auto 100%',
        backgroundPosition: 'left center',
        backgroundRepeat: 'no-repeat'
      }}
    />
  </div>`;

if (jsxContent.match(oldCropRegex)) {
    jsxContent = jsxContent.replace(oldCropRegex, perfectlyMaskedCrop);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Applied perfect mask crop!");
} else {
    // Fallback if regex fails due to escaping
    console.log("Could not find the exact old crop. Trying fallback replace...");
    const fallbackRegex = /<div[^>]+backgroundImage: `url\(\$\{seenlyLogo\}\)`[^>]+>/g;
    if (jsxContent.match(fallbackRegex)) {
        jsxContent = jsxContent.replace(fallbackRegex, perfectlyMaskedCrop);
        fs.writeFileSync(jsxFile, jsxContent);
        console.log("Applied perfect mask crop via fallback!");
    } else {
        console.log("Failed to find logo crop.");
    }
}
