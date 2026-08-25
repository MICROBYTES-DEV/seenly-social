const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

const svgBoxRegex = /<div className=\{`w-\[30px\] h-\[30px\] shrink-0 rounded-\[8px\] bg-white border border-gray-200[^>]+>\s*<div\s+className="w-full h-full rounded-\[8px\]"\s+style=\{\{[^}]+\}\}\s+\/>\s*<\/div>/g;

const portraitBlackBox = `<div className={\`shrink-0 border-[1.5px] border-[#15052A] rounded-[5px] flex items-center justify-center transition-all \${activeTab === 'stories' ? 'drop-shadow-md scale-110 bg-white/50' : ''}\`} style={{ width: '24px', height: '30px' }}>
    <div 
      className="w-[20px] h-[20px]"
      style={{ 
        backgroundImage: \`url(\${seenlyLogoSvg})\`, 
        backgroundSize: 'auto 100%',
        backgroundPosition: 'left center',
        backgroundRepeat: 'no-repeat',
        // ADVANCED POLYGON MASK (Restored to 40% because 18% cut the eye too much)
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 40%, 68% 40%, 68% 100%, 0% 100%)'
      }}
    />
  </div>`;

if (jsxContent.match(svgBoxRegex)) {
    jsxContent = jsxContent.replace(svgBoxRegex, portraitBlackBox);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Applied portrait black box with reverted 40% mask!");
} else {
    // Try a more generic regex for the outer div
    const fallback = /<div className=\{`w-\[30px\] h-\[30px\][^>]+>\s*<div\s+className="w-full h-full[^>]+>\s*<\/div>\s*<\/div>/g;
    if (jsxContent.match(fallback)) {
        jsxContent = jsxContent.replace(fallback, portraitBlackBox);
        fs.writeFileSync(jsxFile, jsxContent);
        console.log("Applied via fallback!");
    } else {
        console.log("Could not find the SVG box logic.");
    }
}
