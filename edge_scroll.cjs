const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// 1. Fix the Main Scrollbar to the Edge and Reduce Padding
const outerRegex = /<div className=\{`flex-1 flex flex-col relative h-\[100dvh\] overflow-hidden \$\{viewMode === 'desktop' \? 'bg-\[#FAF7EE\]' : 'bg-gray-100'\}`\}>\n\s*<div className=\{`w-full mx-auto flex flex-col h-full relative \$\{viewMode === 'desktop' \? 'px-4 lg:px-12 pb-8 pt-4 overflow-y-auto' : ''\}`\}>/;

const newOuter = `<div className={\`flex-1 flex flex-col relative h-[100dvh] \${viewMode === 'desktop' ? 'bg-[#FAF7EE] overflow-y-auto overflow-x-hidden' : 'bg-gray-100 overflow-hidden'}\`}>
            <div className={\`w-full mx-auto flex flex-col min-h-full relative \${viewMode === 'desktop' ? 'px-2 lg:px-4 pb-8 pt-2' : ''}\`}>`;

if (jsxContent.match(outerRegex)) {
    jsxContent = jsxContent.replace(outerRegex, newOuter);
    console.log("Moved scrollbar to edge and reduced padding!");
} else {
    console.log("Could not find outer wrapper.");
}

// 2. Fix the Clips Horizontal Scrolling
// Right now it is:
// <div onWheel={(e) => { if (viewMode === 'desktop') { e.currentTarget.scrollBy({ left: e.deltaY > 0 ? 300 : -300, behavior: 'smooth' }); } }} className="flex overflow-x-auto gap-4 py-2 px-1 scrollbar-hide scroll-smooth snap-x snap-mandatory transform-gpu" style={{ WebkitOverflowScrolling: 'touch' }}>
const clipsRegex = /<div onWheel=\{\(e\) => \{ if \(viewMode === 'desktop'\) \{ e\.currentTarget\.scrollBy\(\{ left: e\.deltaY > 0 \? 300 : -300, behavior: 'smooth' \}\); \} \}\} className="flex overflow-x-auto gap-4 py-2 px-1 scrollbar-hide scroll-smooth snap-x snap-mandatory transform-gpu" style=\{\{ WebkitOverflowScrolling: 'touch' \}\}>/;

const newClips = `<div onWheel={(e) => { 
                if (viewMode === 'desktop' && e.deltaY !== 0) { 
                  e.stopPropagation(); 
                  e.currentTarget.scrollLeft += (e.deltaY * 1.5); 
                } 
              }} 
              className="flex overflow-x-auto gap-4 py-2 px-1 scrollbar-hide snap-x snap-mandatory transform-gpu" 
              style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'auto' }}>`;

if (jsxContent.match(clipsRegex)) {
    jsxContent = jsxContent.replace(clipsRegex, newClips);
    console.log("Fixed horizontal mouse scrolling on Clips!");
} else {
    console.log("Could not find Clips container.");
}

fs.writeFileSync(jsxFile, jsxContent);
console.log("Script executed!");
