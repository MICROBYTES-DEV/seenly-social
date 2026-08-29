/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState } from 'react';
import { Play, UserCog, Settings, Music, Image as ImageIcon, Video, MoreHorizontal, MessageCircle, Heart, Share2, RotateCw } from 'lucide-react';
import VerifiedBadge from './VerifiedBadge';
import PostCaption from './PostCaption';
import FullScreenAvatarModal from './FullScreenAvatarModal';
import AdvancedVideoPlayer from './AdvancedVideoPlayer';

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
  setShowSettingsModal,
  onRefreshProfile,
  onMessageUser
}) {
  const [profileActiveTab, setProfileActiveTab] = useState('posts'); // 'posts', 'grid', 'list'
  const [isBioExpanded, setIsBioExpanded] = useState(false);
  const [fullScreenAvatar, setFullScreenAvatar] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      if (onRefreshProfile) {
        await onRefreshProfile();
      }
    } finally {
      setTimeout(() => setIsRefreshing(false), 600);
    }
  };

  // Helper for rendering Avatar
  const getRefinedAvatar = (nameOrHandle, avatarUrl) => {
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

  const myReels = allReelsFull.filter(r => {
    const cId = String(r.creator_id || r.user_id || '').trim();
    const pId = String(displayProfile?.id || displayProfile?._id || '').trim();
    return cId && pId && cId === pId;
  });
  const myPosts = feed.filter(p => {
    const aId = String(p.author_id || '').trim();
    const pId = String(displayProfile?.id || displayProfile?._id || '').trim();
    return aId && pId && aId === pId;
  });

  // --- SKEUOMORPHIC (GREEN PURSE) STYLES ---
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
    position: 'relative',
    margin: '0 auto'
  };

  // ==========================================
  // SKEUOMORPHIC UI (WHEN TAB IS 'posts')
  // ==========================================
  if (profileActiveTab === 'posts') {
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
                      className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => setFullScreenAvatar(getRefinedAvatar(displayProfile?.name || displayProfile?.username || 'User', displayProfile?.avatar_url))}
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
          {isOwnProfile ? (
            <div className="grid grid-cols-4 gap-2 shrink-0">
              <button 
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Refresh Profile & Posts"
                style={embossedButtonStyle}
                className="flex items-center justify-center gap-1.5 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
              >
                <RotateCw size={13} className={`text-[#c8b48c] ${isRefreshing ? 'animate-spin' : ''}`} />
                Sync
              </button>
              <button 
                onClick={() => setActiveTab('add')}
                style={embossedButtonStyle}
                className="flex items-center justify-center gap-1.5 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
              >
                <Play size={13} fill="#c8b48c" className="text-[#c8b48c]" />
                New
              </button>
              <button 
                onClick={openEditProfileModal}
                style={embossedButtonStyle}
                className="flex items-center justify-center gap-1.5 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
              >
                <UserCog size={13} className="text-[#c8b48c]" />
                Edit
              </button>
              <button 
                onClick={() => setShowSettingsModal(true)}
                style={embossedButtonStyle}
                className="flex items-center justify-center gap-1.5 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
              >
                <Settings size={13} className="text-[#c8b48c]" />
                Settings
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 shrink-0">
              <button 
                onClick={() => {
                  if (onMessageUser) {
                    onMessageUser(displayProfile);
                  } else {
                    window.dispatchEvent(new CustomEvent('open-chat-with-user', { detail: displayProfile }));
                    setActiveTab('messages');
                  }
                }}
                style={{
                  ...embossedButtonStyle,
                  background: 'linear-gradient(135deg, #2b0f42 0%, #1a082c 100%)',
                  borderColor: '#4c1d75',
                  boxShadow: '0 4px 12px rgba(58,18,94,0.4), inset 0 1px 0 rgba(255,255,255,0.15)'
                }}
                className="flex items-center justify-center gap-1.5 py-3.5 rounded-xl text-[#f5ebd8] text-[11px] font-extrabold uppercase tracking-wider active:scale-95 transition-transform shadow-lg cursor-pointer"
              >
                <MessageCircle size={14} className="text-[#d4af37]" />
                Message
              </button>
              <button 
                onClick={handleRefresh}
                disabled={isRefreshing}
                style={embossedButtonStyle}
                className="flex items-center justify-center gap-1.5 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
              >
                <RotateCw size={13} className={`text-[#c8b48c] ${isRefreshing ? 'animate-spin' : ''}`} />
                Sync
              </button>
              <button 
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: `${displayProfile.display_name || displayProfile.username} on Seenly`,
                      url: window.location.href
                    }).catch(() => {});
                  } else {
                    navigator.clipboard?.writeText(window.location.href);
                    alert("Profile link copied to clipboard!");
                  }
                }}
                style={embossedButtonStyle}
                className="flex items-center justify-center gap-1.5 py-3.5 rounded-xl text-[#f5ebd8] text-[10px] font-bold uppercase tracking-wider active:scale-95 transition-transform"
              >
                <Share2 size={13} className="text-[#c8b48c]" />
                Share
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
                  className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider transition-colors z-10 relative cursor-pointer ${profileActiveTab === tab ? 'text-[#d4af37]' : 'text-[#8fae9b]'}`}
                >
                  {tab === 'posts' ? 'Posts' : tab === 'grid' ? 'Clips' : 'Network'}
                </button>
              ))}
            </div>

            {/* Folder Content Area (Posts content only) */}
            <div style={debossedContainerStyle} className="p-4 rounded-b-2xl rounded-tr-2xl relative min-h-[300px]">
              <div className="flex flex-col gap-8">
                {myPosts.length > 0 ? myPosts.map((post, idx) => (
                  <div key={post.id || idx} className="relative flex justify-center w-full max-w-[340px] mx-auto">
                    {/* Faux Masking Tape */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 bg-white/40 backdrop-blur-sm border border-white/20 rotate-[-2deg] z-20 shadow-sm" style={{mixBlendMode: 'hard-light'}}></div>
                    
                    {/* Polaroid Photo Frame */}
                    <div style={polaroidStyle} className={`w-full transform ${idx % 2 === 0 ? 'rotate-1' : '-rotate-1'} transition-transform hover:rotate-0`}>
                      
                      {/* Media Area */}
                      <div className="w-full bg-black aspect-square mb-3 border border-black/10 overflow-hidden flex items-center justify-center relative">
                        {(() => {
                          const mediaUrl = post.video_url || post.cover_image_url || post.image_url;
                          const isVideo = post.video_url || (mediaUrl && (mediaUrl.toLowerCase().endsWith('.mp4') || mediaUrl.toLowerCase().endsWith('.webm') || mediaUrl.toLowerCase().includes('/video')));
                          if (isVideo) {
                            return (
                              <AdvancedVideoPlayer 
                                src={resolveMediaUrl(mediaUrl)} 
                                poster={post.cover_image_url || post.image_url ? resolveMediaUrl(post.cover_image_url || post.image_url) : undefined}
                                className="w-full h-full object-contain bg-black" 
                                autoPlay={true} 
                                loop={true} 
                                muted={true} 
                                minimal={true} 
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
                    No posts found.
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    );
  }

  // ==========================================
  // DEFAULT UI (WHEN TAB IS 'grid' or 'list')
  // ==========================================
  return (
    <div className="p-4 pb-24 flex flex-col gap-5 animate-in fade-in duration-200 bg-gray-100">
      
      {/* 1. ORIGINAL UI: Unified Creator Identity Card */}
      <div className="bg-white rounded-[24px] p-5 shadow-[0_8px_30px_rgba(58,18,94,0.02)] border border-[#3A125E]/15 overflow-hidden text-[#2B2315] relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/[0.02] rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
        
        <div className="flex gap-4 relative z-10 items-start">
          <div className="flex flex-col items-center gap-2.5 shrink-0 pt-1 w-[94px]">
            {/* Glowing Avatar */}
            <div className="w-[84px] h-[84px] rounded-[24px] p-[2.5px] bg-gradient-to-tr from-[#9B51E0] via-[#D4AF37] to-[#00FFFF] shadow-[0_8px_20px_rgba(58,18,94,0.12)] shrink-0 flex items-center justify-center relative overflow-hidden group">
              <div className="w-full h-full rounded-[21px] overflow-hidden bg-white">
                <img 
                  src={getRefinedAvatar(displayProfile?.name || displayProfile?.username || 'User', displayProfile?.avatar_url)} 
                  alt="Profile Avatar" 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
                  onClick={() => setFullScreenAvatar(getRefinedAvatar(displayProfile?.name || displayProfile?.username || 'User', displayProfile?.avatar_url))}
                />
              </div>
            </div>
            
            {/* Username Badge under Avatar */}
            <div className="bg-[#3A125E]/5 px-2 py-1.5 rounded-[12px] border border-[#3A125E]/10 flex items-center justify-center shadow-sm w-full">
              <span className="text-[#3A125E]/80 font-black text-[11px] lowercase break-all text-center leading-tight">
                @{displayProfile?.username || displayProfile?.email?.split('@')[0] || 'username'}
              </span>
            </div>
          </div>
          
          <div className="flex flex-col justify-start flex-1 min-w-0 pt-1">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[17px] font-black text-black leading-tight">
                {displayProfile?.name || 'Creator'}
              </h2>
              {(displayProfile?.is_verified || displayProfile?.badge_type) && (
                <VerifiedBadge 
                  type={displayProfile?.badge_type || 'blue'}
                  size={16} 
                  className="shrink-0" 
                />
              )}
            </div>
            
            <p className="text-[#3A125E]/60 font-extrabold text-[10px] uppercase tracking-wider mt-1">
              {displayProfile?.role ? adminData.role : ''}
            </p>
            
            {/* Expandable Bio block */}
            {displayProfile?.bio && (
              <div className="mt-2.5 relative">
                <p 
                  onClick={() => setIsBioExpanded(!isBioExpanded)}
                  className={`text-[#2B2315]/85 text-[11.5px] font-medium leading-relaxed italic cursor-pointer transition-all duration-300 ${isBioExpanded ? '' : 'line-clamp-2'}`}
                >
                  "{displayProfile.bio}"
                </p>
                {!isBioExpanded && displayProfile.bio.length > 80 && (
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
            {displayProfile?.tags && displayProfile.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {displayProfile.tags.map((tag, idx) => (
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
                  {myReels.length}
                </span>
                <span className="text-[8.5px] font-bold text-gray-400 uppercase tracking-wider">Clips</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[12px] font-black text-[#3A125E]">{displayProfile?.followers || 0}</span>
                <span className="text-[8.5px] font-bold text-gray-400 uppercase tracking-wider">Followers</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[12px] font-black text-[#3A125E]">{displayProfile?.following || 0}</span>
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

      {/* 2. ORIGINAL UI: Quick Actions Row */}
      {isOwnProfile && (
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
      )}

      {/* 3. ORIGINAL UI: Content Tabs Navigation */}
      <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgba(58,18,94,0.02)] border border-[#3A125E]/15 flex flex-col overflow-hidden">
        <div className="flex border-b border-gray-100 shrink-0 bg-gray-50/50">
          <button 
            onClick={() => setProfileActiveTab('posts')}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer ${profileActiveTab === 'posts' ? 'text-[#3A125E] border-b-3 border-[#3A125E]' : 'text-gray-400'}`}
          >
            Posts
          </button>
          <button 
            onClick={() => setProfileActiveTab('grid')}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer ${profileActiveTab === 'grid' ? 'text-[#3A125E] border-b-3 border-[#3A125E]' : 'text-gray-400'}`}
          >
            Clips Grid
          </button>
          <button 
            onClick={() => setProfileActiveTab('list')}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer ${profileActiveTab === 'list' ? 'text-[#3A125E] border-b-3 border-[#3A125E]' : 'text-gray-400'}`}
          >
            Connections
          </button>
        </div>

        <div className="p-3">
          {profileActiveTab === 'grid' ? (
            /* Professional Full Width Clips Grid */
            <div className="grid grid-cols-3 gap-2">
              {myReels.length > 0 ? (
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
    className="w-full h-full object-cover pointer-events-none select-none" 
    preload="metadata"
    playsInline
    webkit-playsinline="true"
    x5-video-player-type="h5"
    controlsList="nodownload nofullscreen noremoteplayback"
    disablePictureInPicture
    disableRemotePlayback
    onContextMenu={(e) => { e.preventDefault(); return false; }}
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
              )}
            </div>
          ) : profileActiveTab === 'list' ? (
            /* Connections List View (Followers & Following split inside) */
            <div className="flex gap-4">
              {/* Followers Column */}
              <div className="flex-1 flex flex-col gap-2">
                <h4 className="text-[#3A125E] font-black text-[9.5px] uppercase tracking-wider pb-1 border-b border-gray-100">Followers</h4>
                {displayProfile?.followers_list && displayProfile.followers_list.length > 0 ? (
                  displayProfile.followers_list.map((f, i) => (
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
                {displayProfile?.following_list && displayProfile.following_list.length > 0 ? (
                  displayProfile.following_list.map((f, i) => (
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
          ) : null}
        </div>
      </div>
      {fullScreenAvatar && (
        <FullScreenAvatarModal 
          avatarUrl={fullScreenAvatar} 
          userName={displayProfile?.name || displayProfile?.username} 
          onClose={() => setFullScreenAvatar(null)} 
        />
      )}
    </div>
  );
}
