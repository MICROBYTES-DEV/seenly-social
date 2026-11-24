const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// 1. Add Clapperboard and ensure PlusSquare is there
const importRegex = /import \{([^}]+)\} from 'lucide-react';/;
if (jsxContent.match(importRegex)) {
    const matched = jsxContent.match(importRegex)[1];
    let newImports = matched + ', Clapperboard';
    jsxContent = jsxContent.replace(importRegex, `import { ${newImports} } from 'lucide-react';`);
}

// 2. Fix the 3 broken icons (remove fill, change icon names)
// Note: they are currently like: <Home size={24} strokeWidth={...} fill={activeTab === 'home' ? 'currentColor' : 'none'} />

// FIX HOME: Remove fill, make strokeWidth much bolder when active
const homeRegex = /<Home size=\{24\} strokeWidth=\{activeTab === 'home' \? 2\.5 : 2\.2\} fill=\{activeTab === 'home' \? 'currentColor' : 'none'\} \/>/g;
const newHome = `<Home size={24} strokeWidth={activeTab === 'home' ? 3 : 2.2} />`;
jsxContent = jsxContent.replace(homeRegex, newHome);

// FIX CLIPS: PlaySquare -> Clapperboard, remove fill, bolder stroke
const clipsRegex = /<PlaySquare size=\{24\} strokeWidth=\{activeTab === 'stories' \? 2\.5 : 2\.2\} fill=\{activeTab === 'stories' \? 'currentColor' : 'none'\} \/>/g;
const newClips = `<Clapperboard size={24} strokeWidth={activeTab === 'stories' ? 3 : 2.2} />`;
jsxContent = jsxContent.replace(clipsRegex, newClips);

// FIX CREATE: PlusCircle -> PlusSquare, remove fill, bolder stroke
const createRegex = /<PlusCircle size=\{24\} strokeWidth=\{activeTab === 'add' \? 2\.5 : 2\.2\} fill=\{activeTab === 'add' \? 'currentColor' : 'none'\} \/>/g;
const newCreate = `<PlusSquare size={24} strokeWidth={activeTab === 'add' ? 3 : 2.2} />`;
jsxContent = jsxContent.replace(createRegex, newCreate);

fs.writeFileSync(jsxFile, jsxContent);
console.log("Fixed the 3 broken icons (Home, Clips, Create) by removing blob fill and using Clapperboard/PlusSquare!");
