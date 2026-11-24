const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// Replace the broken cropped logo block with a Clapperboard temporarily
const brokenCropRegex = /<div className=\{`w-\[24px\] h-\[24px\] rounded-sm overflow-hidden flex items-center justify-start relative transition-all \$\{activeTab === 'stories' \? 'drop-shadow-sm scale-\[1\.05\]' : 'grayscale opacity-75'\}`\}>\s*<img src=\{seenlyLogo\} className="absolute h-\[150%\] max-w-none mix-blend-multiply transform scale-\[1\.6\] origin-left -translate-x-\[2px\]" style=\{\{ objectPosition: 'left center', top: '-25%' \}\} alt="Clips" draggable="false" \/>\s*<\/div>/g;

const tempClapperboard = `<Clapperboard size={24} strokeWidth={activeTab === 'stories' ? 3 : 2.2} />`;

if (jsxContent.match(brokenCropRegex)) {
    jsxContent = jsxContent.replace(brokenCropRegex, tempClapperboard);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Restored Clapperboard temporarily!");
} else {
    // try fallback
    const fallbackRegex = /<div className=\{`w-\[24px\] h-\[24px\][^>]+>\s*<img src=\{seenlyLogo\}[^>]+>\s*<\/div>/g;
    if (jsxContent.match(fallbackRegex)) {
        jsxContent = jsxContent.replace(fallbackRegex, tempClapperboard);
        fs.writeFileSync(jsxFile, jsxContent);
        console.log("Restored Clapperboard temporarily using fallback!");
    } else {
        console.log("Could not find broken crop logic.");
    }
}
