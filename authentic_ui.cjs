const fs = require('fs');
const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace the App Root to use Seenly's authentic off-white background
const oldRoot = `<div className={\`relative w-full mx-auto h-[100dvh] flex \${viewMode === 'desktop' ? 'flex-row w-[100dvw] bg-gradient-to-br from-[#f8f7fa] via-[#f0eff5] to-[#e8e6ef]' : 'flex-col md:max-w-[420px] bg-gray-100'} overflow-hidden font-sans md:shadow-2xl md:border-x md:border-gray-200 overscroll-none overscroll-y-none\`}>`;
const newRoot = `<div className={\`relative w-full mx-auto h-[100dvh] flex \${viewMode === 'desktop' ? 'flex-row w-[100dvw] bg-[#FAF7EE]' : 'flex-col md:max-w-[420px] bg-gray-100'} overflow-hidden font-sans md:shadow-2xl md:border-x md:border-gray-200 overscroll-none overscroll-y-none\`}>`;
content = content.replace(oldRoot, newRoot);


// 2. Replace the entire Left Sidebar
const oldLeftSidebar = `          {/* DESKTOP SIDEBAR */}
          {viewMode === 'desktop' && activeTab !== 'stories' && activeTab !== 'messages' && (
            <aside className="w-[300px] border-r border-white/40 flex flex-col shrink-0 bg-white/70 backdrop-blur-2xl h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)] shadow-lg z-50 relative">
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
          )}`;

const newLeftSidebar = `          {/* DESKTOP SIDEBAR - AUTHENTIC SEENLY DESIGN */}
          {viewMode === 'desktop' && activeTab !== 'stories' && activeTab !== 'messages' && (
            <aside className="w-[280px] border-r border-[#2B2315]/10 flex flex-col shrink-0 bg-[#FAF7EE] h-[100dvh] overflow-y-auto hidden md:flex pb-[env(safe-area-inset-bottom)] z-50">
              <div className="pl-8 pt-8 pb-6 cursor-pointer" onClick={() => setActiveTab('home')}>
                <img src={seenlyLogo} alt="Seen.Ly Logo" className="h-[36px] object-contain mix-blend-multiply" draggable="false" />
              </div>
              
              <nav className="flex flex-col gap-1 px-4 flex-1 mt-2">
                <button onClick={() => { setSelectedProfileId(null); setActiveTab('home'); }} className={\`flex items-center gap-4 px-4 py-3 rounded-full transition-all \${activeTab === 'home' ? 'font-black text-[#3A125E]' : 'font-bold text-[#3A125E]/70 hover:bg-[#3A125E]/5'}\`}>
                  <Home size={26} strokeWidth={activeTab === 'home' ? 2.5 : 2} /> <span className="text-[19px]">Home</span>
                </button>
                <button onClick={() => { setViewingMedia('reel'); setActiveStoryIndex(0); setActiveTab('stories'); }} className={\`flex items-center gap-4 px-4 py-3 rounded-full transition-all \${activeTab === 'stories' ? 'font-black text-[#3A125E]' : 'font-bold text-[#3A125E]/70 hover:bg-[#3A125E]/5'}\`}>
                  <Film size={26} strokeWidth={activeTab === 'stories' ? 2.5 : 2} /> <span className="text-[19px]">Clips</span>
                </button>
                <button onClick={() => requireValidProfile(() => setActiveTab('add'))} className={\`flex items-center gap-4 px-4 py-3 rounded-full transition-all \${activeTab === 'add' ? 'font-black text-[#3A125E]' : 'font-bold text-[#3A125E]/70 hover:bg-[#3A125E]/5'}\`}>
                  <PlusSquare size={26} strokeWidth={activeTab === 'add' ? 2.5 : 2} /> <span className="text-[19px]">Create</span>
                </button>
                <button onClick={() => setActiveTab('search')} className={\`flex items-center gap-4 px-4 py-3 rounded-full transition-all \${activeTab === 'search' ? 'font-black text-[#3A125E]' : 'font-bold text-[#3A125E]/70 hover:bg-[#3A125E]/5'}\`}>
                  <Search size={26} strokeWidth={activeTab === 'search' ? 2.5 : 2} /> <span className="text-[19px]">Discover</span>
                </button>
                <button onClick={() => { setSelectedProfileId(null); setActiveTab('profile'); }} className={\`flex items-center gap-4 px-4 py-3 rounded-full transition-all \${activeTab === 'profile' ? 'font-black text-[#3A125E]' : 'font-bold text-[#3A125E]/70 hover:bg-[#3A125E]/5'}\`}>
                  <User size={26} strokeWidth={activeTab === 'profile' ? 2.5 : 2} /> <span className="text-[19px]">Profile</span>
                </button>
                
                <button onClick={() => requireValidProfile(() => setActiveTab('messages'))} className={\`flex items-center gap-4 px-4 py-3 rounded-full transition-all \${activeTab === 'messages' ? 'font-black text-[#3A125E]' : 'font-bold text-[#3A125E]/70 hover:bg-[#3A125E]/5'}\`}>
                  <div className="relative">
                    <MessageSquare size={26} strokeWidth={activeTab === 'messages' ? 2.5 : 2} />
                    <span className="absolute -top-1 -right-1.5 bg-[#FFD700] text-[#3A125E] text-[10px] font-extrabold w-4.5 h-4.5 rounded-full flex items-center justify-center border border-[#FAF7EE]">1</span>
                  </div>
                  <span className="text-[19px]">Messages</span>
                </button>
              </nav>
              
              {setViewMode && (
                <div className="p-6">
                  <button onClick={() => setViewMode('phone')} className="w-full py-3.5 rounded-full bg-[#3A125E]/5 text-[#3A125E] font-bold flex items-center justify-center gap-2 hover:bg-[#3A125E]/10 transition-all text-[15px]">
                    📱 Switch to Mobile View
                  </button>
                </div>
              )}
            </aside>
          )}`;

