const fs = require('fs');
const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const target1 = `      {(!isLoading || isFadingOutSplash) && (
        <div className={\`relative w-full \${viewMode === 'desktop' ? 'md:max-w-[720px]' : 'md:max-w-[420px]'} mx-auto h-[100dvh] flex flex-col overflow-hidden bg-gray-100 font-sans md:shadow-2xl md:border-x md:border-gray-200 overscroll-none overscroll-y-none\`}>`;

const replace1 = `      {(!isLoading || isFadingOutSplash) && (
        <div className={\`relative w-full mx-auto h-[100dvh] flex \${viewMode === 'desktop' ? 'flex-row w-[100dvw] bg-white' : 'flex-col md:max-w-[420px] bg-gray-100'} overflow-hidden font-sans md:shadow-2xl md:border-x md:border-gray-200 overscroll-none overscroll-y-none\`}>
          
          {/* DESKTOP SIDEBAR */}
          {viewMode === 'desktop' && activeTab !== 'stories' && activeTab !== 'messages' && (
            <aside className="w-[300px] border-r border-gray-200 flex flex-col shrink-0 bg-white h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)] shadow-sm z-50 relative">
              <div className="p-6 cursor-pointer mt-4" onClick={() => setActiveTab('home')}>
                <img src={seenlyLogo} alt="Seen.Ly Logo" className="h-[44px] object-contain mix-blend-multiply" draggable="false" />
              </div>
              
              <nav className="flex flex-col gap-2 px-4 flex-1 mt-6">
                <button onClick={() => { setSelectedProfileId(null); setActiveTab('home'); }} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'home' ? 'bg-black text-white scale-[1.02] shadow-md' : 'text-gray-800 hover:bg-black/5 hover:scale-[1.02]'}\`}>
                  <Home size={28} strokeWidth={activeTab === 'home' ? 2.5 : 2} /> <span className="font-extrabold text-[22px]">Home</span>
                </button>
                <button onClick={() => { setViewingMedia('reel'); setActiveStoryIndex(0); setActiveTab('stories'); }} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'stories' ? 'bg-black text-white scale-[1.02] shadow-md' : 'text-gray-800 hover:bg-black/5 hover:scale-[1.02]'}\`}>
                  <Film size={28} strokeWidth={activeTab === 'stories' ? 2.5 : 2} /> <span className="font-extrabold text-[22px]">Clips</span>
                </button>
                <button onClick={() => requireValidProfile(() => setActiveTab('add'))} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'add' ? 'bg-black text-white scale-[1.02] shadow-md' : 'text-gray-800 hover:bg-black/5 hover:scale-[1.02]'}\`}>
                  <PlusSquare size={28} strokeWidth={activeTab === 'add' ? 2.5 : 2} /> <span className="font-extrabold text-[22px]">Create</span>
                </button>
                <button onClick={() => setActiveTab('search')} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'search' ? 'bg-black text-white scale-[1.02] shadow-md' : 'text-gray-800 hover:bg-black/5 hover:scale-[1.02]'}\`}>
                  <Search size={28} strokeWidth={activeTab === 'search' ? 2.5 : 2} /> <span className="font-extrabold text-[22px]">Discover</span>
                </button>
                <button onClick={() => { setSelectedProfileId(null); setActiveTab('profile'); }} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'profile' ? 'bg-black text-white scale-[1.02] shadow-md' : 'text-gray-800 hover:bg-black/5 hover:scale-[1.02]'}\`}>
                  <User size={28} strokeWidth={activeTab === 'profile' ? 2.5 : 2} /> <span className="font-extrabold text-[22px]">Profile</span>
                </button>
                
                <button onClick={() => requireValidProfile(() => setActiveTab('messages'))} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'messages' ? 'bg-black text-white scale-[1.02] shadow-md' : 'text-gray-800 hover:bg-black/5 hover:scale-[1.02]'}\`}>
                  <div className="relative">
                    <MessageSquare size={28} strokeWidth={activeTab === 'messages' ? 2.5 : 2} />
                    <span className="absolute -top-2 -right-3 bg-red-500 text-white text-[12px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">1</span>
                  </div>
                  <span className="font-extrabold text-[22px]">Messages</span>
                </button>
              </nav>
              
              {setViewMode && (
                <div className="p-6 border-t border-gray-200/50">
                  <button onClick={() => setViewMode('phone')} className="w-full py-4 rounded-2xl bg-black/5 text-gray-800 font-extrabold flex items-center justify-center gap-2 hover:bg-black/10 transition-all text-sm">
                    📱 Switch to Mobile View
                  </button>
                </div>
              )}
            </aside>
          )}

          <div className={\`flex-1 flex flex-col relative h-[100dvh] overflow-hidden \${viewMode === 'desktop' ? 'bg-[#FAFAFA]' : 'bg-gray-100'}\`}>
            <div className={\`w-full mx-auto flex flex-col h-full relative \${viewMode === 'desktop' ? 'max-w-[720px] bg-white border-x border-gray-200/60 shadow-[0_0_40px_rgba(0,0,0,0.03)]' : ''}\`}>`;

if (content.includes(target1)) {
    content = content.replace(target1, replace1);
    console.log("Wrapper replaced successfully.");
} else {
    console.error("Target 1 not found!");
}

const target2 = `{activeTab !== 'stories' && activeTab !== 'add' && activeTab !== 'messages' && (
        <nav className="absolute bottom-0 left-0 right-0 bg-[#F4ECD8] border-t border-gray-200/50 z-50 shrink-0 flex flex-col pb-[env(safe-area-inset-bottom)]">`;
const replace2 = `{viewMode !== 'desktop' && activeTab !== 'stories' && activeTab !== 'add' && activeTab !== 'messages' && (
        <nav className="absolute bottom-0 left-0 right-0 bg-[#F4ECD8] border-t border-gray-200/50 z-50 shrink-0 flex flex-col pb-[env(safe-area-inset-bottom)]">`;

if (content.includes(target2)) {
    content = content.replace(target2, replace2);
    console.log("Nav replaced successfully.");
} else {
    console.error("Target 2 not found!");
}

const target3 = `<div className="flex items-center cursor-pointer select-none" onClick={() => setActiveTab('home')}>
              <img src={seenlyLogo}`;
const replace3 = `<div className={\`flex items-center cursor-pointer select-none \${viewMode === 'desktop' ? 'md:hidden' : ''}\`} onClick={() => setActiveTab('home')}>
              <img src={seenlyLogo}`;

if (content.includes(target3)) {
    content = content.replace(target3, replace3);
    console.log("Logo replaced successfully.");
} else {
    console.error("Target 3 not found!");
}

const target4 = `{/* Edit Profile Modal */}`;
const replace4 = `            </div>\n          </div>\n\n      {/* Edit Profile Modal */}`;
if (content.includes(target4)) {
    content = content.replace(target4, replace4);
    console.log("Modals closing tags added successfully.");
}

fs.writeFileSync(file, content);
console.log("Done.");
