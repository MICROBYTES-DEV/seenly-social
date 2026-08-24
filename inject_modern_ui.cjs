const fs = require('fs');
const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

// Update Left Sidebar background from solid white to glassmorphism
const leftSidebarTarget = `            <aside className="w-[300px] border-r border-gray-200 flex flex-col shrink-0 bg-white h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)] shadow-sm z-50 relative">`;
const leftSidebarReplace = `            <aside className="w-[300px] border-r border-white/40 flex flex-col shrink-0 bg-white/70 backdrop-blur-2xl h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)] shadow-lg z-50 relative">`;

if (content.includes(leftSidebarTarget)) {
    content = content.replace(leftSidebarTarget, leftSidebarReplace);
    console.log("Left Sidebar updated with Glassmorphism!");
}

// Update Right Sidebar background to Glassmorphism as well
const rightSidebarTarget = `<aside className="hidden xl:flex flex-col w-[350px] shrink-0 h-[100dvh] overflow-y-auto px-6 py-8 border-l border-gray-200/60 bg-[#FAFAFA]">`;
const rightSidebarReplace = `<aside className="hidden xl:flex flex-col w-[350px] shrink-0 h-[100dvh] overflow-y-auto px-6 py-8 border-l border-white/40 bg-white/40 backdrop-blur-xl">`;

if (content.includes(rightSidebarTarget)) {
    content = content.replace(rightSidebarTarget, rightSidebarReplace);
    console.log("Right Sidebar updated with Glassmorphism!");
}

// Update the App Root to have a subtle gradient background in Desktop mode instead of solid white
const appRootTarget = `<div className={\`relative w-full mx-auto h-[100dvh] flex \${viewMode === 'desktop' ? 'flex-row w-[100dvw] bg-white' : 'flex-col md:max-w-[420px] bg-gray-100'} overflow-hidden font-sans md:shadow-2xl md:border-x md:border-gray-200 overscroll-none overscroll-y-none\`}>`;
const appRootReplace = `<div className={\`relative w-full mx-auto h-[100dvh] flex \${viewMode === 'desktop' ? 'flex-row w-[100dvw] bg-gradient-to-br from-[#f8f7fa] via-[#f0eff5] to-[#e8e6ef]' : 'flex-col md:max-w-[420px] bg-gray-100'} overflow-hidden font-sans md:shadow-2xl md:border-x md:border-gray-200 overscroll-none overscroll-y-none\`}>`;

if (content.includes(appRootTarget)) {
    content = content.replace(appRootTarget, appRootReplace);
    console.log("App Root updated with Mesh Gradient!");
}

// Update Center Feed wrapper to float a bit more gracefully
const centerFeedTarget = `<div className={\`w-full mx-auto flex flex-col h-full relative \${viewMode === 'desktop' ? 'max-w-[720px] bg-white border-x border-gray-200/60 shadow-[0_0_40px_rgba(0,0,0,0.03)]' : ''}\`}>`;
const centerFeedReplace = `<div className={\`w-full mx-auto flex flex-col h-full relative \${viewMode === 'desktop' ? 'max-w-[720px] bg-white/90 backdrop-blur-md border-x border-white/60 shadow-[0_8px_32px_rgba(0,0,0,0.04)]' : ''}\`}>`;

if (content.includes(centerFeedTarget)) {
    content = content.replace(centerFeedTarget, centerFeedReplace);
    console.log("Center Feed updated with modern shadows!");
}

fs.writeFileSync(file, content);