content = content.replace(oldLeftSidebar, newLeftSidebar);

// 3. Update the Center Feed to be more native
const oldFeedWrapper = `<div className={\`flex-1 flex flex-col relative h-[100dvh] overflow-hidden \${viewMode === 'desktop' ? 'bg-[#FAFAFA]' : 'bg-gray-100'}\`}>
            <div className={\`w-full mx-auto flex flex-col h-full relative \${viewMode === 'desktop' ? 'max-w-[720px] bg-white/90 backdrop-blur-md border-x border-white/60 shadow-[0_8px_32px_rgba(0,0,0,0.04)]' : ''}\`}>`;

const newFeedWrapper = `<div className={\`flex-1 flex flex-col relative h-[100dvh] overflow-hidden \${viewMode === 'desktop' ? 'bg-[#FAF7EE]' : 'bg-gray-100'}\`}>
            <div className={\`w-full mx-auto flex flex-col h-full relative \${viewMode === 'desktop' ? 'max-w-[600px] bg-[#FAF7EE] border-x border-[#2B2315]/10' : ''}\`}>`;
content = content.replace(oldFeedWrapper, newFeedWrapper);


// 4. Completely replace the Right Sidebar with a highly polished authentic version
const oldRightSidebar = `            {/* RIGHT SIDEBAR (SUGGESTIONS & TRENDING) */}
            {viewMode === 'desktop' && activeTab === 'home' && (
              <aside className="hidden xl:flex flex-col w-[350px] shrink-0 h-[100dvh] overflow-y-auto px-6 py-8 border-l border-white/40 bg-white/40 backdrop-blur-xl">
                
                {/* Search Bar in Right Sidebar */}
                <div className="relative mb-8 group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search size={18} className="text-gray-400 group-focus-within:text-[#3A125E] transition-colors" />
                  </div>
                  <input 
                    type="text" 
                    placeholder="Search Seen.Ly..." 
                    className="w-full bg-white border border-gray-200/80 rounded-full py-3.5 pl-11 pr-4 text-sm font-medium text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#3A125E]/20 focus:border-[#3A125E]/40 transition-all shadow-sm"
                  />
                </div>

                {/* Trending Section */}
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 mb-6">
                  <h3 className="font-extrabold text-lg text-gray-900 mb-4 px-1">Trending for you</h3>
                  
                  {[
                    { tag: '#DanceTrends', posts: '12.4K', category: 'Entertainment' },
                    { tag: '#ViralChoreo', posts: '8.2K', category: 'Dance' },
                    { tag: '#ReactJS', posts: '5.1K', category: 'Technology' },
                    { tag: '#HipHopWeekly', posts: '15.9K', category: 'Music' }
                  ].map((trend, i) => (
                    <div key={i} className="flex flex-col gap-0.5 py-3 px-2 hover:bg-gray-50 rounded-xl cursor-pointer transition-colors">
                      <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{trend.category}</span>
                      <span className="font-bold text-gray-900">{trend.tag}</span>
                      <span className="text-xs text-gray-500">{trend.posts} posts</span>
                    </div>
                  ))}
                  
                  <button className="w-full text-left px-2 pt-4 pb-1 text-[#3A125E] font-bold text-sm hover:underline">
                    Show more
                  </button>
                </div>

                {/* Suggested Users */}
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5">
                  <h3 className="font-extrabold text-lg text-gray-900 mb-4 px-1">Who to follow</h3>
                  
                  {allUsers && allUsers.slice(0, 3).map((u, i) => (
                    <div key={i} className="flex items-center justify-between py-3 px-1">
                      <div className="flex items-center gap-3">
                        <img src={getRefinedAvatar(u.name, u.avatar_url)} alt={u.name} className="w-10 h-10 rounded-full object-cover border border-gray-100" />
                        <div className="flex flex-col">
                          <span className="font-bold text-sm text-gray-900 line-clamp-1">{u.name}</span>
                          <span className="text-xs text-gray-500">@{u.username}</span>
                        </div>
                      </div>
                      <button className="bg-black hover:bg-gray-800 text-white text-xs font-bold py-1.5 px-4 rounded-full transition-colors">
                        Follow
                      </button>
                    </div>
                  ))}
                </div>

                {/* Footer Links */}
                <div className="flex flex-wrap gap-x-3 gap-y-1 mt-6 px-2 text-[11px] text-gray-400 font-medium">
                  <a href="#" className="hover:underline">Terms of Service</a>
                  <a href="#" className="hover:underline">Privacy Policy</a>
                  <a href="#" className="hover:underline">Cookie Policy</a>
                  <a href="#" className="hover:underline">Accessibility</a>
                  <a href="#" className="hover:underline">Ads info</a>
                  <span>© 2026 Microbytes Inc.</span>
                </div>
              </aside>
            )}`;

