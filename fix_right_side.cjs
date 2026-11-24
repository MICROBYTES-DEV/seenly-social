const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// 1. Remove the Right Sidebar (Authentic Suggestions) completely
const rightSidebarRegex = /\{\/\* RIGHT SIDEBAR \(AUTHENTIC SUGGESTIONS\) \*\/\}[\s\S]*?(?=<\/div>\n\s*<\/div>\n\n\s*\{\/\* Edit Profile Modal \*\/\})/;
jsxContent = jsxContent.replace(rightSidebarRegex, '');

// 2. Fix the Center Feed wrapper so it doesn't look like a phone screen on Desktop (no borders, no max width)
// Old in 5a74797:
// <div className={`flex-1 flex flex-col relative h-[100dvh] overflow-hidden ${viewMode === 'desktop' ? 'bg-[#FAF7EE]' : 'bg-gray-100'}`}>
//   <div className={`w-full mx-auto flex flex-col h-full relative ${viewMode === 'desktop' ? 'max-w-[600px] bg-[#FAF7EE] border-x border-[#2B2315]/10' : ''}`}>
const centerRegex = /<div className=\{`flex-1 flex flex-col relative h-\[100dvh\] overflow-hidden \$\{viewMode === 'desktop' \? 'bg-\[#FAF7EE\]' : 'bg-gray-100'\}`\}>\n\s*<div className=\{`w-full mx-auto flex flex-col h-full relative \$\{viewMode === 'desktop' \? 'max-w-\[600px\] bg-\[#FAF7EE\] border-x border-\[#2B2315\]\/10' : ''\}`\}>/;
const newCenter = `<div className={\`flex-1 flex flex-col relative h-[100dvh] overflow-hidden \${viewMode === 'desktop' ? 'bg-[#FAF7EE]' : 'bg-gray-100'}\`}>
            <div className={\`w-full mx-auto flex flex-col h-full relative \${viewMode === 'desktop' ? 'px-4 lg:px-12 py-8 overflow-y-auto' : ''}\`}>`;

if (jsxContent.match(centerRegex)) {
    jsxContent = jsxContent.replace(centerRegex, newCenter);
    console.log("Replaced Center wrapper to be full screen!");
} else {
    console.log("Could not find center wrapper to replace.");
}

// 3. Change News Feed Post Cards to be a Grid on Desktop
const postCardsRegex = /\{\/\* News Feed Post Cards \*\/\}[\s\S]*?<div className="flex flex-col gap-5">/;
const newPostCards = `{/* News Feed Post Cards */}
            <div className={\`grid gap-6 \${viewMode === 'desktop' ? 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 items-start' : 'grid-cols-1'}\`}>`;

if (jsxContent.match(postCardsRegex)) {
    jsxContent = jsxContent.replace(postCardsRegex, newPostCards);
    console.log("Replaced post cards container to grid!");
} else {
    console.log("Could not find post cards container.");
}

// 4. Enhance the Clips Header area so it visually fits the new full-width desktop view.
const clipsRegex = /<div className="flex overflow-x-auto hide-scrollbar gap-3 px-4 pb-4 pt-2">/;
const newClips = `{viewMode === 'desktop' && <h2 className="font-extrabold text-2xl text-[#3A125E] mb-4 px-2">Trending Clips</h2>}
              <div className="flex overflow-x-auto hide-scrollbar gap-4 px-2 pb-8 pt-2">`;
if (jsxContent.match(clipsRegex)) {
    jsxContent = jsxContent.replace(clipsRegex, newClips);
    console.log("Enhanced Clips section!");
}

// Write the changes.
fs.writeFileSync(jsxFile, jsxContent);
console.log("Right side correctly formatted!");
