const fs = require('fs');

// 1. Update PixelPerfectSocialApp.jsx
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// Add glassy-scrollbar to the main vertical wrapper
const outerRegex = /<div className=\{`flex-1 flex flex-col relative h-\[100dvh\] \$\{viewMode === 'desktop' \? 'bg-\[#FAF7EE\] overflow-y-auto overflow-x-hidden' : 'bg-gray-100 overflow-hidden'\}`\}>/;
const newOuter = `<div className={\`flex-1 flex flex-col relative h-[100dvh] \${viewMode === 'desktop' ? 'bg-[#FAF7EE] overflow-y-auto overflow-x-hidden glassy-scrollbar' : 'bg-gray-100 overflow-hidden'}\`}>`;

if (jsxContent.match(outerRegex)) {
    jsxContent = jsxContent.replace(outerRegex, newOuter);
    console.log("Added glassy-scrollbar to main vertical feed!");
} else {
    console.log("Could not find main outer wrapper.");
}

// Reduce edge gap even more
const innerRegex = /<div className=\{`w-full mx-auto flex flex-col min-h-full relative \$\{viewMode === 'desktop' \? 'px-2 lg:px-4 pb-8 pt-2' : ''\}`\}>/;
const newInner = `<div className={\`w-full mx-auto flex flex-col min-h-full relative \${viewMode === 'desktop' ? 'px-1 lg:px-2 pb-8 pt-2' : ''}\`}>`;

if (jsxContent.match(innerRegex)) {
    jsxContent = jsxContent.replace(innerRegex, newInner);
    console.log("Reduced edge gap to minimum!");
} else {
    console.log("Could not find inner wrapper.");
}

fs.writeFileSync(jsxFile, jsxContent);

// 2. Update index.css for vertical + beautiful transparent track
const cssFile = 'src/index.css';
let cssContent = fs.readFileSync(cssFile, 'utf8');

// The previously injected CSS block looks like this:
/*
.glassy-scrollbar::-webkit-scrollbar {
  height: 8px;
}
.glassy-scrollbar::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.03);
...
*/

// Let's just replace the whole glassy block with an upgraded one
const glassyCssRegex = /\/\* Minimal Glassy Horizontal Scrollbar \*\/[\s\S]*?\}\n/g;

const upgradedCss = `/* Minimal Glassy Scrollbar */
.glassy-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.glassy-scrollbar::-webkit-scrollbar-track {
  background: transparent;
  margin: 4px;
}
.glassy-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(58, 18, 94, 0.12);
  border-radius: 10px;
}
.glassy-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(58, 18, 94, 0.35);
}
`;

if (cssContent.match(glassyCssRegex)) {
    cssContent = cssContent.replace(glassyCssRegex, upgradedCss);
    fs.writeFileSync(cssFile, cssContent);
    console.log("Upgraded glassy-scrollbar CSS for vertical + horizontal!");
} else {
    console.log("Could not find the previous glassy-scrollbar CSS.");
}
