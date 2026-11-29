/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * Connects Supabase Database + Cloudflare R2 Storage with full feature tools:
 * - Saved Reels / Clips
 * - Saved Music & Applied Music Audio
 * - Archived Posts & Restore
 * - Feature Tools & Anti-Corruption Identity Sessions
 */

import React, { useState, useEffect } from 'react';
import { generateOfflineAvatar } from './demoData';
import { 
  Play, Pause, UserCog, Settings, Music, Image as ImageIcon, Video, 
  MoreHorizontal, MessageCircle, Heart, Share2, RotateCw, Bookmark, 
  Archive, ShieldCheck, HardDrive, Check, Trash2, Smartphone, Volume2, 
  Plus, ExternalLink, Sparkles, UserPlus, UserCheck, X 
} from 'lucide-react';
import VerifiedBadge from './VerifiedBadge';
import PostCaption from './PostCaption';
import FullScreenAvatarModal from './FullScreenAvatarModal';
import AdvancedVideoPlayer from './AdvancedVideoPlayer';
import StorageManager from './StorageManager';
import UserSettingsPage from './UserSettingsPage';
import { featureStorageService } from '../services/featureStorageService';
import { socialFollowService } from '../services/socialFollowService';
import { isFakeOrSyntheticId } from '../services/seenlyDataGuard';

const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('/')) return url;
  const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
  return `${API_URL}/${url}`;
};

