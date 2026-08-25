const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// Make sure we import the SVG!
if (!jsxContent.includes("import seenlyLogoSvg from '../assets/seenly-logo.svg'")) {
    jsxContent = jsxContent.replace(
        "import seenlyLogo from '../assets/seenly-logo.png';",
        "import seenlyLogo from '../assets/seenly-logo.png';\nimport seenlyLogoSvg from '../assets/seenly-logo.svg';"
    );
}

// Find the old mask crop logic
const oldMaskRegex = /<div className=\{`w-\[26px\] h-\[26px\] shrink-0 flex items-center justify-start transition-all \$\{activeTab === 'stories' \? 'drop-shadow-md scale-110' : 'opacity-80 grayscale'\}`\}>\s*<div\s+className="w-full h-full"\s+style=\{\{\s+backgroundImage: `url\(\$\{seenlyLogo\}\)`,\s+backgroundSize: 'auto 100%',\s+backgroundPosition: 'left center',\s+backgroundRepeat: 'no-repeat',\s+\/\/[^\n]+\n\s+\/\/[^\n]+\n\s+\/\/[^\n]+\n\s+clipPath: 'polygon\([^)]+\)'\s+\}\}\s+\/>\s*<\/div>/g;

const newBoxMask = `<div className={\`w-[30px] h-[30px] shrink-0 rounded-md bg-white border border-gray-200 flex items-center justify-center transition-all \${activeTab === 'stories' ? 'drop-shadow-md scale-110 border-purple-300' : ''}\`}>
    <div 
      className="w-full h-full rounded-md"
      style={{ 
        backgroundImage: \`url(\${seenlyLogoSvg})\`, 
        backgroundSize: 'auto 95%',
        backgroundPosition: 'left center',
        backgroundRepeat: 'no-repeat',
        // ADVANCED POLYGON MASK (Tuned higher to 20% to completely hide the top dot of e)
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 18%, 68% 18%, 68% 100%, 0% 100%)'
      }}
    />
  </div>`;

if (jsxContent.match(oldMaskRegex)) {
    jsxContent = jsxContent.replace(oldMaskRegex, newBoxMask);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Successfully updated to SVG box mask!");
} else {
    console.log("Failed to find exact old mask. Trying fallback...");
    const fallback = /<div className=\{`w-\[26px\] h-\[26px\][^>]+>\s*<div\s+className="w-full h-full"[^>]+>\s*<\/div>\s*<\/div>/g;
    if (jsxContent.match(fallback)) {
        jsxContent = jsxContent.replace(fallback, newBoxMask);
        fs.writeFileSync(jsxFile, jsxContent);
        console.log("Applied via fallback!");
    } else {
        console.log("Could not apply fix.");
    }
}
