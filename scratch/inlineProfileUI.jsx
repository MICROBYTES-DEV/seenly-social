          ) : (
            <div className="p-4 pb-24 flex flex-col gap-5 animate-in fade-in duration-200">
            
            {/* Unified Creator Identity Card */}
            <div className="bg-white rounded-[24px] p-5 shadow-[0_8px_30px_rgba(58,18,94,0.02)] border border-[#3A125E]/15 overflow-hidden text-[#2B2315] relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/[0.02] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
              
              <div className="flex gap-4 relative z-10 items-start">
                <div className="flex flex-col items-center gap-2.5 shrink-0 pt-1 w-[94px]">
                  {/* Glowing Avatar */}
                  <div className="w-[84px] h-[84px] rounded-[24px] p-[2.5px] bg-gradient-to-tr from-[#9B51E0] via-[#D4AF37] to-[#00FFFF] shadow-[0_8px_20px_rgba(58,18,94,0.12)] shrink-0 flex items-center justify-center relative overflow-hidden group">
                    <div className="w-full h-full rounded-[21px] overflow-hidden bg-white">
                      <img 
                        src={getRefinedAvatar(adminData?.name || adminData?.username || 'Admin', adminData?.avatar_url)} 
                        alt="Profile Avatar" 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  </div>
                  
                  {/* Username Badge under Avatar */}
                  <div className="bg-[#3A125E]/5 px-2 py-1.5 rounded-[12px] border border-[#3A125E]/10 flex items-center justify-center shadow-sm w-full">
                    <span className="text-[#3A125E]/80 font-black text-[11px] lowercase break-all text-center leading-tight">
                      @{adminData?.username || adminData?.email?.split('@')[0] || 'username'}
                    </span>
                  </div>
                </div>
                
                <div className="flex flex-col justify-start flex-1 min-w-0 pt-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-[17px] font-black text-black leading-tight">
                      {adminData?.name || 'Creator'}
                    </h2>
                    {(adminData?.is_verified || adminData?.badge_type) && (
                      <VerifiedBadge 
                        type={adminData?.badge_type || 'blue'}
                        size={16} 
                        className="shrink-0" 
                      />
                    )}
                  </div>
                  
                  <p className="text-[#3A125E]/60 font-extrabold text-[10px] uppercase tracking-wider mt-1">
                    {adminData?.role ? adminData.role : ''}
                  </p>
                  
                  {/* Expandable Bio block */}
                  {adminData?.bio && (
                    <div className="mt-2.5 relative">
                      <p 
                        onClick={() => setIsBioExpanded(!isBioExpanded)}
                        className={`text-[#2B2315]/85 text-[11.5px] font-medium leading-relaxed italic cursor-pointer transition-all duration-300 ${isBioExpanded ? '' : 'line-clamp-2'}`}
                      >
                        "{adminData.bio}"
                      </p>
                      {!isBioExpanded && adminData.bio.length > 80 && (
                        <button 
                          onClick={() => setIsBioExpanded(true)}
                          className="text-[#9B51E0] text-[9.5px] font-bold hover:underline mt-0.5"
                        >
                          Show more
                        </button>
                      )}
                    </div>
                  )}

                  {/* Tags block */}
                  {adminData?.tags && adminData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {adminData.tags.map((tag, idx) => (
                        <span key={idx} className="px-1.5 py-0.5 bg-[#3A125E]/5 text-[#3A125E] text-[8.5px] font-bold rounded uppercase tracking-wider border border-[#3A125E]/10">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {/* Stats Row inline */}
                  <div className="flex gap-4 mt-3 pt-3 border-t border-[#3A125E]/10">
                    <div className="flex flex-col">
                      <span className="text-[12px] font-black text-[#3A125E]">
                        {(allReelsFull.filter(r => String(r.creator_id) === String(adminId) || r.creator_name === adminData?.name)).length}
                      </span>
                      <span className="text-[8.5px] font-bold text-gray-400 uppercase tracking-wider">Clips</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[12px] font-black text-[#3A125E]">{adminData?.followers || 0}</span>
                      <span className="text-[8.5px] font-bold text-gray-400 uppercase tracking-wider">Followers</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[12px] font-black text-[#3A125E]">{adminData?.following || 0}</span>
                      <span className="text-[8.5px] font-bold text-gray-400 uppercase tracking-wider">Following</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status tag */}
              <div className="mt-4 pt-3 border-t border-[#3A125E]/10 flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-[8.5px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Active Creator
                </div>
                <span className="text-[9px] font-bold text-gray-400 uppercase">📅 Joined 4/18/2026</span>
              </div>
            </div>

            {/* Quick Actions Row */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <button 
                onClick={() => setActiveTab('add')}
                className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#3A125E] text-white text-[10px] font-black uppercase tracking-wider shadow-[0_4px_12px_rgba(58,18,94,0.15)] cursor-pointer hover:bg-[#3A125E]/90 transition-all"
              >
                <Play size={12} fill="white" />
                New Routine
              </button>
              <button 
                onClick={openEditProfileModal}
                className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-white border border-[#3A125E]/15 text-[#3A125E] text-[10px] font-black uppercase tracking-wider cursor-pointer hover:bg-gray-50 transition-all"
              >
                <UserCog size={12} />
                Edit Profile
              </button>
              <button 
                onClick={() => setShowSettingsModal(true)}
                className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-white border border-[#3A125E]/15 text-[#3A125E] text-[10px] font-black uppercase tracking-wider cursor-pointer hover:bg-gray-50 transition-all"
              >
                <Settings size={12} />
                Settings
              </button>
            </div>

            {/* Content Tabs Navigation */}
            <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgba(58,18,94,0.02)] border border-[#3A125E]/15 flex flex-col overflow-hidden">
              <div className="flex border-b border-gray-100 shrink-0 bg-gray-50/50">
                <button 
                  onClick={() => setProfileActiveTab('grid')}
                  className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer ${profileActiveTab === 'grid' ? 'text-[#3A125E] border-b-3 border-[#3A125E]' : 'text-gray-400'}`}
                >
                  My Clips Grid
                </button>
                <button 
                  onClick={() => setProfileActiveTab('list')}
                  className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer ${profileActiveTab === 'list' ? 'text-[#3A125E] border-b-3 border-[#3A125E]' : 'text-gray-400'}`}
                >
                  Connections List
                </button>
                <button 
                  onClick={() => setProfileActiveTab('similar')}
                  className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer ${profileActiveTab === 'similar' ? 'text-[#3A125E] border-b-3 border-[#3A125E]' : 'text-gray-400'}`}
                >
                  Tag Connections
                </button>
              </div>

              <div className="p-3">
                {profileActiveTab === 'grid' ? (
                  /* Professional Full Width Clips Grid */
                  <div className="grid grid-cols-3 gap-2">
                    {(() => {
                      const myReels = allReelsFull.filter(r => String(r.creator_id) === String(adminId) || r.creator_name === adminData?.name);
                      return myReels.length > 0 ? (
                        myReels.map((item, idx) => (
                          <div 
                            key={item.id || idx} 
                            className="aspect-[3/4] bg-slate-900 rounded-lg overflow-hidden relative cursor-pointer group shadow-sm"
                            onClick={() => {
                              setViewingMedia('reel');
                              setActiveStoryIndex(idx);
                              setActiveTab('stories');
                            }}
                          >
                            {item.cover_image_url ? (
                              <img src={resolveMediaUrl(item.cover_image_url)} alt="Thumbnail" className="w-full h-full object-cover" />
                            ) : item.video_url ? (
                              <video 
                                src={resolveMediaUrl(item.video_url)} 
                                className="w-full h-full object-cover" 
                                preload="metadata"
                                playsInline
                                muted
                              />
                            ) : (
                              <div className="w-full h-full bg-[#3A125E]/20 flex items-center justify-center">
                                <Music size={14} className="text-white/20" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black/10 z-5"></div>
                            <div className="absolute inset-0 flex items-center justify-center z-10">
                              <div className="w-6.5 h-6.5 rounded-full bg-black/30 border border-white/40 backdrop-blur-xs flex items-center justify-center text-white/95 group-hover:scale-105 transition-transform duration-200">
                                <Play size={10} fill="white" className="ml-0.5" />
                              </div>
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 p-1.5 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col z-10 leading-tight">
                              <span className="text-white/70 text-[6.5px] uppercase font-semibold">Views</span>
                              <span className="text-white text-[9px] font-black">{item.views ? (item.views > 999 ? (item.views/1000).toFixed(1) + 'k' : item.views) : '0'}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-3 text-center py-8 text-gray-400 font-bold uppercase text-[10px]">No clips uploaded yet</div>
                      );
                    })()}
                  </div>
                ) : profileActiveTab === 'list' ? (
                  /* Connections List View (Followers & Following split inside) */
                  <div className="flex gap-4">
                    {/* Followers Column */}
                    <div className="flex-1 flex flex-col gap-2">
                      <h4 className="text-[#3A125E] font-black text-[9.5px] uppercase tracking-wider pb-1 border-b border-gray-100">Followers</h4>
                      {adminData?.followers_list && adminData.followers_list.length > 0 ? (
                        adminData.followers_list.map((f, i) => (
                          <div key={i} className="flex items-center gap-2 py-1.5">
                            <div className="w-[30px] h-[30px] rounded-full overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                              <img src={getRefinedAvatar(f.name || f.handle || 'User', f.avatar_url)} alt="avatar" className="w-full h-full object-cover" />
                            </div>
                            <div className="flex flex-col min-w-0 flex-1 leading-none">
                              <span className="text-[#3A125E] font-black text-[10px] truncate">@{f.username || f.handle || 'user'}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-[9px] text-gray-400 font-bold uppercase py-4 text-center">No followers</div>
                      )}
                    </div>

                    {/* Following Column */}
                    <div className="flex-1 flex flex-col gap-2 border-l border-gray-100 pl-4">
                      <h4 className="text-[#3A125E] font-black text-[9.5px] uppercase tracking-wider pb-1 border-b border-gray-100">Following</h4>
                      {adminData?.following_list && adminData.following_list.length > 0 ? (
                        adminData.following_list.map((f, i) => (
                          <div key={i} className="flex items-center gap-2 py-1.5">
                            <div className="w-[30px] h-[30px] rounded-full overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                              <img src={getRefinedAvatar(f.name || f.handle || 'User', f.avatar_url)} alt="avatar" className="w-full h-full object-cover" />
                            </div>
                            <div className="flex flex-col min-w-0 flex-1 leading-none">
                              <span className="text-[#3A125E] font-black text-[10px] truncate">@{f.username || f.handle || 'user'}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-[9px] text-gray-400 font-bold uppercase py-4 text-center">Not following</div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Similar Creators Tab */
                  <div className="flex flex-col gap-2">
                    <h4 className="text-[#3A125E] font-black text-[9.5px] uppercase tracking-wider pb-1 border-b border-gray-100">Suggested by Tags</h4>
                    {(() => {
                      if (!adminData?.tags || adminData.tags.length === 0) {
                        return <div className="text-[9px] text-gray-400 font-bold uppercase py-4 text-center">Add tags to your profile to see similar creators.</div>;
                      }
                      const similar = allUsers.filter(u => u.id !== adminId && u._id !== adminId && u.tags && u.tags.some(t => adminData.tags.includes(t)));
                      if (similar.length === 0) {
                         return <div className="text-[9px] text-gray-400 font-bold uppercase py-4 text-center">No similar creators found yet.</div>;
                      }
                      return similar.map((u, i) => (
                        <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                          <div className="w-[40px] h-[40px] rounded-full overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                            <img src={getRefinedAvatar(u.name || u.username || 'User', u.avatar_url)} alt="avatar" className="w-full h-full object-cover" />
                          </div>
                          <div className="flex flex-col min-w-0 flex-1 leading-none">
                            <span className="text-[#3A125E] font-black text-[12px] truncate">{u.name || u.username || 'Creator'}</span>
                            <span className="text-gray-400 font-bold text-[9px] truncate mt-1">
                              Matches: {u.tags.filter(t => adminData.tags.includes(t)).join(', ')}
                            </span>
                          </div>
                          <button className="px-3 py-1.5 bg-[#3A125E]/5 text-[#3A125E] rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-[#3A125E]/10 transition-colors cursor-pointer">
                            Follow
                          </button>
                        </div>
                      ));
                    })()}
                  </div>
                )}
              </div>
            </div>
          </div>
          )
        )}