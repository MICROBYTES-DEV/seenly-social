const fs = require('fs');

// 1. Update PixelPerfectSocialApp.jsx to remove onWheel and add glassy-scrollbar class
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

const clipsRegex = /<div onWheel=\{\(e\) => \{\s*if \(viewMode === 'desktop' && e\.deltaY !== 0\) \{\s*e\.stopPropagation\(\);\s*e\.currentTarget\.scrollLeft \+= \(e\.deltaY \* 1\.5\);\s*\}\s*\}\}\s*className="flex overflow-x-auto gap-4 py-2 px-1 scrollbar-hide snap-x snap-mandatory transform-gpu"\s*style=\{\{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'auto' \}\}>/;

const newClips = `<div className="flex overflow-x-auto gap-4 py-2 px-1 glassy-scrollbar snap-x snap-mandatory transform-gpu pb-4" 
              style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'smooth' }}>`;

if (jsxContent.match(clipsRegex)) {
    jsxContent = jsxContent.replace(clipsRegex, newClips);
    console.log("Updated clips container to use glassy-scrollbar!");
} else {
    console.log("Could not find Clips container with regex.");
}

fs.writeFileSync(jsxFile, jsxContent);

// 2. Inject CSS into index.css
const cssFile = 'src/index.css';
let cssContent = fs.readFileSync(cssFile, 'utf8');

if (!cssContent.includes('.glassy-scrollbar')) {
    const cssToInject = `
/* Minimal Glassy Horizontal Scrollbar */
.glassy-scrollbar::-webkit-scrollbar {
  height: 8px;
}
.glassy-scrollbar::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.03);
  border-radius: 10px;
  margin: 0 4px;
}
.glassy-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(58, 18, 94, 0.15);
  border-radius: 10px;
  backdrop-filter: blur(4px);
}
.glassy-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(58, 18, 94, 0.3);
}
`;
    fs.writeFileSync(cssFile, cssContent + cssToInject);
    console.log("Injected glassy-scrollbar CSS!");
}
