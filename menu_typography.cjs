const fs = require('fs');

const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// The active button string:
const oldActive = `bg-gradient-to-br from-white/90 to-white/40 border border-white/60 shadow-[2px_6px_16px_rgba(58,18,94,0.08),_inset_1px_1px_2px_rgba(255,255,255,1)] text-[#3A125E] font-black transform scale-[1.02] rounded-2xl`;
// New active button string (more elegant, clean typography and deeper rich color):
const newActive = `bg-gradient-to-br from-white/80 to-white/40 border border-white/70 shadow-[0_4px_20px_rgba(30,10,60,0.05),_inset_0_2px_5px_rgba(255,255,255,0.9)] text-[#15052A] font-extrabold tracking-wide transform scale-[1.02] rounded-2xl`;

// The inactive button string:
const oldInactive = `font-bold text-[#3A125E]/60 hover:bg-white/50 hover:shadow-[0_4px_12px_rgba(58,18,94,0.04)] hover:text-[#3A125E]/90 hover:scale-[1.01] rounded-2xl`;
// New inactive button string:
const newInactive = `font-semibold text-[#15052A]/60 tracking-wide hover:bg-white/40 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A]/90 hover:scale-[1.01] rounded-2xl transition-all duration-300`;

// Apply button styles
const tabs = ['home', 'stories', 'add', 'search', 'profile', 'messages'];
tabs.forEach(tab => {
    // Escape string for replacement if necessary, but exact match is fine
    const oldStr = `activeTab === '${tab}' ? '${oldActive}' : '${oldInactive}'`;
    const newStr = `activeTab === '${tab}' ? '${newActive}' : '${newInactive}'`;
    if (jsxContent.includes(oldStr)) {
        jsxContent = jsxContent.replace(oldStr, newStr);
    }
});

// Also replace the font sizes inside the buttons from 19px to 17px for a more refined look
// `<span className="text-[19px]">` -> `<span className="text-[17px] ml-1">`
const spanRegex = /<span className="text-\[19px\]">/g;
jsxContent = jsxContent.replace(spanRegex, '<span className="text-[17px] ml-1">');

// For the icon sizes, maybe change size={26} to size={24} for better proportionality
const iconRegex = /size=\{26\} strokeWidth=\{activeTab === '([a-z]+)' \? 2\.5 : 2\}/g;
jsxContent = jsxContent.replace(iconRegex, "size={24} strokeWidth={activeTab === '$1' ? 2.5 : 2.2}");

fs.writeFileSync(jsxFile, jsxContent);
console.log("Updated typography and icon styling!");
