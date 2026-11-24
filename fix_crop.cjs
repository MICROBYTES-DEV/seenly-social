const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// Find the previously inserted croppedLogo block
const oldCropRegex = /<div className=\{`w-\[25px\] h-\[25px\] rounded-md overflow-hidden flex items-center justify-start transition-all \$\{activeTab === 'stories' \? 'drop-shadow-sm scale-\[1\.05\]' : 'grayscale opacity-75'\}`\}>\s*<img src=\{seenlyLogo\} className="h-full w-auto max-w-none object-left mix-blend-multiply" style=\{\{ objectPosition: 'left center' \}\} alt="Clips" draggable="false" \/>\s*<\/div>/g;

const betterCroppedLogo = `<div className={\`w-[24px] h-[24px] rounded-sm overflow-hidden flex items-center justify-start relative transition-all \${activeTab === 'stories' ? 'drop-shadow-sm scale-[1.05]' : 'grayscale opacity-75'}\`}>
    <img src={seenlyLogo} className="absolute h-[150%] max-w-none mix-blend-multiply transform scale-[1.6] origin-left -translate-x-[2px]" style={{ objectPosition: 'left center', top: '-25%' }} alt="Clips" draggable="false" />
  </div>`;

if (jsxContent.match(oldCropRegex)) {
    jsxContent = jsxContent.replace(oldCropRegex, betterCroppedLogo);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Updated crop logic to zoom in closer and remove the 'e'!");
} else {
    console.log("Could not find the old cropped logo HTML. Let's do a fallback replace.");
    // Fallback if regex misses whitespace
    const fallbackRegex = /<div className=\{`w-\[25px\] h-\[25px\][^>]+>\s*<img src=\{seenlyLogo\}[^>]+>\s*<\/div>/g;
    if (jsxContent.match(fallbackRegex)) {
        jsxContent = jsxContent.replace(fallbackRegex, betterCroppedLogo);
        fs.writeFileSync(jsxFile, jsxContent);
        console.log("Updated crop logic using fallback regex!");
    } else {
        console.log("Still could not find it. No changes made.");
    }
}
