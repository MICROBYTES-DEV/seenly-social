import React, { useState } from 'react';
import { Play, UserCog, Settings, Music, Image as ImageIcon, Video, MoreHorizontal, MessageCircle, Heart, Share2 } from 'lucide-react';
import { VerifiedBadge } from './VerifiedBadge'; // Assuming it's in the same directory, if not we will fix imports
import PostCaption from './PostCaption';

const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `https://seenly-go-engine.onrender.com${url.startsWith('/') ? '' : '/'}${url}`;
};

export default function ProfileDashboard({
  profileToShow,
  adminId,
  adminData,
  allReelsFull,
  feed,
  allUsers,
  setActiveTab,
  setViewingMedia,
  setActiveStoryIndex,
  openEditProfileModal,
  setShowSettingsModal
}) {
  const [profileActiveTab, setProfileActiveTab] = useState('posts'); // 'posts', 'grid', 'list', 'similar'
  const [isBioExpanded, setIsBioExpanded] = useState(false);

  // Helper for rendering Avatar
  const getRefinedAvatar = (nameOrHandle, avatarUrl) => {
    const REAL_ADMIN_AVATAR = 'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png';
    const cleanNameStr = String(nameOrHandle || '').toLowerCase().trim();
    if (avatarUrl && typeof avatarUrl === 'string' && avatarUrl.includes('photo-1500648767791')) {
      return REAL_ADMIN_AVATAR;
    }
    if (cleanNameStr.includes('preetam') || cleanNameStr.includes('seenly') || cleanNameStr.includes('vipno') || cleanNameStr.includes('admin') || cleanNameStr.includes('vidrohi')) {
      return REAL_ADMIN_AVATAR;
    }
    if (avatarUrl && typeof avatarUrl === 'string' && avatarUrl.trim() !== '' && 
        !avatarUrl.includes('placeholder') && avatarUrl !== 'null' && avatarUrl !== 'undefined') {
      return resolveMediaUrl(avatarUrl);
    }
    let cleanName = String(nameOrHandle || '').trim();
    if (cleanName.startsWith('+')) {
      cleanName = cleanName.replace(/^\+/, '');
    }
    if (/^\d+$/.test(cleanName) || cleanName.length === 0) {
      cleanName = 'User';
    } else {
      cleanName = nameOrHandle;
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName || 'U')}&background=random`;
  };

  const isOwnProfile = !profileToShow || String(profileToShow._id || profileToShow.id) === String(adminId);
  const displayProfile = profileToShow || adminData;

  const myReels = allReelsFull.filter(r => String(r.creator_id) === String(displayProfile?.id || displayProfile?._id) || r.creator_name === displayProfile?.name);
  
  // Filter feed for this user's posts
  const myPosts = feed.filter(p => String(p.author_id) === String(displayProfile?.id || displayProfile?._id));

  // Leather Texture Styles
  const leatherStyle = {
    backgroundColor: '#1b3b2c',
    backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100' height='100' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E"), linear-gradient(135deg, #1f4734 0%, #11261c 100%)`,
    backgroundBlendMode: 'overlay, normal',
    boxShadow: 'inset 0 0 40px rgba(0,0,0,0.5)',
  };

  const stitchesStyle = {
    border: '1.5px dashed rgba(200, 180, 140, 0.4)',
    borderRadius: '24px',
    margin: '8px',
  };

  const embossedButtonStyle = {
    background: 'linear-gradient(145deg, #224d38, #1c412f)',
    boxShadow: '4px 4px 8px rgba(0,0,0,0.3), -2px -2px 6px rgba(255,255,255,0.05), inset 1px 1px 2px rgba(255,255,255,0.1)',
    border: '1px solid #163626'
  };

  const debossedContainerStyle = {
    background: '#153023',
    boxShadow: 'inset 4px 4px 10px rgba(0,0,0,0.4), inset -2px -2px 6px rgba(255,255,255,0.02)',
    border: '1px solid rgba(255,255,255,0.05)'
  };

  const polaroidStyle = {
    background: '#fdfbf7', // slight off-white paper
    padding: '12px 12px 36px 12px',
    boxShadow: '2px 8px 20px rgba(0,0,0,0.4), inset 0 0 10px rgba(0,0,0,0.02)',
    borderRadius: '4px',
    position: 'relative'
  };

  return (
    <div className="w-full h-full overflow-y-auto pb-24" style={leatherStyle}>
      <div style={stitchesStyle} className="p-4 min-h-full flex flex-col gap-6">
        
        {/* Profile ID Card (Wallet Window Concept) */}
        <div style={debossedContainerStyle} className="rounded-2xl p-4 relative overflow-hidden">
          {/* Inner plastic reflection */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none transform -skew-x-12 translate-x-4"></div>
          
          <div className="flex gap-4 relative z-10 items-start">
            <div className="flex flex-col items-center gap-2.5 shrink-0 w-[94px]">
              {/* Photo stuck in wallet slot */}
              <div className="w-[84px] h-[84px] p-1 bg-[#fdfbf7] shadow-md transform -rotate-2">
                <div className="w-full h-full bg-gray-200 overflow-hidden border border-gray-300/50">
                  <img 
                    src={getRefinedAvatar(displayProfile?.name || displayProfile?.username || 'User', displayProfile?.avatar_url)} 
                    alt="Profile Avatar" 
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              
              {/* Embossed Nameplate */}
              <div className="bg-[#11261c] px-3 py-1.5 rounded-md border-b border-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] w-full text-center">
                <span className="text-[#c8b48c] font-mono text-[10px] tracking-widest uppercase">
                  @{displayProfile?.username || displayProfile?.email?.split('@')[0] || 'username'}
                </span>
              </div>
            </div>
            
            <div className="flex flex-col justify-start flex-1 min-w-0 pt-1">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[19px] font-serif font-bold text-[#f5ebd8] leading-tight drop-shadow-md">
                  {displayProfile?.name || 'Creator'}
                </h2>
                {(displayProfile?.is_verified || displayProfile?.badge_type) && (
                  <VerifiedBadge 
                    type={displayProfile?.badge_type || 'blue'}
                    size={18} 
                    className="shrink-0 drop-shadow-sm" 
                  />
                )}
              </div>
              
              <p className="text-[#a0c2af] font-mono text-[9px] uppercase tracking-wider mt-1.5 opacity-80">
                ID: {displayProfile?.id || displayProfile?._id || '000-XXX'}
              </p>
              
              {displayProfile?.bio && (
                <div className="mt-3 relative bg-[#1f4734]/40 p-2 rounded-lg border border-black/20 shadow-inner">
                  <p 
                    onClick={() => setIsBioExpanded(!isBioExpanded)}
                    className={`text-[#dbeade] text-[12px] font-sans leading-relaxed cursor-pointer transition-all duration-300 ${isBioExpanded ? '' : 'line-clamp-2'}`}
                  >
                    {displayProfile.bio}
                  </p>
                </div>
              )}

              {/* Gold/Brass Tags */}
              {displayProfile?.tags && displayProfile.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {displayProfile.tags.map((tag, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-gradient-to-b from-[#d4af37] to-[#aa8022] text-[#2b1f06] text-[9px] font-bold rounded shadow-sm border border-[#fff]/30 uppercase tracking-wider">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Stats embossed row */}
          <div className="flex gap-4 mt-5 pt-4 border-t border-black/30">
            <div className="flex-1 flex flex-col items-center">
              <span className="text-[14px] font-serif text-[#f5ebd8] drop-shadow">{myPosts.length}</span>
              <span className="text-[9px] font-mono text-[#8fae9b] uppercase tracking-widest mt-1">Posts</span>
            </div>
            <div className="w-px bg-black/30"></div>
            <div className="flex-1 flex flex-col items-center">
              <span className="text-[14px] font-serif text-[#f5ebd8] drop-shadow">{myReels.length}</span>
              <span className="text-[9px] font-mono text-[#8fae9b] uppercase tracking-widest mt-1">Clips</span>
            </div>
            <div className="w-px bg-black/30"></div>
            <div className="flex-1 flex flex-col items-center">
              <span className="text-[14px] font-serif text-[#f5ebd8] drop-shadow">{displayProfile?.followers || 0}</span>
              <span className="text-[9px] font-mono text-[#8fae9b] uppercase tracking-widest mt-1">Followers</span>
            </div>
          </div>
        </div>

        {/* Quick Actions (Leather Embossed Buttons) */}
        {isOwnProfile && (
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <button 
              onClick={() => setActiveTab('add')}
              style={embossedButtonStyle}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
            >
              <Play size={14} fill="#c8b48c" className="text-[#c8b48c]" />
              New
            </button>
            <button 
              onClick={openEditProfileModal}
              style={embossedButtonStyle}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
            >
              <UserCog size={14} className="text-[#c8b48c]" />
              Edit
            </button>
            <button 
              onClick={() => setShowSettingsModal(true)}
              style={embossedButtonStyle}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
            >
              <Settings size={14} className="text-[#c8b48c]" />
              Settings
            </button>
          </div>
        )}

        {/* Folder Tabs Navigation */}
        <div className="mt-2">
          <div className="flex gap-1 px-1">
            {['posts', 'grid', 'list'].map(tab => (
              <button 
                key={tab}
                onClick={() => setProfileActiveTab(tab)}
                style={{
                  ...embossedButtonStyle,
                  background: profileActiveTab === tab ? '#1b3b2c' : embossedButtonStyle.background,
                  boxShadow: profileActiveTab === tab ? 'inset 2px 2px 5px rgba(0,0,0,0.4)' : embossedButtonStyle.boxShadow,
                  borderBottom: profileActiveTab === tab ? 'none' : '1px solid #163626',
                  borderRadius: '12px 12px 0 0',
                }}
                className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider transition-colors z-10 relative ${profileActiveTab === tab ? 'text-[#d4af37]' : 'text-[#8fae9b]'}`}
              >
                {tab === 'posts' ? 'Photos' : tab === 'grid' ? 'Clips' : 'Network'}
              </button>
            ))}
          </div>

          {/* Folder Content Area */}
          <div style={debossedContainerStyle} className="p-4 rounded-b-2xl rounded-tr-2xl relative min-h-[300px]">
            
            {profileActiveTab === 'posts' && (
              <div className="flex flex-col gap-8">
                {myPosts.length > 0 ? myPosts.map((post, idx) => (
                  <div key={post.id || idx} className="relative flex justify-center">
                    {/* Faux Masking Tape */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 bg-white/40 backdrop-blur-sm border border-white/20 rotate-[-2deg] z-20 shadow-sm" style={{mixBlendMode: 'hard-light'}}></div>
                    
                    {/* Polaroid Photo Frame */}
                    <div style={polaroidStyle} className={`w-full max-w-[340px] transform ${idx % 2 === 0 ? 'rotate-1' : '-rotate-1'} transition-transform hover:rotate-0`}>
                      
                      {/* Media Area */}
                      <div className="w-full bg-black aspect-square mb-3 border border-black/10 overflow-hidden flex items-center justify-center relative">
                        {(() => {
                          const mediaUrl = post.video_url || post.cover_image_url || post.image_url;
                          const isVideo = post.video_url || (mediaUrl && (mediaUrl.toLowerCase().endsWith('.mp4') || mediaUrl.toLowerCase().endsWith('.webm') || mediaUrl.toLowerCase().includes('/video')));
                          if (isVideo) {
                            return (
                              <video 
                                src={resolveMediaUrl(mediaUrl)} 
                                className="w-full h-full object-contain"
                                muted loop playsInline autoPlay
                              />
                            );
                          }
                          return (
                            <img 
                              src={resolveMediaUrl(mediaUrl)} 
                              alt="Post" 
                              className="w-full h-full object-cover"
                            />
                          );
                        })()}
                      </div>
                      
                      {/* Caption handwritten style */}
                      <div className="px-2 font-handwriting text-black/80">
                        <PostCaption content={post.content || post.excerpt} />
                      </div>
                      
                      <div className="absolute bottom-3 left-0 w-full px-4 flex justify-between items-center opacity-60">
                         <span className="text-[10px] font-mono font-bold">{new Date(post.published_at || post.created_at || Date.now()).toLocaleDateString()}</span>
                         <div className="flex gap-3">
                           <Heart size={14} className="text-red-500" fill={post.likes > 0 ? 'currentColor' : 'none'} />
                           <MessageCircle size={14} />
                         </div>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-12 text-[#8fae9b] font-mono text-xs uppercase tracking-widest">
                    No photos found in your wallet.
                  </div>
                )}
              </div>
            )}

            {profileActiveTab === 'grid' && (
              <div className="grid grid-cols-3 gap-2">
                {myReels.length > 0 ? myReels.map((item, idx) => (
                  <div 
                    key={item.id || idx} 
                    className="aspect-[3/4] bg-[#0c1a12] rounded-md overflow-hidden relative cursor-pointer shadow-[inset_0_0_10px_rgba(0,0,0,0.8)] border border-white/5"
                    onClick={() => {
                      setViewingMedia('reel');
                      setActiveStoryIndex(idx);
                      setActiveTab('stories');
                    }}
                  >
                    {item.cover_image_url ? (
                      <img src={resolveMediaUrl(item.cover_image_url)} alt="Thumbnail" className="w-full h-full object-cover opacity-90" />
                    ) : item.video_url ? (
                      <video 
                        src={resolveMediaUrl(item.video_url)} 
                        className="w-full h-full object-cover opacity-90" 
                        preload="metadata"
                        muted playsInline
                      />
                    ) : (
                      <div className="w-full h-full bg-black/40 flex items-center justify-center">
                        <Video size={14} className="text-[#8fae9b]/40" />
                      </div>
                    )}
                    <div className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/60 rounded text-white text-[8px] font-mono font-bold backdrop-blur-sm border border-white/10">
                      {item.views > 999 ? (item.views/1000).toFixed(1) + 'k' : (item.views || 0)}
                    </div>
                  </div>
                )) : (
                   <div className="col-span-3 text-center py-12 text-[#8fae9b] font-mono text-xs uppercase tracking-widest">
                     No video clips stored here.
                   </div>
                )}
              </div>
            )}

            {profileActiveTab === 'list' && (
              <div className="flex gap-4">
                <div className="flex-1 flex flex-col gap-2">
                  <h4 className="text-[#d4af37] font-serif text-[11px] uppercase tracking-widest pb-1 border-b border-black/30 text-center shadow-sm">Followers</h4>
                  {displayProfile?.followers_list && displayProfile.followers_list.length > 0 ? (
                    displayProfile.followers_list.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 py-1.5 border-b border-white/5">
                        <div className="w-[28px] h-[28px] rounded-full overflow-hidden bg-[#11261c] shrink-0 border border-black shadow-inner">
                          <img src={getRefinedAvatar(f.name || f.handle || 'User', f.avatar_url)} alt="avatar" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex flex-col min-w-0 flex-1 leading-none">
                          <span className="text-[#f5ebd8] font-bold text-[11px] truncate">@{f.username || f.handle || 'user'}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-[10px] text-[#8fae9b] font-mono uppercase py-4 text-center">Empty</div>
                  )}
                </div>

                <div className="w-px bg-black/30 shadow-[1px_0_0_rgba(255,255,255,0.05)]"></div>

                <div className="flex-1 flex flex-col gap-2">
                  <h4 className="text-[#d4af37] font-serif text-[11px] uppercase tracking-widest pb-1 border-b border-black/30 text-center shadow-sm">Following</h4>
                  {displayProfile?.following_list && displayProfile.following_list.length > 0 ? (
                    displayProfile.following_list.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 py-1.5 border-b border-white/5">
                        <div className="w-[28px] h-[28px] rounded-full overflow-hidden bg-[#11261c] shrink-0 border border-black shadow-inner">
                          <img src={getRefinedAvatar(f.name || f.handle || 'User', f.avatar_url)} alt="avatar" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex flex-col min-w-0 flex-1 leading-none">
                          <span className="text-[#f5ebd8] font-bold text-[11px] truncate">@{f.username || f.handle || 'user'}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-[10px] text-[#8fae9b] font-mono uppercase py-4 text-center">Empty</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
