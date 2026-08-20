const fs = require('fs');

const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8');

const targetStr = `      {(!isLoading || isFadingOutSplash) && (
        <div className={\`relative w-full \${viewMode === 'desktop' ? 'md:max-w-[720px]' : 'md:max-w-[420px]'} mx-auto h-[100dvh] flex flex-col overflow-hidden bg-gray-100 font-sans md:shadow-2xl md:border-x md:border-gray-200 overscroll-none overscroll-y-none\`}>`;

if (content.includes(targetStr)) {
    console.log("Found the wrapper!");
    const replacementStr = `      {(!isLoading || isFadingOutSplash) && (
        <div className={\`relative w-full mx-auto h-[100dvh] flex \${viewMode === 'desktop' ? 'flex-row max-w-[1200px] bg-white' : 'flex-col md:max-w-[420px] bg-gray-100'} overflow-hidden font-sans md:shadow-2xl md:border-x md:border-gray-200 overscroll-none overscroll-y-none\`}>
          
          {/* DESKTOP SIDEBAR */}
          {viewMode === 'desktop' && activeTab !== 'stories' && activeTab !== 'messages' && (
            <aside className="w-[280px] border-r border-gray-200 flex flex-col shrink-0 bg-[#F4ECD8] h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)]">
              <div className="p-6 cursor-pointer mt-2" onClick={() => setActiveTab('home')}>
                <img src={seenlyLogo} alt="Seen.Ly Logo" className="h-[48px] object-contain mix-blend-multiply" draggable="false" />
              </div>
              
              <nav className="flex flex-col gap-2 px-4 flex-1 mt-6">
                <button onClick={() => { setSelectedProfileId(null); setActiveTab('home'); }} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'home' ? 'bg-[#3A125E]/10 text-[#3A125E] scale-[1.02]' : 'text-[#3A125E]/70 hover:bg-[#3A125E]/5 hover:scale-[1.02]'}\`}>
                  <Home size={28} strokeWidth={activeTab === 'home' ? 2.5 : 2} /> <span className="font-extrabold text-xl">Home</span>
                </button>
                <button onClick={() => { setViewingMedia('reel'); setActiveStoryIndex(0); setActiveTab('stories'); }} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'stories' ? 'bg-[#3A125E]/10 text-[#3A125E] scale-[1.02]' : 'text-[#3A125E]/70 hover:bg-[#3A125E]/5 hover:scale-[1.02]'}\`}>
                  <Film size={28} strokeWidth={activeTab === 'stories' ? 2.5 : 2} /> <span className="font-extrabold text-xl">Clips</span>
                </button>
                <button onClick={() => requireValidProfile(() => setActiveTab('add'))} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'add' ? 'bg-[#3A125E]/10 text-[#3A125E] scale-[1.02]' : 'text-[#3A125E]/70 hover:bg-[#3A125E]/5 hover:scale-[1.02]'}\`}>
                  <PlusSquare size={28} strokeWidth={activeTab === 'add' ? 2.5 : 2} /> <span className="font-extrabold text-xl">Create</span>
                </button>
                <button onClick={() => setActiveTab('search')} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'search' ? 'bg-[#3A125E]/10 text-[#3A125E] scale-[1.02]' : 'text-[#3A125E]/70 hover:bg-[#3A125E]/5 hover:scale-[1.02]'}\`}>
                  <Search size={28} strokeWidth={activeTab === 'search' ? 2.5 : 2} /> <span className="font-extrabold text-xl">Discover</span>
                </button>
                <button onClick={() => { setSelectedProfileId(null); setActiveTab('profile'); }} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'profile' ? 'bg-[#3A125E]/10 text-[#3A125E] scale-[1.02]' : 'text-[#3A125E]/70 hover:bg-[#3A125E]/5 hover:scale-[1.02]'}\`}>
                  <User size={28} strokeWidth={activeTab === 'profile' ? 2.5 : 2} /> <span className="font-extrabold text-xl">Profile</span>
                </button>
                
                <button onClick={() => requireValidProfile(() => setActiveTab('messages'))} className={\`flex items-center gap-5 px-5 py-4 rounded-2xl transition-all \${activeTab === 'messages' ? 'bg-[#3A125E]/10 text-[#3A125E] scale-[1.02]' : 'text-[#3A125E]/70 hover:bg-[#3A125E]/5 hover:scale-[1.02]'}\`}>
                  <div className="relative">
                    <MessageSquare size={28} strokeWidth={activeTab === 'messages' ? 2.5 : 2} />
                    <span className="absolute -top-1 -right-2 bg-[#FFD700] text-[#3A125E] text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#F4ECD8]">1</span>
                  </div>
                  <span className="font-extrabold text-xl">Messages</span>
                </button>
              </nav>
              
              {setViewMode && (
                <div className="p-6 border-t border-gray-200/50">
                  <button onClick={() => setViewMode('phone')} className="w-full py-4 rounded-2xl bg-[#3A125E]/5 text-[#3A125E] font-extrabold flex items-center justify-center gap-2 hover:bg-[#3A125E]/10 transition-all text-sm">
                    📱 Switch to Mobile View
                  </button>
                </div>
              )}
            </aside>
          )}

          <div className={\`flex-1 flex flex-col relative h-[100dvh] overflow-hidden \${viewMode === 'desktop' ? 'bg-gray-50' : 'bg-gray-100'}\`}>
            <div className={\`w-full mx-auto flex flex-col h-full relative \${viewMode === 'desktop' ? 'max-w-[720px] bg-white border-x border-gray-200 shadow-sm' : ''}\`}>`;

    content = content.replace(targetStr, replacementStr);
} else {
    console.log("Could not find wrapper");
}

const navStartStr = `{activeTab !== 'stories' && activeTab !== 'add' && activeTab !== 'messages' && (
        <nav className="absolute bottom-0 left-0 right-0 bg-[#F4ECD8] border-t border-gray-200/50 z-50 shrink-0 flex flex-col pb-[env(safe-area-inset-bottom)]">`;

if (content.includes(navStartStr)) {
    console.log("Found nav!");
    const replacementNav = `{viewMode !== 'desktop' && activeTab !== 'stories' && activeTab !== 'add' && activeTab !== 'messages' && (
        <nav className="absolute bottom-0 left-0 right-0 bg-[#F4ECD8] border-t border-gray-200/50 z-50 shrink-0 flex flex-col pb-[env(safe-area-inset-bottom)]">`;
    content = content.replace(navStartStr, replacementNav);
} else {
    console.log("Could not find nav");
}

const logoStr = `<div className="flex items-center cursor-pointer select-none" onClick={() => setActiveTab('home')}>
              <img src={seenlyLogo}`;

if (content.includes(logoStr)) {
    console.log("Found logo!");
    content = content.replace(logoStr, `<div className={\`flex items-center cursor-pointer select-none \${viewMode === 'desktop' ? 'md:hidden' : ''}\`} onClick={() => setActiveTab('home')}>\n              <img src={seenlyLogo}`);
}

const modalStr = `{/* Edit Profile Modal */}`;
if (content.includes(modalStr)) {
    console.log("Found modal string");
    content = content.replace(modalStr, "            </div>\n          </div>\n\n      {/* Edit Profile Modal */}");
}

fs.writeFileSync(file, content);
console.log("Success!");