const newRightSidebar = `            {/* RIGHT SIDEBAR (AUTHENTIC SUGGESTIONS) */}
            {viewMode === 'desktop' && activeTab === 'home' && (
              <aside className="hidden xl:flex flex-col w-[350px] shrink-0 h-[100dvh] overflow-y-auto px-6 py-6 border-l border-[#2B2315]/10 bg-[#FAF7EE]">
                
                {/* Search Bar */}
                <div className="relative mb-6 group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search size={18} className="text-[#3A125E]/40 group-focus-within:text-[#3A125E] transition-colors" />
                  </div>
                  <input 
                    type="text" 
                    placeholder="Search Seen.Ly..." 
                    className="w-full bg-[#3A125E]/5 border border-transparent rounded-full py-3.5 pl-11 pr-4 text-[15px] font-medium text-[#3A125E] placeholder-[#3A125E]/50 focus:outline-none focus:bg-white focus:border-[#3A125E]/20 focus:ring-1 focus:ring-[#3A125E]/20 transition-all"
                  />
                </div>

                {/* Suggested Creators (Real Data mapped to pristine UI) */}
                <div className="bg-white rounded-3xl border border-[#2B2315]/10 p-5 mt-2">
                  <h3 className="font-black text-[18px] text-[#3A125E] mb-4 px-1">Suggested Creators</h3>
                  
                  {allUsers && allUsers.slice(0, 5).map((u, i) => (
                    <div key={i} className="flex items-center justify-between py-3 px-1 hover:bg-[#3A125E]/5 -mx-2 px-3 rounded-2xl cursor-pointer transition-colors">
                      <div className="flex items-center gap-3">
                        <img src={getRefinedAvatar(u.name, u.avatar_url)} alt={u.name} className="w-11 h-11 rounded-full object-cover border border-[#2B2315]/5" />
                        <div className="flex flex-col">
                          <span className="font-bold text-[15px] text-[#3A125E] line-clamp-1">{u.name}</span>
                          <span className="text-[13px] text-[#3A125E]/60">@{u.username}</span>
                        </div>
                      </div>
                      <button className="bg-[#3A125E] hover:bg-[#2A0D45] text-[#FAF7EE] text-[13px] font-bold py-1.5 px-4 rounded-full transition-colors">
                        Follow
                      </button>
                    </div>
                  ))}
                  
                  <button className="w-full text-left px-2 pt-4 pb-1 text-[#3A125E] font-bold text-[14px] hover:underline">
                    Show more
                  </button>
                </div>

                {/* Footer Links */}
                <div className="flex flex-wrap gap-x-3 gap-y-1 mt-6 px-2 text-[12px] text-[#3A125E]/40 font-semibold">
                  <a href="#" className="hover:underline">Terms</a>
                  <a href="#" className="hover:underline">Privacy Policy</a>
                  <a href="#" className="hover:underline">Cookie Policy</a>
                  <a href="#" className="hover:underline">Accessibility</a>
                  <span>© 2026 Microbytes Inc.</span>
                </div>
              </aside>
            )}`;

content = content.replace(oldRightSidebar, newRightSidebar);

fs.writeFileSync(file, content);
console.log("Completely refactored Desktop PC UI to Authentic Seenly Vibe!");
