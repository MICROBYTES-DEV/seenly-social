const fs = require('fs');
const file = 'src/components/PixelPerfectSocialApp.jsx';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

// The closing div of the flex-1 feed container is right before {/* Edit Profile Modal */}
// Currently it is:
//             </div>
//           </div>
// 
//       {/* Edit Profile Modal */}

const rightSidebarCode = `
            {/* RIGHT SIDEBAR (SUGGESTIONS & TRENDING) */}
            {viewMode === 'desktop' && activeTab === 'home' && (
              <aside className="hidden xl:flex flex-col w-[350px] shrink-0 h-[100dvh] overflow-y-auto px-6 py-8 border-l border-gray-200/60 bg-[#FAFAFA]">
                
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
            )}
`;

const targetStr = `            </div>
          </div>

      {/* Edit Profile Modal */}`;

const replaceStr = `            </div>
${rightSidebarCode}
          </div>

      {/* Edit Profile Modal */}`;

if (content.includes(targetStr)) {
    content = content.replace(targetStr, replaceStr);
    console.log("Successfully injected Right Sidebar!");
} else {
    console.error("Target not found!");
}

fs.writeFileSync(file, content);