export default function ProfileDashboard({
  profileToShow,
  adminId,
  adminData,
  allReelsFull = [],
  feed = [],
  allUsers = [],
  setActiveTab,
  setViewingMedia,
  setActiveStoryIndex,
  openEditProfileModal,
  setShowSettingsModal,
  onRefreshProfile,
  onMessageUser
}) {
  const [profileActiveTab, setProfileActiveTab] = useState('posts'); // 'posts', 'clips', 'saved', 'music', 'archive', 'tools'
  const [isBioExpanded, setIsBioExpanded] = useState(false);
  const [fullScreenAvatar, setFullScreenAvatar] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [showFullSettingsPage, setShowFullSettingsPage] = useState(false);
  const [followSummary, setFollowSummary] = useState({ followersCount: 0, followingCount: 0, isFollowing: false, followers: [], following: [] });
  const [followLoading, setFollowLoading] = useState(false);
  const [followListModal, setFollowListModal] = useState(null); // { title, items }

  // Feature Storage States
  const [savedReels, setSavedReels] = useState([]);
  const [savedMusic, setSavedMusic] = useState([]);
  const [appliedMusic, setAppliedMusic] = useState(null);
  const [archivedPosts, setArchivedPosts] = useState([]);
  const [loginRecords, setLoginRecords] = useState([]);
  const [userSettings, setUserSettings] = useState(null);
  const [activeAudioUrl, setActiveAudioUrl] = useState(null);
  const [audioElement, setAudioElement] = useState(null);
  const [featureActionMsg, setFeatureActionMsg] = useState('');

  const isOwnProfile = !profileToShow || String(profileToShow._id || profileToShow.id) === String(adminId);
  const displayProfile = profileToShow || adminData || {
    id: adminId,
    name: localStorage.getItem('userName') || 'Creator',
    username: localStorage.getItem('userHandle') || 'user',
    avatar_url: localStorage.getItem('userAvatar') || ''
  };
  const effectiveUserId = String(displayProfile?.id || displayProfile?._id || adminId || '').trim();
  const effectiveUsername = displayProfile?.username || displayProfile?.email?.split('@')[0] || 'user';

  // Load user feature data from Supabase DB on mount/change + sync live follow updates
  useEffect(() => {
    if (effectiveUserId && !isFakeOrSyntheticId(effectiveUserId)) {
      loadUserFeatures();
    }
    const handleFollowSync = (e) => {
      const d = e?.detail;
      if (!d || String(d.targetUserId) !== String(effectiveUserId)) return;
      setFollowSummary(prev => ({
        ...prev,
        isFollowing: Boolean(d.isFollowing),
        followersCount: d.isFollowing
          ? (prev.isFollowing ? prev.followersCount : prev.followersCount + 1)
          : (prev.isFollowing ? Math.max(0, prev.followersCount - 1) : prev.followersCount)
      }));
    };
    window.addEventListener('seenlyFollowUpdated', handleFollowSync);
    return () => window.removeEventListener('seenlyFollowUpdated', handleFollowSync);
  }, [effectiveUserId]);

  const loadUserFeatures = async () => {
    try {
      const [reels, music, archived, logins, settings, follows, appliedCloud] = await Promise.all([
        featureStorageService.getSavedReels(effectiveUserId),
        featureStorageService.getSavedMusic(effectiveUserId),
        featureStorageService.getArchivedPosts(effectiveUserId),
        featureStorageService.getUserLoginRecords(effectiveUserId),
        featureStorageService.getUserSettings(effectiveUserId, effectiveUsername),
        socialFollowService.getFollowSummary(effectiveUserId, adminId),
        featureStorageService.getAppliedMusicTrackCloud(effectiveUserId)
      ]);
      setSavedReels(reels || []);
      setSavedMusic(music || []);
      setArchivedPosts(archived || []);
      setLoginRecords(logins || []);
      setUserSettings(settings || featureStorageService.getDefaultSettings());
      setAppliedMusic(appliedCloud);
      if (follows) setFollowSummary(follows);
    } catch (e) {
      console.warn('Failed to load user features:', e);
    }
  };

  const showFeedback = (msg) => {
    setFeatureActionMsg(msg);
    setTimeout(() => setFeatureActionMsg(''), 2500);
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      if (onRefreshProfile) {
        await onRefreshProfile();
      }
      await loadUserFeatures();
      showFeedback('Profile & DB synchronized!');
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  // Strict Avatar Resolution (Rejects fake/demo PNGs)
  const getRefinedAvatar = (nameOrHandle, avatarUrl) => {
    const isFake = !avatarUrl || typeof avatarUrl !== 'string' || avatarUrl.trim() === '' ||
      avatarUrl === 'null' || avatarUrl === 'undefined' ||
      /(ui-avatars\.com|placeholder|pravatar|dicebear|robohash|picsum)/i.test(avatarUrl);
    if (!isFake) {
      return resolveMediaUrl(avatarUrl);
    }
    let cleanName = String(nameOrHandle || '').trim();
    if (cleanName.startsWith('+')) cleanName = cleanName.replace(/^\+/, '');
    if (/^\d+$/.test(cleanName) || cleanName.length === 0) cleanName = 'User';
    return generateOfflineAvatar(cleanName);
  };

  const myReels = (allReelsFull || []).filter(r => {
    const cId = String(r?.creator_id || r?.user_id || '').trim();
    return cId && effectiveUserId && cId === effectiveUserId;
  });

  const myPosts = (feed || []).filter(p => {
    const aId = String(p?.author_id || '').trim();
    return aId && effectiveUserId && aId === effectiveUserId;
  });

  // Action: Unsave Reel
  const handleUnsaveReel = async (reelId) => {
    await featureStorageService.unsaveReel(effectiveUserId, reelId, effectiveUsername);
    setSavedReels(prev => prev.filter(r => String(r.id || r._id) !== String(reelId)));
    showFeedback('Reel removed from saved collection');
  };

  // Action: Toggle Play Audio Preview
  const handleToggleAudio = (audioUrl) => {
    if (activeAudioUrl === audioUrl && audioElement) {
      audioElement.pause();
      setActiveAudioUrl(null);
      return;
    }
    if (audioElement) audioElement.pause();
    const audio = new Audio(resolveMediaUrl(audioUrl));
    audio.play().catch(() => {});
    audio.onended = () => setActiveAudioUrl(null);
    setAudioElement(audio);
    setActiveAudioUrl(audioUrl);
  };

  // Action: Apply Music to Post / Clip Draft
  const handleApplyMusic = (track) => {
    featureStorageService.applyMusicTrack(effectiveUserId, effectiveUsername, track);
    setAppliedMusic(track);
    showFeedback(`"${track.title}" applied to your media studio!`);
  };

  // Action: Remove Applied Music
  const handleRemoveAppliedMusic = () => {
    localStorage.removeItem('seenly_applied_music_track');
    setAppliedMusic(null);
    showFeedback('Applied music cleared');
  };

  // Action: Archive a post
  const handleArchivePost = async (post) => {
    const ok = await featureStorageService.archivePost({
      userId: effectiveUserId,
      username: effectiveUsername,
      postId: String(post.id || post._id),
      postData: post
    });
    if (ok) {
      setArchivedPosts(prev => [post, ...prev]);
      showFeedback('Post moved to Archive safely in Supabase DB');
    }
  };

  // Action: Restore an archived post
  const handleRestorePost = async (postId) => {
    const ok = await featureStorageService.unarchivePost(effectiveUserId, postId, effectiveUsername);
    if (ok) {
      setArchivedPosts(prev => prev.filter(p => String(p.id || p._id || p.post_id) !== String(postId)));
      showFeedback('Post restored to profile!');
      if (onRefreshProfile) onRefreshProfile();
    }
  };

  // Action: Update Setting Toggle
  const handleToggleSetting = async (key) => {
    if (!userSettings) return;
    const newSettings = { ...userSettings, [key]: !userSettings[key] };
    setUserSettings(newSettings);
    await featureStorageService.updateUserSettings(effectiveUserId, newSettings, effectiveUsername);
    showFeedback('Settings updated and persisted to DB');
  };

  // --- SKEUOMORPHIC STYLES ---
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
    background: '#fdfbf7',
    padding: '12px 12px 36px 12px',
    boxShadow: '2px 8px 20px rgba(0,0,0,0.4), inset 0 0 10px rgba(0,0,0,0.02)',
    borderRadius: '4px',
    position: 'relative',
    margin: '0 auto'
  };

  return (
    <div className="w-full min-h-[calc(100dvh-96px)] overflow-y-auto pb-24" style={leatherStyle}>
      <div style={stitchesStyle} className="p-3 sm:p-4 min-h-full flex flex-col gap-5">
        
        {/* Floating feedback message */}
        {featureActionMsg && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[999] bg-[#d4af37] text-[#1b3b2c] font-black text-xs px-4 py-2 rounded-full shadow-2xl border border-white/40 flex items-center gap-2 animate-in fade-in slide-in-from-top duration-200">
            <Check size={14} className="stroke-[3]" />
            {featureActionMsg}
          </div>
        )}

        {/* 1. Profile ID Card (Wallet Window Concept) */}
        <div style={debossedContainerStyle} className="rounded-2xl p-4 relative overflow-hidden">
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
              <div className="bg-[#11261c] px-2 py-1 rounded-md border-b border-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] w-full text-center overflow-hidden">
                <span className="text-[#c8b48c] font-mono text-[9.5px] tracking-wider lowercase truncate block">
                  @{displayProfile?.username || displayProfile?.email?.split('@')[0] || 'username'}
                </span>
              </div>
            </div>
            
            <div className="flex flex-col justify-start flex-1 min-w-0 pt-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-[18px] font-serif font-bold text-[#f5ebd8] leading-tight drop-shadow-md">
                  {displayProfile?.name || 'Creator'}
                </h2>
                {(displayProfile?.is_verified || displayProfile?.badge_type) && (
                  <VerifiedBadge 
                    type={displayProfile?.badge_type || 'blue'}
                    size={17} 
                    className="shrink-0 drop-shadow-sm" 
                  />
                )}
              </div>
              
              <p className="text-[#a0c2af] text-[11px] font-medium mt-0.5 opacity-90">
                @{displayProfile?.username || displayProfile?.email?.split('@')[0] || 'user'}
              </p>
              
              {displayProfile?.bio && (
                <div className="mt-2.5 relative bg-[#1f4734]/40 p-2 rounded-lg border border-black/20 shadow-inner">
                  <p 
                    onClick={() => setIsBioExpanded(!isBioExpanded)}
                    className={`text-[#dbeade] text-[11.5px] font-sans leading-relaxed cursor-pointer transition-all duration-300 ${isBioExpanded ? '' : 'line-clamp-2'}`}
                  >
                    {displayProfile.bio}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Stats embossed row */}
          <div className="flex gap-2 mt-4 pt-3.5 border-t border-black/30 text-center">
            <div className="flex-1 flex flex-col items-center">
              <span className="text-[13px] font-serif text-[#f5ebd8] drop-shadow">{myPosts.length}</span>
              <span className="text-[8.5px] font-mono text-[#8fae9b] uppercase tracking-widest mt-0.5">Posts</span>
            </div>
            <div className="w-px bg-black/30"></div>
            <div className="flex-1 flex flex-col items-center">
              <span className="text-[13px] font-serif text-[#f5ebd8] drop-shadow">{myReels.length}</span>
              <span className="text-[8.5px] font-mono text-[#8fae9b] uppercase tracking-widest mt-0.5">Clips</span>
            </div>
            <div className="w-px bg-black/30"></div>
            <button
              type="button"
              onClick={() => setFollowListModal({ title: 'Followers', items: followSummary.followers || [] })}
              className="flex-1 flex flex-col items-center cursor-pointer hover:opacity-80"
            >
              <span className="text-[13px] font-serif text-[#d4af37] drop-shadow">{followSummary.followersCount}</span>
              <span className="text-[8.5px] font-mono text-[#8fae9b] uppercase tracking-widest mt-0.5">Followers</span>
            </button>
            <div className="w-px bg-black/30"></div>
            <button
              type="button"
              onClick={() => setFollowListModal({ title: 'Following', items: followSummary.following || [] })}
              className="flex-1 flex flex-col items-center cursor-pointer hover:opacity-80"
            >
              <span className="text-[13px] font-serif text-[#f5ebd8] drop-shadow">{followSummary.followingCount}</span>
              <span className="text-[8.5px] font-mono text-[#8fae9b] uppercase tracking-widest mt-0.5">Following</span>
            </button>
          </div>
        </div>

        {/* 2. Quick Actions (Clean Consumer Social UI) */}
        {isOwnProfile ? (
          <div className="grid grid-cols-3 gap-2 shrink-0">
            <button 
              onClick={() => openEditProfileModal && openEditProfileModal()}
              style={embossedButtonStyle}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[#f5ebd8] text-[11px] font-bold tracking-wide active:scale-95 transition-transform cursor-pointer"
            >
              <UserCog size={13} className="text-[#d4af37]" />
              Edit Profile
            </button>
            <button 
              onClick={() => setActiveTab('add')}
              style={embossedButtonStyle}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[#f5ebd8] text-[11px] font-bold tracking-wide active:scale-95 transition-transform cursor-pointer"
            >
              <Plus size={14} className="text-[#c8b48c]" />
              Create
            </button>
            <button 
              onClick={() => {
                if (navigator.share) navigator.share({ title: displayProfile.name, url: window.location.href }).catch(() => {});
                else { navigator.clipboard?.writeText(window.location.href); showFeedback("Profile link copied!"); }
              }}
              style={embossedButtonStyle}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[#f5ebd8] text-[11px] font-bold tracking-wide active:scale-95 transition-transform cursor-pointer"
            >
              <Share2 size={13} className="text-[#c8b48c]" />
              Share
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 shrink-0">
            <button
              disabled={followLoading}
              onClick={async () => {
                if (!adminId) return;
                setFollowLoading(true);
                const res = await socialFollowService.toggleFollow({
                  followerId: adminId,
                  followerProfile: adminData,
                  targetUserId: effectiveUserId,
                  targetProfile: displayProfile
                });
                if (res.ok) {
                  const updated = await socialFollowService.getFollowSummary(effectiveUserId, adminId);
                  setFollowSummary(updated);
                  showFeedback(res.isFollowing ? `Following @${effectiveUsername}` : `Unfollowed @${effectiveUsername}`);
                }
                setFollowLoading(false);
              }}
              style={followSummary.isFollowing ? embossedButtonStyle : { background: '#d4af37', border: '1px solid #b59124' }}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[11px] font-extrabold tracking-wide active:scale-95 transition-transform cursor-pointer ${
                followSummary.isFollowing ? 'text-[#d4af37]' : 'text-[#11261c]'
              }`}
            >
              {followSummary.isFollowing ? <UserCheck size={13} /> : <UserPlus size={13} />}
              {followSummary.isFollowing ? 'Following' : 'Follow'}
            </button>
            <button 
              onClick={() => {
                if (onMessageUser) onMessageUser(displayProfile);
                else {
                  window.dispatchEvent(new CustomEvent('open-chat-with-user', { detail: displayProfile }));
                  setActiveTab('messages');
                }
              }}
              style={embossedButtonStyle}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[#f5ebd8] text-[11px] font-bold tracking-wide active:scale-95 transition-transform cursor-pointer"
            >
              <MessageCircle size={13} className="text-[#d4af37]" />
              Message
            </button>
            <button 
              onClick={() => {
                if (navigator.share) navigator.share({ title: displayProfile.name, url: window.location.href }).catch(() => {});
                else { navigator.clipboard?.writeText(window.location.href); showFeedback("Profile link copied!"); }
              }}
              style={embossedButtonStyle}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[#f5ebd8] text-[11px] font-bold tracking-wide cursor-pointer"
            >
              <Share2 size={12} className="text-[#c8b48c]" />
              Share
            </button>
          </div>
        )}

        {/* 3. Folder Tabs Navigation (Posts, Clips, Saved, Music, Archive, Tools) */}
        <div className="mt-1">
          <div className="flex gap-1 overflow-x-auto hide-scrollbar px-1 pb-1">
            {[
              { id: 'posts', label: 'Posts', icon: ImageIcon },
              { id: 'clips', label: 'Clips', icon: Video },
              { id: 'saved', label: `Saved (${savedReels.length})`, icon: Bookmark },
              { id: 'music', label: `Music (${savedMusic.length})`, icon: Music },
              { id: 'tools', label: 'Settings', icon: Settings },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = profileActiveTab === tab.id;
              return (
                <button 
                  key={tab.id}
                  onClick={() => setProfileActiveTab(tab.id)}
                  style={{
                    ...embossedButtonStyle,
                    background: isActive ? '#1b3b2c' : embossedButtonStyle.background,
                    boxShadow: isActive ? 'inset 2px 2px 5px rgba(0,0,0,0.5)' : embossedButtonStyle.boxShadow,
                    borderBottom: isActive ? 'none' : '1px solid #163626',
                    borderRadius: '12px 12px 0 0',
                  }}
                  className={`py-2.5 px-3 text-[9.5px] font-black uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    isActive ? 'text-[#d4af37]' : 'text-[#8fae9b]'
                  }`}
                >
                  <Icon size={12} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Folder Content Area */}
          <div style={debossedContainerStyle} className="p-4 rounded-b-2xl rounded-tr-2xl relative min-h-[300px]">
            
            {/* TAB: POSTS */}
            {profileActiveTab === 'posts' && (
              <div className="flex flex-col gap-8">
                {myPosts.length > 0 ? myPosts.map((post, idx) => (
                  <div key={post.id || idx} className="relative flex justify-center w-full max-w-[340px] mx-auto">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 bg-white/40 backdrop-blur-sm border border-white/20 rotate-[-2deg] z-20 shadow-sm" style={{mixBlendMode: 'hard-light'}}></div>
                    
                    <div style={polaroidStyle} className={`w-full transform ${idx % 2 === 0 ? 'rotate-1' : '-rotate-1'} transition-transform hover:rotate-0`}>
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
                      
                      <div className="px-2 font-handwriting text-black/80">
                        <PostCaption content={post.content || post.excerpt} />
                      </div>
                      
                      <div className="mt-4 pt-2 border-t border-black/10 flex justify-between items-center text-[10px] font-mono">
                        <span className="font-bold opacity-60">
                          {new Date(post.published_at || post.created_at || Date.now()).toLocaleDateString()}
                        </span>
                        {isOwnProfile && (
                          <button
                            onClick={() => handleArchivePost(post)}
                            className="px-2 py-1 rounded bg-black/10 hover:bg-black/20 text-[#1b3b2c] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Archive size={11} />
                            Archive
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-12 text-[#8fae9b] font-mono text-xs uppercase tracking-widest">
                    No posts published yet.
                  </div>
                )}
              </div>
            )}

            {/* TAB: CLIPS GRID */}
            {profileActiveTab === 'clips' && (
              <div className="grid grid-cols-3 gap-2">
                {myReels.length > 0 ? myReels.map((item, idx) => (
                  <div 
                    key={item.id || idx} 
                    className="aspect-[3/4] bg-black/50 rounded-lg overflow-hidden relative cursor-pointer group shadow-sm border border-white/10"
                    onClick={() => {
                      setViewingMedia('reel');
                      setActiveStoryIndex(idx);
                      setActiveTab('stories');
                    }}
                  >
                    {item.cover_image_url ? (
                      <img src={resolveMediaUrl(item.cover_image_url)} alt="Thumbnail" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-black/40">
                        <Video size={18} className="text-white/40" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <div className="w-7 h-7 rounded-full bg-black/50 border border-white/40 flex items-center justify-center text-white">
                        <Play size={10} fill="white" className="ml-0.5" />
                      </div>
                    </div>
                    <div className="absolute bottom-1 left-1 right-1 text-[8px] font-mono text-white/80 bg-black/60 px-1 py-0.5 rounded truncate">
                      {item.title || 'Clip'}
                    </div>
                  </div>
                )) : (
                  <div className="col-span-3 text-center py-12 text-[#8fae9b] font-mono text-xs uppercase tracking-widest">
                    No uploaded clips yet.
                  </div>
                )}
              </div>
            )}

            {/* TAB: SAVED REELS (FROM SUPABASE DB) */}
            {profileActiveTab === 'saved' && (
              <div className="flex flex-col gap-3">
                <div className="text-[11px] text-[#8fae9b] font-mono flex items-center justify-between border-b border-white/5 pb-2">
                  <span>Saved Clips & Reels ({savedReels.length})</span>
                  <span className="text-[#d4af37]">Synced to Cloudflare R2</span>
                </div>
                {savedReels.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {savedReels.map((reel, idx) => (
                      <div key={reel.saved_id || reel.id || idx} className="bg-[#11261c] border border-white/10 rounded-xl overflow-hidden flex flex-col p-2 gap-1.5 shadow-md">
                        <div 
                          className="aspect-[4/3] bg-black/60 rounded-lg overflow-hidden relative cursor-pointer"
                          onClick={() => {
                            setViewingMedia('reel');
                            setActiveStoryIndex(0);
                            setActiveTab('stories');
                          }}
                        >
                          {reel.cover_image_url ? (
                            <img src={resolveMediaUrl(reel.cover_image_url)} alt="Cover" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Video size={16} className="text-white/40" />
                            </div>
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <Play size={14} fill="white" className="text-white" />
                          </div>
                        </div>
                        <div className="text-[10px] font-bold text-[#f5ebd8] truncate">{reel.title || 'Saved Clip'}</div>
                        <div className="flex items-center justify-between mt-auto pt-1">
                          <span className="text-[8px] font-mono text-white/40">R2 Video</span>
                          <button
                            onClick={() => handleUnsaveReel(reel.id || reel.saved_id)}
                            className="text-red-400 hover:text-red-300 text-[9px] font-bold flex items-center gap-0.5 cursor-pointer"
                          >
                            <Trash2 size={10} />
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-[#8fae9b] font-mono text-xs">
                    No saved reels yet. Tap the bookmark icon on any clip to save it!
                  </div>
                )}
              </div>
            )}

            {/* TAB: MUSIC & AUDIO (FROM SUPABASE DB) */}
            {profileActiveTab === 'music' && (
              <div className="flex flex-col gap-3">
                {/* Applied Track Banner */}
                {appliedMusic ? (
                  <div className="p-3 rounded-xl bg-gradient-to-r from-pink-900/40 to-purple-900/40 border border-pink-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-pink-500/30 flex items-center justify-center text-pink-300 shrink-0">
                        <Sparkles size={16} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[9px] text-pink-300 font-mono uppercase font-bold">Active Applied Audio Draft</span>
                        <span className="text-xs font-bold text-white truncate">{appliedMusic.title}</span>
                      </div>
                    </div>
                    <button
                      onClick={handleRemoveAppliedMusic}
                      className="px-2.5 py-1 rounded bg-black/40 hover:bg-black/60 text-white/70 hover:text-white text-[10px] font-bold"
                    >
                      Clear
                    </button>
                  </div>
                ) : null}

                <div className="text-[11px] text-[#8fae9b] font-mono flex items-center justify-between border-b border-white/5 pb-2">
                  <span>Saved Audio Library ({savedMusic.length})</span>
                  <span className="text-pink-300">R2 / Supabase Audio</span>
                </div>

                {savedMusic.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {savedMusic.map((track) => (
                      <div key={track.id} className="p-2.5 rounded-xl bg-[#11261c] border border-white/10 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            onClick={() => handleToggleAudio(track.audio_url)}
                            className="w-8 h-8 rounded-full bg-[#d4af37] text-[#1b3b2c] flex items-center justify-center shrink-0 shadow cursor-pointer active:scale-95"
                          >
                            {activeAudioUrl === track.audio_url ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                          </button>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-[#f5ebd8] truncate">{track.title}</span>
                            <span className="text-[10px] font-mono text-[#8fae9b] truncate">{track.artist || 'Original Soundtrack'}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleApplyMusic(track)}
                            className="px-2.5 py-1 rounded-lg bg-pink-600/30 hover:bg-pink-600/50 text-pink-200 border border-pink-500/30 text-[10px] font-bold cursor-pointer"
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-[#8fae9b] font-mono text-xs">
                    No saved tracks yet. Browse the Music Library to save tracks!
                  </div>
                )}
              </div>
            )}

            {/* TAB: ACCOUNT PREFERENCES & PRIVACY */}
            {profileActiveTab === 'tools' && (
              <div className="flex flex-col gap-4 text-xs">
                
                {/* Account Overview & Deep Settings Card */}
                <div className="p-3.5 rounded-xl bg-[#11261c] border border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-[#d4af37] flex items-center gap-1.5">
                      <ShieldCheck size={14} />
                      Account & Privacy
                    </div>
                    <p className="text-[11px] text-white/75 mt-1">
                      Signed in as <span className="text-white font-semibold">@{effectiveUsername}</span>
                    </p>
                  </div>
                  {isOwnProfile && (
                    <button
                      onClick={() => setShowFullSettingsPage(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#d4af37] text-[#11261c] font-black text-[11px] flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0 shadow-sm"
                    >
                      <Settings size={13} />
                      Deep Settings
                    </button>
                  )}
                </div>

                {/* Consumer Preferences */}
                <div className="p-3.5 rounded-xl bg-[#11261c] border border-white/10 flex flex-col gap-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8fae9b]">
                    Playback & Feed Preferences
                  </div>
                  
                  <div className="flex items-center justify-between py-1">
                    <div>
                      <span className="text-white/90 font-medium block">Auto-Play Clips</span>
                      <span className="text-[10px] text-white/50">Play videos automatically while scrolling</span>
                    </div>
                    <button
                      onClick={() => handleToggleSetting('auto_play_reels')}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                        userSettings?.auto_play_reels ? 'bg-[#d4af37]' : 'bg-white/20'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings?.auto_play_reels ? 'translate-x-5' : 'translate-x-0'
                      }`}></div>
                    </button>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <div>
                      <span className="text-white/90 font-medium block">HD Media Quality</span>
                      <span className="text-[10px] text-white/50">Stream clips and photos in high definition</span>
                    </div>
                    <button
                      onClick={() => handleToggleSetting('high_quality_media')}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                        userSettings?.high_quality_media ? 'bg-[#d4af37]' : 'bg-white/20'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings?.high_quality_media ? 'translate-x-5' : 'translate-x-0'
                      }`}></div>
                    </button>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <div>
                      <span className="text-white/90 font-medium block">Personalized Recommendations</span>
                      <span className="text-[10px] text-white/50">Tailor trending clips based on your activity</span>
                    </div>
                    <button
                      onClick={() => handleToggleSetting('save_watch_history')}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                        userSettings?.save_watch_history ? 'bg-[#d4af37]' : 'bg-white/20'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings?.save_watch_history ? 'translate-x-5' : 'translate-x-0'
                      }`}></div>
                    </button>
                  </div>
                </div>

                {/* Active Devices */}
                <div className="p-3.5 rounded-xl bg-[#11261c] border border-white/10 flex flex-col gap-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8fae9b] flex items-center justify-between">
                    <span>Active Devices</span>
                    <span className="text-emerald-400">Protected</span>
                  </div>
                  {loginRecords.length > 0 ? (
                    <div className="divide-y divide-white/5">
                      {loginRecords.slice(0, 3).map((l, i) => (
                        <div key={l.id || i} className="py-1.5 flex items-center justify-between gap-3 text-[11px]">
                          <span className="text-white/85 truncate flex items-center gap-1.5 min-w-0">
                            <Smartphone size={12} className="text-[#d4af37] shrink-0" />
                            <span className="truncate">{l.device_info || 'Web Browser'}</span>
                          </span>
                          <span className="text-white/45 text-[10px] shrink-0">
                            {new Date(l.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-white/50 text-[11px]">Current session active.</div>
                  )}
                </div>

              </div>
            )}

          </div>
        </div>

      </div>

      {/* Storage Manager Modal */}
      {showStorageModal && (
        <StorageManager 
          open={showStorageModal} 
          onClose={() => setShowStorageModal(false)} 
          adminToken={localStorage.getItem('adminToken') || 'admin_token'} 
        />
      )}

      {/* Full Deep User Settings Page */}
      {showFullSettingsPage && (
        <UserSettingsPage
          open={showFullSettingsPage}
          onClose={() => setShowFullSettingsPage(false)}
          userId={effectiveUserId}
          username={effectiveUsername}
          displayProfile={displayProfile}
          userSettings={userSettings}
          onUpdateSettings={(next) => setUserSettings(next)}
          loginRecords={loginRecords}
          archivedPosts={archivedPosts}
          onRestorePost={handleRestorePost}
          onOpenEditProfile={openEditProfileModal}
          onLogout={() => {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminId');
            localStorage.removeItem('userRole');
            localStorage.removeItem('SEENLY_CURRENT_USER');
            window.location.href = '/';
          }}
        />
      )}

      {/* Followers / Following Modal */}
      {followListModal && (
        <div
          className="fixed inset-0 z-[999] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setFollowListModal(null)}
        >
          <div
            className="w-full sm:max-w-sm bg-[#FAF7EE] rounded-t-[26px] sm:rounded-[24px] border border-black/10 shadow-2xl overflow-hidden max-h-[75dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-black/10 flex items-center justify-between bg-white">
              <h3 className="text-[15px] font-bold text-[#2B2315]">{followListModal.title} ({followListModal.items.length})</h3>
              <button onClick={() => setFollowListModal(null)} className="text-gray-500 hover:text-black cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="overflow-y-auto p-3 space-y-2">
              {followListModal.items.length > 0 ? followListModal.items.map((item, idx) => {
                const isFollowersList = followListModal.title === 'Followers';
                const handle = isFollowersList ? item.follower_username : item.following_username;
                const name = isFollowersList ? item.follower_name : item.following_name;
                const av = isFollowersList ? item.follower_avatar : item.following_avatar;
                return (
                  <div key={idx} className="bg-white rounded-xl p-3 border border-black/[0.06] flex items-center gap-3">
                    <img
                      src={getRefinedAvatar(name || handle || 'User', av)}
                      alt={handle}
                      className="w-10 h-10 rounded-full object-cover border border-black/10"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#2B2315] truncate">{name || handle || 'User'}</p>
                      <p className="text-xs text-[#2B2315]/55 truncate">@{handle || 'user'}</p>
                    </div>
                  </div>
                );
              }) : (
                <p className="text-center py-8 text-xs text-[#2B2315]/55">No {followListModal.title.toLowerCase()} yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Avatar Modal */}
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
