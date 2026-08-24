const fs = require('fs');
const jsxFile = 'src/components/PixelPerfectSocialApp.jsx';
let jsxContent = fs.readFileSync(jsxFile, 'utf8').replace(/\r\n/g, '\n');

// 1. Add new icons to import
const importRegex = /import \{([^}]+)\} from 'lucide-react';/;
if (jsxContent.match(importRegex)) {
    const matched = jsxContent.match(importRegex)[1];
    let newImports = matched + ', PlaySquare, PlusCircle, Compass, MessageCircle';
    jsxContent = jsxContent.replace(importRegex, `import { ${newImports} } from 'lucide-react';`);
}

// 2. Replace the tags and add `fill` prop
const replacements = [
    // Home
    {
        old: /<Home size=\{24\} strokeWidth=\{activeTab === 'home' \? 2\.5 : 2\.2\} \/>/g,
        new: `<Home size={24} strokeWidth={activeTab === 'home' ? 2.5 : 2.2} fill={activeTab === 'home' ? 'currentColor' : 'none'} />`
    },
    // Stories / Clips (Film -> PlaySquare)
    {
        old: /<Film size=\{24\} strokeWidth=\{activeTab === 'stories' \? 2\.5 : 2\.2\} \/>/g,
        new: `<PlaySquare size={24} strokeWidth={activeTab === 'stories' ? 2.5 : 2.2} fill={activeTab === 'stories' ? 'currentColor' : 'none'} />`
    },
    // Add / Create (PlusSquare -> PlusCircle)
    {
        old: /<PlusSquare size=\{24\} strokeWidth=\{activeTab === 'add' \? 2\.5 : 2\.2\} \/>/g,
        new: `<PlusCircle size={24} strokeWidth={activeTab === 'add' ? 2.5 : 2.2} fill={activeTab === 'add' ? 'currentColor' : 'none'} />`
    },
    // Search / Discover (Search -> Compass)
    {
        old: /<Search size=\{24\} strokeWidth=\{activeTab === 'search' \? 2\.5 : 2\.2\} \/>/g,
        new: `<Compass size={24} strokeWidth={activeTab === 'search' ? 2.5 : 2.2} fill={activeTab === 'search' ? 'currentColor' : 'none'} />`
    },
    // Profile (User)
    {
        old: /<User size=\{24\} strokeWidth=\{activeTab === 'profile' \? 2\.5 : 2\.2\} \/>/g,
        new: `<User size={24} strokeWidth={activeTab === 'profile' ? 2.5 : 2.2} fill={activeTab === 'profile' ? 'currentColor' : 'none'} />`
    },
    // Messages (MessageSquare -> MessageCircle)
    {
        old: /<MessageSquare size=\{24\} strokeWidth=\{activeTab === 'messages' \? 2\.5 : 2\.2\} \/>/g,
        new: `<MessageCircle size={24} strokeWidth={activeTab === 'messages' ? 2.5 : 2.2} fill={activeTab === 'messages' ? 'currentColor' : 'none'} />`
    }
];

// For the bottom nav (if it exists and uses different sizing, let's catch it without size=24 strictly)
// Mobile Bottom Nav uses size={24} or size={22}? Let's just do a generic replace for mobile bottom nav too.
const genericReplacements = [
    { old: /<Home size=\{[0-9]+\} strokeWidth=\{activeTab === 'home' \? 2\.5 : 2\} \/>/g, new: `<Home size={26} strokeWidth={activeTab === 'home' ? 2.5 : 2} fill={activeTab === 'home' ? 'currentColor' : 'none'} />` },
    { old: /<Film size=\{[0-9]+\} strokeWidth=\{activeTab === 'stories' \? 2\.5 : 2\} \/>/g, new: `<PlaySquare size={26} strokeWidth={activeTab === 'stories' ? 2.5 : 2} fill={activeTab === 'stories' ? 'currentColor' : 'none'} />` },
    { old: /<PlusSquare size=\{[0-9]+\} strokeWidth=\{activeTab === 'add' \? 2\.5 : 2\} \/>/g, new: `<PlusCircle size={26} strokeWidth={activeTab === 'add' ? 2.5 : 2} fill={activeTab === 'add' ? 'currentColor' : 'none'} />` },
    { old: /<Search size=\{[0-9]+\} strokeWidth=\{activeTab === 'search' \? 2\.5 : 2\} \/>/g, new: `<Compass size={26} strokeWidth={activeTab === 'search' ? 2.5 : 2} fill={activeTab === 'search' ? 'currentColor' : 'none'} />` },
    { old: /<User size=\{[0-9]+\} strokeWidth=\{activeTab === 'profile' \? 2\.5 : 2\} \/>/g, new: `<User size={26} strokeWidth={activeTab === 'profile' ? 2.5 : 2} fill={activeTab === 'profile' ? 'currentColor' : 'none'} />` },
    { old: /<MessageSquare size=\{[0-9]+\} strokeWidth=\{activeTab === 'messages' \? 2\.5 : 2\} \/>/g, new: `<MessageCircle size={26} strokeWidth={activeTab === 'messages' ? 2.5 : 2} fill={activeTab === 'messages' ? 'currentColor' : 'none'} />` }
];

replacements.forEach(r => {
    jsxContent = jsxContent.replace(r.old, r.new);
});

// Just in case we missed Mobile bottom nav sizing, let's blindly replace the tags if they match standard mobile props:
// `<Home size={24} color={activeTab === 'home' ? ...`
// Let's just use a clever string replacement for mobile bottom nav
jsxContent = jsxContent.replace(/<Film size=\{24\} color=\{activeTab === 'stories'/g, `<PlaySquare size={24} fill={activeTab === 'stories' ? 'currentColor' : 'none'} color={activeTab === 'stories'`);
jsxContent = jsxContent.replace(/<Home size=\{24\} color=\{activeTab === 'home'/g, `<Home size={24} fill={activeTab === 'home' ? 'currentColor' : 'none'} color={activeTab === 'home'`);
jsxContent = jsxContent.replace(/<Search size=\{24\} color=\{activeTab === 'search'/g, `<Compass size={24} fill={activeTab === 'search' ? 'currentColor' : 'none'} color={activeTab === 'search'`);
jsxContent = jsxContent.replace(/<PlusSquare size=\{24\} color=\{activeTab === 'add'/g, `<PlusCircle size={24} fill={activeTab === 'add' ? 'currentColor' : 'none'} color={activeTab === 'add'`);
jsxContent = jsxContent.replace(/<User size=\{24\} color=\{activeTab === 'profile'/g, `<User size={24} fill={activeTab === 'profile' ? 'currentColor' : 'none'} color={activeTab === 'profile'`);

fs.writeFileSync(jsxFile, jsxContent);
console.log("Updated icons to modern variants and added solid fill on active!");
