const fs = require('fs');

const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// 1. Revert right background back to cream (#FAF7EE)
const rightBgRegex = /'bg-\[#F8FBFF\] overflow-y-auto overflow-x-hidden glassy-scrollbar'/;
if (jsxContent.match(rightBgRegex)) {
    jsxContent = jsxContent.replace(rightBgRegex, "'bg-[#FAF7EE] overflow-y-auto overflow-x-hidden glassy-scrollbar'");
    console.log("Reverted right background to cream!");
} else {
    console.log("Could not find right background regex.");
}

// 2. Apply Sky, Pink, Blue, Navy, White mixed gradient to Left Sidebar
const asideRegex = /<aside className="w-\[280px\] border-r border-white\/50 flex flex-col shrink-0 bg-\[#F4F9FF\]\/80 backdrop-blur-2xl h-\[100dvh\] overflow-y-auto hidden md:flex pb-\[env\(safe-area-inset-bottom\)\] z-50 shadow-\[4px_0_24px_rgba\(0,10,30,0\.03\)\]">/;

const newAside = `<aside 
              className="w-[280px] border-r border-white/40 flex flex-col shrink-0 h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)] z-50 shadow-[4px_0_24px_rgba(0,10,30,0.03)]"
              style={{
                background: 'linear-gradient(140deg, rgba(224,242,254,0.85) 0%, rgba(255,255,255,0.95) 25%, rgba(252,231,243,0.85) 50%, rgba(219,234,254,0.85) 75%, rgba(15,23,42,0.08) 100%)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)'
              }}
            >`;

if (jsxContent.match(asideRegex)) {
    jsxContent = jsxContent.replace(asideRegex, newAside);
    console.log("Applied multi-color glassy gradient to left sidebar!");
} else {
    console.log("Could not find aside regex.");
}

fs.writeFileSync(jsxFile, jsxContent);
