const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// 1. Hide the Global Header completely on desktop
const headerRegex = /\{\/\* 1\. Global Header \*\/\}\n\s*\{activeTab !== 'stories' && activeTab !== 'add' && activeTab !== 'messages' && \(/;
const newHeader = `{/* 1. Global Header */}
      {viewMode !== 'desktop' && activeTab !== 'stories' && activeTab !== 'add' && activeTab !== 'messages' && (`;
if (jsxContent.match(headerRegex)) {
    jsxContent = jsxContent.replace(headerRegex, newHeader);
    console.log("Global header hidden on Desktop!");
}

// 2. Reduce top padding on the main content feed in desktop
const wrapperRegex = /<div className=\{`w-full mx-auto flex flex-col h-full relative \$\{viewMode === 'desktop' \? 'px-4 lg:px-12 py-8 overflow-y-auto' : ''\}`\}>/;
const newWrapper = `<div className={\`w-full mx-auto flex flex-col h-full relative \${viewMode === 'desktop' ? 'px-4 lg:px-12 pb-8 pt-4 overflow-y-auto' : ''}\`}>`;
if (jsxContent.match(wrapperRegex)) {
    jsxContent = jsxContent.replace(wrapperRegex, newWrapper);
    console.log("Top padding reduced on Desktop feed!");
}

// 3. Add onWheel to Clips container for mouse scrolling
const clipsRegex = /<div className="flex overflow-x-auto gap-4 py-2 px-1 scrollbar-hide scroll-smooth snap-x snap-mandatory transform-gpu" style=\{\{ WebkitOverflowScrolling: 'touch' \}\}>/;
const newClips = `<div onWheel={(e) => { if (viewMode === 'desktop') { e.currentTarget.scrollBy({ left: e.deltaY > 0 ? 300 : -300, behavior: 'smooth' }); } }} className="flex overflow-x-auto gap-4 py-2 px-1 scrollbar-hide scroll-smooth snap-x snap-mandatory transform-gpu" style={{ WebkitOverflowScrolling: 'touch' }}>`;
if (jsxContent.match(clipsRegex)) {
    jsxContent = jsxContent.replace(clipsRegex, newClips);
    console.log("Added horizontal mouse scrolling to Clips!");
}

// Save
fs.writeFileSync(jsxFile, jsxContent);
console.log("Script executed!");
