const fs = require('fs');

const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// 1. Change Sidebar Background to Sky White Glassmorphism
// Old: <aside className="w-[280px] border-r border-[#2B2315]/10 flex flex-col shrink-0 bg-[#FAF7EE] h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)] z-50">
const asideRegex = /<aside className="w-\[280px\] border-r border-\[#2B2315\]\/10 flex flex-col shrink-0 bg-\[#FAF7EE\] h-\[100dvh\] overflow-y-auto hidden md:flex pb-\[env\(safe-area-inset-bottom\)\] z-50">/;
const newAside = `<aside className="w-[280px] border-r border-white/50 flex flex-col shrink-0 bg-[#F4F9FF]/80 backdrop-blur-2xl h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)] z-50 shadow-[4px_0_24px_rgba(0,10,30,0.03)]">`;

if (jsxContent.match(asideRegex)) {
    jsxContent = jsxContent.replace(asideRegex, newAside);
    console.log("Updated Sidebar to Sky White Glassmorphism!");
} else {
    console.log("Could not find the sidebar aside tag.");
}

// 2. Change Nav button logic for 3D Glassmorphism
const oldActive = `font-black text-[#3A125E]`;
const oldInactive = `font-bold text-[#3A125E]/70 hover:bg-[#3A125E]/5`;

const newActive = `bg-gradient-to-br from-white/90 to-white/40 border border-white/60 shadow-[2px_6px_16px_rgba(58,18,94,0.08),_inset_1px_1px_2px_rgba(255,255,255,1)] text-[#3A125E] font-black transform scale-[1.02] rounded-2xl`;
const newInactive = `font-bold text-[#3A125E]/60 hover:bg-white/50 hover:shadow-[0_4px_12px_rgba(58,18,94,0.04)] hover:text-[#3A125E]/90 hover:scale-[1.01] rounded-2xl`;

// We have exactly 6 buttons in the nav. Let's do a global replace for the ternary strings inside the nav.
// Wait, global replace might be safer using specific replace blocks.
// Actually, they all use exact strings:
// activeTab === 'home' ? 'font-black text-[#3A125E]' : 'font-bold text-[#3A125E]/70 hover:bg-[#3A125E]/5'
// Let's replace the whole condition blocks!

const tabs = ['home', 'stories', 'add', 'search', 'profile', 'messages'];
tabs.forEach(tab => {
    const oldStr = `activeTab === '${tab}' ? '${oldActive}' : '${oldInactive}'`;
    const newStr = `activeTab === '${tab}' ? '${newActive}' : '${newInactive}'`;
    jsxContent = jsxContent.replace(oldStr, newStr);
});

console.log("Updated font selection to 3D Glassmorphism!");

// Also update the "Switch to Mobile View" button to match the theme
const mobileBtnRegex = /<button onClick=\{\(\) => setViewMode\('phone'\)\} className="w-full py-3\.5 rounded-full bg-\[#3A125E\]\/5 text-\[#3A125E\] font-bold flex items-center justify-center gap-2 hover:bg-\[#3A125E\]\/10 transition-all text-\[15px\]">/;
const newMobileBtn = `<button onClick={() => setViewMode('phone')} className="w-full py-3.5 rounded-2xl bg-white/50 border border-white/50 shadow-[0_2px_8px_rgba(58,18,94,0.04)] text-[#3A125E] font-bold flex items-center justify-center gap-2 hover:bg-white/80 hover:shadow-[2px_4px_12px_rgba(58,18,94,0.08)] hover:scale-[1.02] transition-all text-[15px]">`;
if (jsxContent.match(mobileBtnRegex)) {
    jsxContent = jsxContent.replace(mobileBtnRegex, newMobileBtn);
    console.log("Updated mobile switch button to glassy theme!");
}

// 3. Since the sidebar is now sky white, let's tint the main app background slightly so it doesn't clash.
// Right now it's: ${viewMode === 'desktop' ? 'bg-[#FAF7EE] overflow-y-auto overflow-x-hidden glassy-scrollbar'
// Let's make it a matching cool subtle off-white: `bg-[#F8FBFF]`
const appBgRegex = /'bg-\[#FAF7EE\] overflow-y-auto overflow-x-hidden glassy-scrollbar'/;
const newAppBg = `'bg-[#F8FBFF] overflow-y-auto overflow-x-hidden glassy-scrollbar'`;
if (jsxContent.match(appBgRegex)) {
    jsxContent = jsxContent.replace(appBgRegex, newAppBg);
}

fs.writeFileSync(jsxFile, jsxContent);
