const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// Replace the custom SVG with the actual cropped seenlyLogo
const customClipsRegex = /<SeenlyClipsIcon size=\{25\} strokeWidth=\{activeTab === 'stories' \? 3 : 2\.2\} \/>/g;

const croppedLogo = `<div className={\`w-[25px] h-[25px] rounded-md overflow-hidden flex items-center justify-start transition-all \${activeTab === 'stories' ? 'drop-shadow-sm scale-[1.05]' : 'grayscale opacity-75'}\`}>
    <img src={seenlyLogo} className="h-full w-auto max-w-none object-left mix-blend-multiply" style={{ objectPosition: 'left center' }} alt="Clips" draggable="false" />
  </div>`;

if (jsxContent.match(customClipsRegex)) {
    jsxContent = jsxContent.replace(customClipsRegex, croppedLogo);
    fs.writeFileSync(jsxFile, jsxContent);
    console.log("Replaced custom SVG with CSS-cropped original seenlyLogo!");
} else {
    console.log("Could not find the custom SVG to replace.");
}
