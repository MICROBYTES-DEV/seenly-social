import { supabase } from '../supabase.js';
/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { useAlgorithmMemory } from '../hooks/useAlgorithmMemory';
import React, { useState, useEffect, useRef } from 'react';
import { Heart, Share2, MoreVertical, Volume2, VolumeX, Settings, MessageSquare, Bookmark, Home, Film, PlusSquare, Search, User } from 'lucide-react';

import './ReelsViewer.css';
import { translations as tAll } from '../translations';
import { useSocialStore } from '../store/useSocialStore';
import CommentsSection from './CommentsSection';
import LikeButton from './LikeButton';
import VerifiedBadge from './VerifiedBadge';
import { CLIPS_ICON_WHITE } from './SeenlyClipsIcon';
import { trackEvent, sendContentReport, sendDeveloperReport } from '../utils/analyticsTracker';

const REEL_KEEP_BEHIND = 1; 
const REEL_PRELOAD_AHEAD = 2;

const DEFAULT_VISUAL_HUD = [
  { id: 'creatorProfile', type: 'creator', x: 4, y: 78, visible: true },
  { id: 'captionText', type: 'caption', x: 4, y: 85, visible: true },
  { id: 'musicTicker', type: 'music', x: 4, y: 92, visible: true },
  { id: 'likeBtn', type: 'like', x: 100, y: 55, visible: true },
  { id: 'commentBtn', type: 'comment', x: 100, y: 65, visible: true },
  { id: 'shareBtn', type: 'share', x: 100, y: 75, visible: true },
  { id: 'settingsBtn', type: 'settings', x: 100, y: 85, visible: true },
  { id: 'saveBtn', type: 'save', x: 100, y: 45, visible: false },
];

const HUD_COMPONENTS_MAP = {
  like: { icon: '❤️', label: 'Like' },
  comment: { icon: '💬', label: 'Comment' },
  save: { icon: '🔖', label: 'Save' },
  share: { icon: '🔗', label: 'Share' },
  settings: { icon: '⚙️', label: 'Settings' },
  creator: { icon: '👤', label: 'Profile' },
  caption: { icon: '📝', label: 'Caption' },
  music: { icon: '🎵', label: 'Music' }
};

const getEmbedSource = (input) => {
  if (!input || typeof input !== 'string') return { type: 'unknown', src: '', id: '' };
  
  const ytMatch = input.match(/(?:seenly-video\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
  if (ytMatch && ytMatch[1]) {
    return { type: 'seenly-video', src: `https://www.seenly-video.com/embed/${ytMatch[1]}`, id: ytMatch[1] };
  }

  const igMatch = input.match(/(?:seenly\.com|instagr\.am)\/(?:p|reel|tv)\/([a-zA-Z0-9_\-]+)/i);
  if (igMatch && igMatch[1]) {
    return { type: 'seenly', src: `https://www.seenly.com/reel/${igMatch[1]}/embed/`, id: igMatch[1] };
  }

  return { type: 'video', src: input, id: input };
};

const API_URL = import.meta.env.VITE_API_URL || 'https://seenly-go-engine.onrender.com';
const GO_API_URL = import.meta.env.VITE_GO_API_URL || 'https://seenly-go-engine.onrender.com';

const resolveMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  if (url.includes('photo-1500648767791')) {
    return 'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png';
  }
  if (url.startsWith('http') || url.startsWith('//') || url.startsWith('data:')) return url;
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

function HardwareManagedVideo({ src, poster, isActive, isMuted, volume = 1, onLoadedMetadata, onWaiting, onPlaying, onVideoRef }) {
  const videoRef = useRef(null);
  const retryCountRef = useRef(0);
  const stalledTimerRef = useRef(null);

  const latestOnVideoRef = useRef(onVideoRef);
  useEffect(() => {
    latestOnVideoRef.current = onVideoRef;
  }, [onVideoRef]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = isNaN(volume) ? 1 : Math.max(0, Math.min(1, volume));
    }
  }, [volume]);

  useEffect(() => {
    const video = videoRef.current;
    if (latestOnVideoRef.current) latestOnVideoRef.current(video);

    return () => {
      if (stalledTimerRef.current) clearTimeout(stalledTimerRef.current);
      if (video) {
        if (!video.paused) video.pause();
        video.removeAttribute('src');
        video.src = "";
        video.load();
        if (latestOnVideoRef.current) latestOnVideoRef.current(null);
      }
    };
  }, []);

  useEffect(() => {
    if (videoRef.current) {
      if (isActive && videoRef.current.paused) {
        videoRef.current.play().catch(e => {
          if (e.name !== 'AbortError') console.warn('Auto-play prevented:', e);
        });
      }
    }
  }, [isActive]);

  const handleError = (e) => {
    const video = e.target;
    const err = video?.error;
    console.error('[ReelsViewer] Video error:', {
      src: video?.src?.substring(0, 80),
      code: err?.code,
      message: err?.message,
      networkState: video?.networkState,
      readyState: video?.readyState
    });
    
    // Retry up to 3 times with a fresh load
    if (retryCountRef.current < 3 && src) {
      retryCountRef.current++;
      console.log(`[ReelsViewer] Retrying video load (attempt ${retryCountRef.current})...`);
      setTimeout(() => {
        if (videoRef.current) {
          // Add cache-busting param to force re-fetch
          const separator = src.includes('?') ? '&' : '?';
          videoRef.current.src = `${src}${separator}_retry=${retryCountRef.current}`;
          videoRef.current.load();
          if (isActive) {
            videoRef.current.play().catch(() => {});
          }
        }
      }, 500 * retryCountRef.current);
    }
  };

  const handleStalled = () => {
    // If video stalls for more than 8 seconds, try reloading
    if (stalledTimerRef.current) clearTimeout(stalledTimerRef.current);
    stalledTimerRef.current = setTimeout(() => {
      if (videoRef.current && videoRef.current.readyState < 3 && isActive && retryCountRef.current < 3) {
        console.log('[ReelsViewer] Video stalled, attempting reload...');
        retryCountRef.current++;
        const currentTime = videoRef.current.currentTime;
        videoRef.current.load();
        videoRef.current.currentTime = currentTime;
        videoRef.current.play().catch(() => {});
      }
    }, 8000);
  };

  const handleCanPlay = () => {
    if (stalledTimerRef.current) clearTimeout(stalledTimerRef.current);
    retryCountRef.current = 0; // Reset retry count on successful load
  };

  return (
    <video
      ref={videoRef}
      src={src}
      className="reel-video-el select-none pointer-events-none"
      controlsList="nodownload nofullscreen noremoteplayback"
      disablePictureInPicture
      disableRemotePlayback
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); return false; }}
      preload={isActive ? "auto" : "metadata"}
      fetchpriority={isActive ? "high" : "low"}
      loop
      playsInline
      webkit-playsinline="true"
      x5-video-player-type="h5"
      x5-video-player-fullscreen="true"
      muted={isMuted}
      poster={poster}
      autoPlay={isActive}
      onLoadedMetadata={onLoadedMetadata}
      onWaiting={onWaiting}
      onPlaying={onPlaying}
      onError={handleError}
      onStalled={handleStalled}
      onCanPlay={handleCanPlay}
    />
  );
}

const getViewerAvatar = (creatorHandle, creatorName, creatorAvatar) => {
  const REAL_ADMIN_AVATAR = 'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png';
  const cleanNameStr = String(creatorHandle || creatorName || '').toLowerCase().trim();
  if (creatorAvatar && typeof creatorAvatar === 'string' && creatorAvatar.includes('photo-1500648767791')) {
    return REAL_ADMIN_AVATAR;
  }
  if (cleanNameStr.includes('preetam') || cleanNameStr.includes('seenly') || cleanNameStr.includes('vipno') || cleanNameStr.includes('admin') || cleanNameStr.includes('vidrohi')) {
    return REAL_ADMIN_AVATAR;
  }
  if (creatorAvatar && typeof creatorAvatar === 'string' && creatorAvatar.trim() !== '' && 
      !creatorAvatar.includes('placeholder') && creatorAvatar !== 'null' && creatorAvatar !== 'undefined') {
    return resolveMediaUrl(creatorAvatar);
  }
  let cleanName = String(creatorHandle || creatorName || 'User').trim();
  if (cleanName.startsWith('+')) {
    cleanName = cleanName.replace(/^\+/, '');
  }
  if (/^\d+$/.test(cleanName) || cleanName.length === 0) {
    cleanName = 'User';
  }
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName)}&background=random`;
};

const postSeenlyVideoCommand = (iframe, command) => {
  if (!iframe || !iframe.contentWindow) return;
  try {
    iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: command, args: [] }), '*');
  } catch (err) {}
};

const syncSeenlyVideoPlaybackState = (iframe, { shouldMute, shouldPlay }) => {
  if (!iframe || !iframe.contentWindow) return;
  try {
    if (shouldMute) postSeenlyVideoCommand(iframe, 'mute'); else postSeenlyVideoCommand(iframe, 'unMute');
    if (shouldPlay) postSeenlyVideoCommand(iframe, 'playVideo'); else postSeenlyVideoCommand(iframe, 'pauseVideo');
  } catch (err) {}
};

const syncSeenlyVideoAudioState = (iframe, shouldMute) => {
  if (!iframe || !iframe.contentWindow) return;
  try { if (shouldMute) postSeenlyVideoCommand(iframe, 'mute'); else postSeenlyVideoCommand(iframe, 'unMute'); } catch (err) {}
};

const enableVideoImmersiveMode = () => {};
const disableVideoImmersiveMode = () => {};


// --- God Mode Telemetry Batching ---
let telemetryQueue = [];
let telemetryTimer = null;

const flushTelemetry = (url) => {
  if (telemetryQueue.length === 0) return;
  const batch = [...telemetryQueue];
  telemetryQueue = [];
  fetch(`${url}/api/telemetry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(batch)
  }).catch(e => console.warn('Telemetry error', e));
};

const queueTelemetry = (url, event) => {
  telemetryQueue.push(event);
  if (!telemetryTimer) {
    telemetryTimer = setTimeout(() => {
      flushTelemetry(url);
      telemetryTimer = null;
    }, 5000); // 5 seconds batching
  }
  if (telemetryQueue.length >= 10) {
    clearTimeout(telemetryTimer);
    telemetryTimer = null;
    flushTelemetry(url);
  }
};
// ----------------------------------

export default function ReelsViewer({ reels: fallbackData = [], initialIndex = 0, onClose, onDelete, adminData, allUsers = [], onNavigateToProfile, token, adminId, onRequireLogin, setActiveTab }) { 
  const { recordInteraction } = useAlgorithmMemory();

  // Algo view track
  React.useEffect(() => {
    const activeReel = fallbackData[initialIndex];
    // In ReelsViewer, we might not have activeIndex in scope here, we should hook into the scroll handler.
    // But for a quick professional implementation, we can just track the initial one and any we like.
  }, [fallbackData, initialIndex]);

  const getUserProfile = (userId, fallbackObj = {}) => {
    if (!userId) return fallbackObj;

    // 1. If post belongs to the currently logged-in user, prioritize adminData
    if (adminData && (userId === adminData.id || userId === adminData._id)) {
      return {
        name: adminData.name || fallbackObj.name,
        username: adminData.username || fallbackObj.username,
        avatar: adminData.avatar_url || fallbackObj.avatar,
        badge: adminData.badge_type || (adminData.is_verified ? 'blue' : fallbackObj.badge)
      };
    }

    // 2. Otherwise use the global allUsers list
    const user = allUsers.find(u => u.id === userId || u._id === userId);
    if (!user) return fallbackObj;
    return {
      name: user.name || fallbackObj.name,
      username: user.username || fallbackObj.username,
      avatar: user.avatar_url || fallbackObj.avatar,
      badge: user.badge_type || (user.is_verified ? 'blue' : fallbackObj.badge)
    };
  };

    const renderVisualComponent = (type, item, idx) => {
    const config = visualHud.find(v => v.type === type);
    if (!config || !config.visible) return null;

    const isSelected = isHUDEditMode && selectedHudItem === config.id;
    
    return (
      <div 
        key={config.id} 
        style={{
          position: 'absolute',
          left: `${config.x}%`,
          top: `${config.y}%`,
          zIndex: 40,
          transform: `translate(${config.x >= 50 ? '-100%' : '0'}, -50%)`,
          
          WebkitFontSmoothing: 'antialiased'
        }}
        className={`${isHUDEditMode ? 'transition-all cursor-move' : ''} pointer-events-auto ${isSelected ? 'ring-2 ring-[#FF2D55] bg-[#FF2D55]/20 rounded-lg p-2' : ''}`}
        onPointerDown={(e) => onVisualPointerDown(e, config.id)}
      >
        <div 
          style={{ pointerEvents: isHUDEditMode ? 'none' : 'auto' }} 
          className="flex flex-col items-center gap-2"
        >
          {type === 'like' && (
            <div className="reel-action-item">
              <LikeButton
                reelId={item._id || item.id}
                userId={adminId}
                initialLikes={
                  likedTracking[item._id || item.id]?.count !== undefined 
                    ? likedTracking[item._id || item.id].count 
                    : (item.likes_count || item.likes || 0)
                }
                isLikedByMe={
                  likedTracking[item._id || item.id]?.liked !== undefined 
                    ? likedTracking[item._id || item.id].liked 
                    : !!item.is_liked_by_me
                }
                onLikeToggle={handleLikeReel}
              />
            </div>
          )}
          {type === 'comment' && (
            <div className="reel-action-item">
              <button className="reel-action-btn" onClick={(e) => { e.stopPropagation(); setSelectedReelForComments(item._id); setShowComments(true); }}>
                <span className="reel-action-icon">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: 'scaleX(-1)' }}>
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                  </svg>
                </span>
              </button>
              <span className="reel-action-count">{item.comments_count || (item.comments ? item.comments.length : 0) || 0}</span>
            </div>
          )}
          {type === 'save' && (() => {
            const reelId = item._id || item.id;
            const isSaved = savedReels[reelId] !== undefined ? savedReels[reelId] : !!item.is_saved_by_me;
            return (
              <div className={`reel-action-item ${isSaved ? 'save-active' : ''}`}>
                <button className="reel-action-btn" onClick={(e) => { e.stopPropagation(); handleSaveReel(reelId, !!item.is_saved_by_me); }}>
                  <span className="reel-action-icon">
                    <svg viewBox="0 0 24 24" width="28" height="28" fill={isSaved ? "#FFFFFF" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                    </svg>
                  </span>
                </button>
                <span className="reel-action-count">{isSaved ? "Saved" : "Save"}</span>
              </div>
            );
          })()}
          {type === 'share' && (
            <div className="reel-action-item">
              <button 
                type="button"
                className="reel-action-btn cursor-pointer transition-transform active:scale-90" 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  setClipToShare(item);
                  setClipShareSearch('');
                  setSentUserIds(new Set());
                  setShowClipShareModal(true);
                }}
                title="Share this Clip"
              >
                <span className="reel-action-icon">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: 'rotate(15deg) translateY(-2px)' }}>
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </span>
              </button>
              <span className="reel-action-count">{item.shares || 0}</span>
            </div>
          )}
          {type === 'settings' && (
            <div className="reel-action-item">
              <button className="reel-action-btn" onClick={(e) => { e.stopPropagation(); setShowSettingsSheet(true); }}>
                <span className="reel-action-icon">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="3" y1="6" x2="21" y2="6"></line>
                    <line x1="3" y1="12" x2="10" y2="12"></line>
                    <line x1="3" y1="18" x2="7" y2="18"></line>
                    <g transform="translate(10.4, 9.4) scale(0.55)" strokeWidth="2.72">
                      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </g>
                  </svg>
                </span>
              </button>
            </div>
          )}
          {type === 'creator' && (() => {
            const fallbackHandle = item.creator_handle || item.creator_name || 'user';
            const profile = getUserProfile(item.creator_id, {
              name: item.creator_name || 'User',
              username: fallbackHandle,
              avatar: getViewerAvatar(item.creator_handle, item.creator_name, item.creator_avatar),
              badge: null
            });
            
            const isSelf = item.creator_id === adminId || item.creator_id === localStorage.getItem('adminId');
            const isFollowed = followedCreators[item.creator_id];
            
            return (
              <button 
                className="reel-creator-pill pointer-events-auto" 
                style={{ appearance: 'none', background: 'transparent', border: 'none', padding: 0, margin: 0, position: 'relative', zIndex: 109, pointerEvents: 'auto' }}
                onClick={(e) => { 
                  e.stopPropagation(); 
                  const targetId = item.creator_id || profile.username;
                  if (onNavigateToProfile) onNavigateToProfile(targetId); 
                  else window.location.href = `/profile/${targetId}`; 
                }}
              >
                <img 
                  src={profile.avatar} 
                  alt="Creator" 
                  className="w-8 h-8 rounded-full border border-white/20 object-cover" 
                />
              </button>
            );
          })()}
          {type === 'caption' && (
            <div className="reel-bottom-info pointer-events-auto" style={{ position: 'relative', padding: 0, zIndex: 10 }}>
              <div className="reel-creator-line" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button 
                  className="reel-creator-handle" 
                  style={{ cursor: 'pointer', appearance: 'none', background: 'transparent', border: 'none', padding: 0, margin: 0, fontWeight: 'bold', position: 'relative', zIndex: 109, pointerEvents: 'auto' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    const targetId = item.creator_id || item.creator_name;
                    if (onNavigateToProfile) onNavigateToProfile(targetId);
                    else window.location.href = `/profile/${targetId}`;
                  }}
                >
                  @{item.creator_handle || slugifyText(item.creator_name || 'creator').replace(/-/g, '')}
                </button>
                {item.is_demo_creator && <span className="reel-category-badge">Demo</span>}
                {item.category && <span className="reel-category-badge">{item.category}</span>}
                {(() => {
                  const isSelf = item.creator_id === adminId || item.creator_id === localStorage.getItem('adminId');
                  const isFollowed = followedCreators[item.creator_id];
                  if (isSelf) return null;
                  return (
                    <button 
                      onClick={(e) => { e.stopPropagation(); toggleFollowCreator(item); }}
                      style={{
                        background: 'transparent',
                        border: '1px solid rgba(255,255,255,0.4)',
                        outline: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: isFollowed ? '40px' : '50px',
                        height: '24px',
                        position: 'relative',
                        overflow: 'hidden',
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                      }}
                      title={isFollowed ? "Unfollow" : "Follow"}
                    >
                      <span style={{
                        position: 'absolute',
                        left: isFollowed ? '10px' : '3px',
                        transition: 'left 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
                        fontSize: '14px',
                        filter: isFollowed ? 'none' : 'grayscale(100%) opacity(0.8)'
                      }}>🫱🏼</span>
                      <span style={{
                        position: 'absolute',
                        right: isFollowed ? '10px' : '3px',
                        transition: 'right 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
                        fontSize: '14px',
                        filter: isFollowed ? 'none' : 'grayscale(100%) opacity(0.8)'
                      }}>🫲🏼</span>
                      {isFollowed && (
                        <span style={{
                          position: 'absolute',
                          top: '2px',
                          animation: 'pulse 1.5s infinite',
                          fontSize: '10px'
                        }}>✨</span>
                      )}
                    </button>
                  );
                })()}
              </div>
              <p className="reel-caption-text">
                {(item.caption || item.excerpt || item.title || '').slice(0, 120)}
              </p>
              {item.tags && item.tags.length > 0 && (
                <div className="reel-hashtag-row">
                  {item.tags.slice(0, 4).map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </div>
              )}
            </div>
          )}
          {type === 'music' && (
            <div className="reel-audio-ticker pointer-events-auto" style={{ marginTop: '8px' }}>
              <span className="reel-audio-disc">🎵</span>
              <div className="reel-audio-text-wrap">
                <span className="reel-audio-text">
                  {item.music_title || 'Original audio'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };


  const language = localStorage.getItem('socialAppLanguage') || 'en';
  const t = (key, lang) => {
     const translation = tAll[key];
     if (!translation) return key;
     return typeof translation === 'object' ? translation[lang] || translation['en'] : translation;
  };
  const siteSettings = { site_name: 'Seen.Ly' };


  const isMobile = window.innerWidth <= 768;
  const adminToken = null; // Removed admin actions from client Reels viewer
  const videoUploadState = { state: 'idle', message: '' };
  const [reelCreatorMode, setReelCreatorMode] = useState('auto');
  const reelUploadInputRef = useRef(null);
  const reelUploadProgress = 0;
  const { followedCreators, toggleFollow, likedTracking, setLiked, toggleLike } = useSocialStore();

  const toggleFollowCreator = async (item) => {
    if (!adminId || !token) {
      onRequireLogin && onRequireLogin();
      return;
    }
    const creatorId = item.creator_id || '69d663c300013ae31bb4';
    if (adminId === creatorId) return;

    // Use global store for UI caching
    toggleFollow(creatorId, !!item.is_following_creator);

    try {
      await fetch(`${GO_API_URL}/api/users/${creatorId}/follow`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (e) {
      console.error(e);
    }
  };
  const handleReelLike = async (item) => {
    if (likedTracking[item._id]?.liked) return; // User already liked locally
    
    // Optistic UI update using global cache
    setLiked(item._id, (item.likes || 0) + 1);

    try {
      const res = await fetch(`${GO_API_URL}/api/reels/${item._id}/like`, { method: 'POST' });
      if (!res.ok) throw new Error('Like failed');
    } catch (e) {
      console.error(e);
      // Revert optimism if failed
      setLiked(item._id, item.likes || 0, false);
    }
  };
  const handleReelFileUpload = () => {};
  const navigateTo = () => { /* Handle back navigation nicely if needed */ };
  const openReel = () => {};
  const shareReel = () => {};
  const deleteReel = async () => {
    if (!onDelete) return;
    const item = reels[activeReelIndex];
    if (!item) return;
    const reelId = item.id || item._id;
    if (!window.confirm('Delete this clip permanently?')) return;
    onDelete(reelId);
  };
  const formatCompactNumber = (n) => {
    if (!n) return '0';
    return Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  };
  const slugifyText = (t) => (typeof t === 'string' ? t : '').toLowerCase().replace(/\s+/g, '-');
  const reelsUrlInput = '';

  const reels = Array.isArray(fallbackData) ? fallbackData : [];
  const reelItems = reels;
  const currentPageKey = 'videos';

  const [activeReelIndex, setActiveReelIndex] = useState(() => {
    if (initialIndex > 0) return initialIndex;
    try {
      const saved = sessionStorage.getItem('seen.ly_last_reel_idx');
      if (saved !== null) return parseInt(saved, 10);
    } catch(e) {}
    return initialIndex || 0;
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('seen.ly_last_reel_idx', activeReelIndex.toString());
    } catch(e) {}
  }, [activeReelIndex]);

  const [reelsMuted, setReelsMuted] = useState(false);
  const [viewedCount, setViewedCount] = useState(0);

  const [savedReels, setSavedReels] = useState({}); // { [reelId]: boolean }

  const [isHUDEditMode, setIsHUDEditMode] = useState(false);
  const [visualHud, setVisualHud] = useState(DEFAULT_VISUAL_HUD);
  const [selectedHudItem, setSelectedHudItem] = useState(null);

  const visualDragRef = useRef({
    isDragging: false,
    id: null,
    startX: 0,
    startY: 0,
    startItemX: 0,
    startItemY: 0
  });

  const handleVisualHUDSave = () => {
    localStorage.setItem('CLIPS_VISUAL_HUD_V5', JSON.stringify(visualHud));
    setIsHUDEditMode(false);
    setSelectedHudItem(null);
  };

  const resetVisualHUD = () => {
    setVisualHud(DEFAULT_VISUAL_HUD);
  };
  
  const clearVisualHUD = () => {
    setVisualHud(prev => prev.map(item => ({ ...item, visible: false })));
  };

  const toggleVisualItemVisibility = (type) => {
    setVisualHud(prev => {
      const exists = prev.find(i => i.type === type);
      if (exists) {
        return prev.map(i => i.type === type ? { ...i, visible: !i.visible } : i);
      }
      return [...prev, { id: type + Date.now(), type, x: 50, y: 50, visible: true }];
    });
  };

  const onVisualPointerDown = (e, id) => {
    if (!isHUDEditMode) return;
    e.stopPropagation();
    setSelectedHudItem(id);
    
    const item = visualHud.find(z => z.id === id);
    if (!item) return;

    visualDragRef.current = {
      isDragging: true,
      id,
      startX: e.clientX,
      startY: e.clientY,
      startItemX: item.x,
      startItemY: item.y
    };

    window.addEventListener('pointermove', onVisualPointerMove);
    window.addEventListener('pointerup', onVisualPointerUp);
  };

  const onVisualPointerMove = (e) => {
    const drag = visualDragRef.current;
    if (!drag.isDragging || !drag.id) return;

    const container = document.querySelector('.reel-active .reel-video-wrap');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const dx = ((e.clientX - drag.startX) / rect.width) * 100;
    const dy = ((e.clientY - drag.startY) / rect.height) * 100;

    let newX = drag.startItemX + dx;
    let newY = drag.startItemY + dy;
    newX = Math.max(0, Math.min(newX, 95));
    newY = Math.max(0, Math.min(newY, 95));

    setVisualHud(prev => prev.map(i => i.id === drag.id ? { ...i, x: newX, y: newY } : i));
  };

  const onVisualPointerUp = () => {
    visualDragRef.current.isDragging = false;
    window.removeEventListener('pointermove', onVisualPointerMove);
    window.removeEventListener('pointerup', onVisualPointerUp);
  };

  useEffect(() => {
    const fetchVisualZones = () => {
      const stored = localStorage.getItem('CLIPS_VISUAL_HUD_V3');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setVisualHud(parsed);
            return;
          }
        } catch(e) {}
      }
      setVisualHud(DEFAULT_VISUAL_HUD);
    };
    fetchVisualZones();
    window.addEventListener('visualHudLayoutUpdated', fetchVisualZones);
  return () => window.removeEventListener('visualHudLayoutUpdated', fetchVisualZones);
  }, []);

  const handleLikeReel = async (reelId, initialLikes, isLikedByMe) => {
    if (!adminId || !token) {
      onRequireLogin && onRequireLogin();
      return;
    }
    
    toggleLike(reelId, initialLikes, isLikedByMe);

    try {
      await fetch(`${GO_API_URL}/api/interactions/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ target_id: reelId, target_type: 'reel' })
      });

      // God Mode Telemetry
      fetch(`${GO_API_URL}/api/telemetry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: adminId,
          video_id: reelId,
          action_type: 'like'
        })
      }).catch(e => console.warn('Telemetry error', e));
    } catch (e) {
      console.error(e);
      // Revert on error
      toggleLike(reelId, initialLikes, !isLikedByMe);
    }
  };

  const handleSaveReel = async (reelId, isSavedByMe) => {
    if (!adminId || !token) {
      onRequireLogin && onRequireLogin();
      return;
    }

    setSavedReels(prev => {
      const currentLiked = prev[reelId] !== undefined ? prev[reelId] : isSavedByMe;
      return {
        ...prev,
        [reelId]: !currentLiked
      };
    });

    try {
      await fetch(`${API_URL}/api/interactions/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ target_id: reelId, target_type: 'reel' })
      });
    } catch (e) {
      console.error(e);
    }
  };
  
  const handleSendClipToUser = async (targetUser) => {
    if (!clipToShare || !targetUser) return;
    const currentAdminId = adminId || localStorage.getItem('adminId');
    const targetUserId = targetUser.id || targetUser._id;
    if (!targetUserId || targetUserId === currentAdminId) return;

    // ⚡ 0ms INSTANT OPTIMISTIC UI: Mark as sent immediately so button responds with 0 latency
    setSentUserIds(prev => new Set([...prev, targetUserId]));
    window.dispatchEvent(new CustomEvent('new-chat-created', { detail: { targetUserId, targetUser } }));
    if (navigator.vibrate) navigator.vibrate(30);

    const clipPayload = {
      id: clipToShare._id || clipToShare.id,
      title: clipToShare.title || '',
      caption: clipToShare.caption || clipToShare.excerpt || '',
      cover_image_url: clipToShare.cover_image_url || clipToShare.video_url,
      video_url: clipToShare.video_url,
      creator_name: clipToShare.creator_name || 'Dancer',
      creator_handle: clipToShare.creator_handle || clipToShare.creator_name || 'dancer',
      duration: clipToShare.duration || 15,
      is_reel: true
    };

    const messageString = `[SHARED_POST:${JSON.stringify(clipPayload)}]`;

    // Execute network delivery asynchronously without blocking UI
    (async () => {
      try {
        // 1. Get or create direct chat in Supabase
        const { data: myCP } = await supabase.from('chat_participants').select('chat_id').eq('user_id', currentAdminId);
        const { data: otherCP } = await supabase.from('chat_participants').select('chat_id').eq('user_id', targetUserId);

        const myIds = (myCP || []).map(c => c.chat_id);
        const otherIds = (otherCP || []).map(c => c.chat_id);
        const common = myIds.filter(id => otherIds.includes(id));

        let targetChatId = null;
        if (common.length > 0) {
          targetChatId = common[0];
        } else {
          const { data: newChat } = await supabase.from('chats').insert({ is_group: false }).select().single();
          if (newChat) {
            targetChatId = newChat.id;
            await supabase.from('chat_participants').insert([
              { chat_id: newChat.id, user_id: currentAdminId },
              { chat_id: newChat.id, user_id: targetUserId }
            ]);
          }
        }

        if (targetChatId) {
          // 2. Insert message into Supabase
          await supabase.from('messages').insert({
            chat_id: targetChatId,
            sender_id: currentAdminId,
            content: messageString,
            is_e2ee: false,
            status: 'sent'
          });

          // 3. Broadcast to global channel
          const globalChan = supabase.channel('global_messages_feed');
          globalChan.send({
            type: 'broadcast',
            event: 'incoming_chat_msg',
            payload: {
              chat_id: targetChatId,
              sender_id: currentAdminId,
              content: messageString,
              snippet: "🎬 Shared Clip",
              created_at: new Date().toISOString()
            }
          }).catch(() => {});
        }
      } catch (err) {
        console.warn("Async share clip error:", err);
      }
    })();
  };

  const toggleReelsMute = (e) => {
    if (e) e.stopPropagation();
    setReelsMuted(!reelsMuted);
  };

  const [reelPaused, setReelPaused] = useState(new Set());
  const [isStoryPage, setIsStoryPage] = useState(false);
  const [routeStory, setRouteStory] = useState(null);
  const [selectedStory, setSelectedStory] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);
  
  const [showClipShareModal, setShowClipShareModal] = useState(false);
  const [clipToShare, setClipToShare] = useState(null);
  const [clipShareSearch, setClipShareSearch] = useState('');
  const [dynamicSearchedUsers, setDynamicSearchedUsers] = useState([]);
  const [sentUserIds, setSentUserIds] = useState(new Set());

  // Dynamic live search for dancers in Clips Share Modal
  useEffect(() => {
    if (!clipShareSearch || clipShareSearch.trim().length < 2) {
      setDynamicSearchedUsers([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const query = clipShareSearch.trim();
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url')
          .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
          .limit(10);

        if (!error && data) {
          const mapped = data.map(d => ({
            id: d.id,
            _id: d.id,
            name: d.display_name,
            display_name: d.display_name,
            username: d.username,
            avatar_url: d.avatar_url
          }));
          setDynamicSearchedUsers(mapped);
        }
      } catch (e) {
        console.warn('Share modal user search error:', e);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [clipShareSearch]);

  const [isCopiedLink, setIsCopiedLink] = useState(false);

  const [showComments, setShowComments] = useState(false);
  const [selectedReelForComments, setSelectedReelForComments] = useState(null);
  const [showReportSheet, setShowReportSheet] = useState(false);
  const [reportReelId, setReportReelId] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [activeDropdownIndex, setActiveDropdownIndex] = useState(null);
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);


  const reelsContainerRef = useRef(null);
  const reelVideoRefs = useRef({});
  const reelSeenlyVideoRefs = useRef({});
  const hasUnlockedVideoAudioRef = useRef(false);
  const reelMusicAudioRef = useRef(new Audio());

  // Background Music Sync for Reels with attached music
  useEffect(() => {
    if (currentPageKey !== 'videos') {
      if (reelMusicAudioRef.current) reelMusicAudioRef.current.pause();
      return;
    }

    const currentItem = (reelItems && reelItems[activeReelIndex]) || (fallbackData && fallbackData[activeReelIndex]);
    const musicUrl = currentItem?.music_url;
    const isPaused = reelPaused.has(activeReelIndex);
    const activeVideo = reelVideoRefs.current[activeReelIndex];

    if (musicUrl && !isPaused && !reelsMuted) {
      if (reelMusicAudioRef.current.src !== musicUrl) {
        reelMusicAudioRef.current.src = musicUrl;
        reelMusicAudioRef.current.loop = true;
        try {
          reelMusicAudioRef.current.currentTime = Number(currentItem.music_start_time) || 0;
        } catch (e) {}
      }
      reelMusicAudioRef.current.muted = false;
      reelMusicAudioRef.current.volume = currentItem.music_volume !== undefined ? Number(currentItem.music_volume) : 1;
      reelMusicAudioRef.current.play().catch(() => {});

      // Synchronize exact video time with song offset
      if (activeVideo) {
        activeVideo.volume = currentItem.video_volume !== undefined ? Number(currentItem.video_volume) : 0;
        const syncAudio = () => {
          if (reelMusicAudioRef.current && !reelsMuted) {
            const offset = Number(currentItem.music_start_time) || 0;
            const targetTime = offset + activeVideo.currentTime;
            if (Math.abs(reelMusicAudioRef.current.currentTime - targetTime) > 0.4) {
              reelMusicAudioRef.current.currentTime = targetTime;
            }
          }
        };
        activeVideo.addEventListener('timeupdate', syncAudio);
        return () => activeVideo.removeEventListener('timeupdate', syncAudio);
      }
    } else {
      if (reelMusicAudioRef.current) {
        reelMusicAudioRef.current.pause();
      }
    }
  }, [activeReelIndex, reelPaused, currentPageKey, reelsMuted, reelItems, fallbackData]);

  useEffect(() => {
    if (false) {
      hasUnlockedVideoAudioRef.current = false;
      return;
    }

    const unlockAudio = () => {
      if (hasUnlockedVideoAudioRef.current) return;
      hasUnlockedVideoAudioRef.current = true;
      setReelsMuted(false);

      const activeVideo = reelVideoRefs.current[activeReelIndex];
      if (activeVideo) {
        activeVideo.muted = false;
        activeVideo.volume = 1;
        activeVideo.play().catch(() => {});
      }

      const activeIframe = reelSeenlyVideoRefs.current[activeReelIndex];
      if (activeIframe) {
        syncSeenlyVideoPlaybackState(activeIframe, { shouldMute: false, shouldPlay: true });
      }

      const currentItem = (reelItems && reelItems[activeReelIndex]) || (fallbackData && fallbackData[activeReelIndex]);
      if (currentItem?.music_url && reelMusicAudioRef.current) {
        reelMusicAudioRef.current.muted = false;
        reelMusicAudioRef.current.volume = 1;
        reelMusicAudioRef.current.play().catch(() => {});
      }
    };

    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, [currentPageKey, activeReelIndex, reelItems, fallbackData]);

  useEffect(() => {
    if (!reelsContainerRef.current) return;
    const targetIdx = initialIndex || 0;
    const targetEl = reelsContainerRef.current.querySelector(`[data-reel-idx="${targetIdx}"]`);
    if (targetEl) {
      targetEl.scrollIntoView();
      setActiveReelIndex(targetIdx);
    }
  }, [initialIndex]);

  // Reels: IntersectionObserver for active reel detection + native video play/pause
  useEffect(() => {
    if (currentPageKey !== 'videos') {
      setActiveReelIndex(0);
      return;
    }
    const container = reelsContainerRef.current;
    if (!container) return;
    const frames = Array.from(container.querySelectorAll('.reel-frame'));
    if (!frames.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = parseInt(entry.target.dataset.reelIdx, 10);
            if (!isNaN(idx)) setActiveReelIndex(idx);
          }
        });
      },
      { root: container, threshold: 0.6 }
    );
    frames.forEach((f) => observer.observe(f));
    return () => observer.disconnect();
  }, [currentPageKey, fallbackData.length]);

  // God Mode Telemetry: Watch Time Tracker
  const watchStartTimeRef = useRef(Date.now());
  const prevReelIndexRef = useRef(activeReelIndex);

  useEffect(() => {
    if (activeReelIndex !== prevReelIndexRef.current) {
      const watchTimeMs = Date.now() - watchStartTimeRef.current;
      const prevReel = fallbackData[prevReelIndexRef.current];
      
      if (prevReel && adminId && watchTimeMs > 500) {
        fetch(`${GO_API_URL}/api/telemetry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: adminId,
            video_id: prevReel.id || prevReel._id,
            action_type: 'view',
            watch_time_ms: watchTimeMs,
            video_duration_ms: prevReel.duration_ms || 15000 // Approximate if missing
          })
        }).catch(e => console.warn('Telemetry error', e));
      }

      watchStartTimeRef.current = Date.now();
      prevReelIndexRef.current = activeReelIndex;
    }
  }, [activeReelIndex, fallbackData, adminId]);

  // Sync play/pause strictly to activeReelIndex (using refs for performance)
  useEffect(() => {
    if (currentPageKey !== 'videos') return;

    // Pause/mute all non-active native videos via refs
    Object.entries(reelVideoRefs.current).forEach(([idxStr, videoEl]) => {
      const idx = Number(idxStr);
      if (!videoEl || Number.isNaN(idx)) return;
      const isActive = idx === activeReelIndex;
      videoEl.muted = isActive ? reelsMuted : true;
      if (isActive && !reelPaused.has(idx)) {
        if (videoEl.paused) {
          const playPromise = videoEl.play();
          if (playPromise !== undefined) {
            playPromise.catch(e => {
              if (e.name !== 'AbortError') {
                console.warn("Auto-play prevented:", e);
              }
            });
          }
        }
      } else if (!isActive) {
        if (!videoEl.paused) videoEl.pause();
        try { videoEl.currentTime = 0; } catch(e) {}
      }
    });

    // Sync Seenly Video iframes via refs
    Object.entries(reelSeenlyVideoRefs.current).forEach(([idxStr, iframeEl]) => {
      const idx = Number(idxStr);
      if (!iframeEl || Number.isNaN(idx)) return;
      const isActive = idx === activeReelIndex;
      if (isActive && !reelPaused.has(idx)) {
        syncSeenlyVideoPlaybackState(iframeEl, { shouldMute: reelsMuted, shouldPlay: true });
      } else if (!isActive) {
        postSeenlyVideoCommand(iframeEl, 'stopVideo');
        syncSeenlyVideoPlaybackState(iframeEl, { shouldMute: true, shouldPlay: false });
      }
    });
  }, [activeReelIndex, reelPaused, currentPageKey, reelsMuted]);

  // Sync mute state to all native video elements in reels (using refs for performance)
  useEffect(() => {
    if (currentPageKey !== 'videos') return;
    Object.entries(reelVideoRefs.current).forEach(([idxStr, videoEl]) => {
      const idx = Number(idxStr);
      if (!videoEl || Number.isNaN(idx)) return;
      videoEl.muted = idx === activeReelIndex ? reelsMuted : true;
    });
    Object.entries(reelSeenlyVideoRefs.current).forEach(([idxStr, iframeEl]) => {
      const idx = Number(idxStr);
      if (!iframeEl || Number.isNaN(idx)) return;
      syncSeenlyVideoAudioState(iframeEl, idx === activeReelIndex ? reelsMuted : true);
    });
  }, [reelsMuted, currentPageKey, activeReelIndex]);

  const executeGesture = (action, item, videoRef, ytRef, idx, isSeenlyVideo, isPaused) => {
    if (!action || action === 'none') return;
    
    if (action === 'play_pause') {
      if (!isSeenlyVideo && videoRef) {
        if (videoRef.paused) {
          videoRef.play().catch(() => {});
          if (item?.music_url && !reelsMuted && reelMusicAudioRef.current) {
            reelMusicAudioRef.current.play().catch(() => {});
          }
          setReelPaused((prev) => { const n = new Set(prev); n.delete(idx); return n; });
        } else {
          videoRef.pause();
          if (reelMusicAudioRef.current) {
            reelMusicAudioRef.current.pause();
          }
          setReelPaused((prev) => { const n = new Set(prev); n.add(idx); return n; });
        }
      } else if (isSeenlyVideo && ytRef) {
        if (isPaused) {
          postSeenlyVideoCommand(ytRef, 'playVideo');
          setReelPaused((prev) => { const n = new Set(prev); n.delete(idx); return n; });
        } else {
          postSeenlyVideoCommand(ytRef, 'pauseVideo');
          setReelPaused((prev) => { const n = new Set(prev); n.add(idx); return n; });
        }
      }
    } else if (action === 'mute_unmute') {
      setReelsMuted(prev => !prev);
    } else if (action === 'like') {
      const reelId = item._id || item.id;
      const initialLikes = item.likes || 0;
      const isLikedByMe = !!item.is_liked_by_me;
      handleLikeReel(reelId, initialLikes, isLikedByMe);
    } else if (action === 'open_comments') {
      setSelectedReelForComments(item._id);
      setShowComments(true);
    } else if (action === 'next') {
      const container = reelsContainerRef.current;
      if (container) {
        const nextEl = container.querySelector(`[data-reel-idx="${idx + 1}"]`);
        if (nextEl) nextEl.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (action === 'prev') {
      const container = reelsContainerRef.current;
      if (container) {
        const prevEl = container.querySelector(`[data-reel-idx="${idx - 1}"]`);
        if (prevEl) prevEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, overflow: 'hidden', backgroundColor: '#000' }}>
      <div className="reels-container" ref={reelsContainerRef} style={{ width: '100%', height: '100%', overflowY: isHUDEditMode ? 'hidden' : 'auto', background: '#000' }}>
        {reelItems.length === 0 && (
          <div className="flex flex-col w-full h-[100dvh] bg-[#0c0514] p-5 justify-end pb-24 relative overflow-hidden select-none z-50">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent animate-pulse" />
            <div className="flex items-center gap-3 mb-4 z-10">
              <div className="w-12 h-12 rounded-full bg-white/10 animate-pulse border border-white/5" />
              <div className="flex flex-col gap-2">
                <div className="w-32 h-4 rounded-md bg-white/10 animate-pulse" />
                <div className="w-20 h-3 rounded-md bg-white/10 animate-pulse" />
              </div>
            </div>
            <div className="w-4/5 h-3.5 rounded-md bg-white/10 mb-2 z-10 animate-pulse" />
            <div className="w-3/5 h-3.5 rounded-md bg-white/10 z-10 animate-pulse" />
          </div>
        )}
        {reelItems.map((item, idx) => {
          const embed = getEmbedSource(item.video_url);
          const isSeenlyVideo = embed.type === 'seenly-video';
          const isSeenlySocial = embed.type === 'seenly';
          const isActive = activeReelIndex === idx;
          const isPaused = reelPaused.has(idx);
          const creatorInitial = (typeof item.creator_name === 'string' ? item.creator_name : 'A').charAt(0).toUpperCase();
          const creatorAvatar = item.creator_avatar || '';
          const isNearActive = idx >= activeReelIndex - REEL_KEEP_BEHIND && idx <= activeReelIndex + REEL_PRELOAD_AHEAD;
          const shouldWarm = isNearActive;
          const showPoster = Math.abs(idx - activeReelIndex) <= 2;

          if (!isNearActive) {
            return (
              <div
                key={item.id || idx}
                className="reel-frame"
                data-reel-idx={idx}
                style={{
                  width: '100%',
                  height: '100%',
                  flexShrink: 0,
                  position: 'relative',
                  scrollSnapAlign: 'start',
                  backgroundColor: '#000'
                }}
              >
                {showPoster && item.cover_image_url && (
                  <div
                    style={{
                      position: 'absolute', top: 0, bottom: 0, left: 0, right: 0,
                      backgroundImage: `url(${resolveMediaUrl(item.cover_image_url)})`,
                      backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.3
                    }}
                  />
                )}
              </div>
            );
          }

          return (
            <div
              key={item.id || idx}
              className={`reel-frame${isActive ? ' reel-active' : ''}`}
              data-reel-idx={idx}
              style={{
                width: '100%',
                height: '100%',
                flexShrink: 0,
                position: 'relative',
                scrollSnapAlign: 'start',
              }}
            >
              <div
                className="reel-video-wrap"
                style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 1 }}
                onPointerDown={(e) => {
                  if (isHUDEditMode && isActive) return;
                  if (e.target.closest('button') || e.target.closest('.pointer-events-auto')) return;

                  const currentTarget = e.currentTarget;
                  const v = reelVideoRefs.current[idx];
                  const y = reelSeenlyVideoRefs.current[idx];
                  
                  let touchStartX = e.clientX;
                  let touchStartY = e.clientY;
                  let touchStartTime = Date.now();

                  const handlePointerUp = (upEvent) => {
                    window.removeEventListener('pointerup', handlePointerUp);
                    
                    let touchEndX = upEvent.clientX;
                    let touchEndY = upEvent.clientY;
                    let touchEndTime = Date.now();
                    let duration = touchEndTime - touchStartTime;
                    let dx = touchEndX - touchStartX;
                    let dy = touchEndY - touchStartY;
                    
                    let gesture = 'singleTap';
                    if (duration < 300 && Math.abs(dx) < 20 && Math.abs(dy) < 20) {
                      const lastTap = window.lastVideoTapTime || 0;
                      if (touchEndTime - lastTap < 300) {
                        gesture = 'doubleTap';
                        window.lastVideoTapTime = 0;
                      } else {
                        window.lastVideoTapTime = touchEndTime;
                        setTimeout(() => {
                          if (window.lastVideoTapTime === touchEndTime) {
                            processGesture('singleTap');
                          }
                        }, 300);
                        return;
                      }
                    } else if (duration < 500) {
                      if (Math.abs(dx) > Math.abs(dy)) {
                        if (dx > 50) gesture = 'swipeRight';
                        else if (dx < -50) gesture = 'swipeLeft';
                      } else {
                        if (dy > 50) gesture = 'swipeDown';
                        else if (dy < -50) gesture = 'swipeUp';
                      }
                    }

                    processGesture(gesture);
                    
                    function processGesture(detectedGesture) {
                      let action = 'none';
                      if (detectedGesture === 'singleTap') action = 'play_pause';
                      else if (detectedGesture === 'doubleTap') action = 'like';
                      else if (detectedGesture === 'swipeLeft') action = 'profile';

                      if (action !== 'none') {
                        executeGesture(action, item, v, y, idx, isSeenlyVideo, isPaused);
                      }
                    }
                  };
                  
                  window.addEventListener('pointerup', handlePointerUp);
                }}
              >
                {isHUDEditMode && isActive && (
                  <div className="absolute inset-0 z-50 pointer-events-none border-4 border-dashed border-[#FF2D55]/50 flex flex-col justify-between">
                    <div className="p-2 sm:p-4 bg-black/80 backdrop-blur-md pointer-events-auto border-b border-white/20 flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                        <span className="text-white font-black italic tracking-wider text-sm">VISUAL HUD EDITOR</span>
                        <div className="flex gap-2">
                          <button onClick={(e) => { e.stopPropagation(); clearVisualHUD(); }} className="px-3 py-1.5 bg-gray-500/30 hover:bg-gray-500/50 text-white rounded font-bold text-xs cursor-pointer">Clear All</button>
                          <button onClick={(e) => { e.stopPropagation(); resetVisualHUD(); }} className="px-3 py-1.5 bg-gray-500/30 hover:bg-gray-500/50 text-white rounded font-bold text-xs cursor-pointer">Reset</button>
                          <button onClick={(e) => { e.stopPropagation(); handleVisualHUDSave(); }} className="px-3 py-1.5 bg-[#FF2D55] hover:bg-[#ff1a47] text-white rounded font-bold text-xs shadow-[0_0_10px_rgba(255,45,85,0.5)] cursor-pointer">Save & Exit</button>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
                        {Object.entries(HUD_COMPONENTS_MAP).map(([type, config]) => {
                          const isVisible = visualHud.find(v => v.type === type)?.visible;
                          return (
                            <button
                              key={type}
                              onClick={(e) => { e.stopPropagation(); toggleVisualItemVisibility(type); }}
                              className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full border ${isVisible ? 'border-[#FF2D55] bg-[#FF2D55]/20 text-[#FF2D55]' : 'border-white/20 bg-white/10 text-white/50 hover:bg-white/20 hover:text-white'}`}
                            >
                              <span className="text-sm">{config.icon}</span>
                              <span className="text-[10px] font-bold uppercase">{config.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="text-[9px] text-white/50 text-center font-bold">DRAG ITEMS TO MOVE THEM AROUND THE SCREEN</div>
                    </div>
                  </div>
                )}
                
                {isSeenlyVideo ? (
                  (isActive || shouldWarm) ? (
                    <>
                    <iframe
                      ref={(el) => {
                        if (el) reelSeenlyVideoRefs.current[idx] = el;
                      }}
                      onLoad={(event) => {
                        const iframeEl = event.currentTarget;
                        const shouldMute = isActive ? reelsMuted : true;
                        syncSeenlyVideoPlaybackState(iframeEl, {
                          shouldMute,
                          shouldPlay: isActive && !isPaused,
                        });
                      }}
                      src={`${embed.src}?autoplay=1&mute=${reelsMuted ? 1 : 0}&loop=1&playlist=${embed.id}&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&fs=0&disablekb=1&vq=small&enablejsapi=1&origin=${window.location.origin}`}
                      title={item.title}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="reel-iframe"
                    />
                    <div className="reel-seenly-video-logo-mask" aria-hidden="true">
                      <span>{siteSettings.site_name || 'Website'}</span>
                    </div>
                    </>
                  ) : (
                    <div
                      className="reel-cover-fallback"
                      style={{ backgroundImage: `url(https://img.seenly-video.com/vi/${embed.id}/hqdefault.jpg)` }}
                    />
                  )
                ) : isSeenlySocial ? (
                  (isActive || shouldWarm) ? (
                    <iframe
                      src={`${embed.src}?autoplay=${isActive ? 1 : 0}`}
                      title={item.title}
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      allowFullScreen
                      className="reel-iframe"
                    />
                  ) : (
                    <div
                      className="reel-cover-fallback"
                      style={{ backgroundImage: `url(${resolveMediaUrl(item.cover_image_url)})` }}
                    />
                  )
                ) : embed.type === 'video' && item.video_url ? (
                  (isActive || shouldWarm) ? (
                    <>
                      <HardwareManagedVideo
                        onVideoRef={(el) => {
                          if (el) {
                            reelVideoRefs.current[idx] = el;
                          } else {
                            delete reelVideoRefs.current[idx];
                          }
                        }}
                        src={resolveMediaUrl(item.video_url)}
                        isActive={isActive}
                        isMuted={reelsMuted}
                        volume={item.music_url ? (item.video_volume !== undefined ? Number(item.video_volume) : 0) : 1}
                        poster={item.cover_image_url ? resolveMediaUrl(item.cover_image_url) : undefined}
                        onLoadedMetadata={(event) => {
                          const v = item.music_url ? (item.video_volume !== undefined ? Number(item.video_volume) : 0) : 1;
                          event.currentTarget.volume = v;
                        }}
                        onWaiting={(e) => {
                          e.currentTarget.parentElement.classList.add('video-is-buffering');
                        }}
                        onPlaying={(e) => {
                          e.currentTarget.parentElement.classList.remove('video-is-buffering');
                          setReelPaused(prev => {
                            if (!prev.has(idx)) return prev;
                            const next = new Set(prev);
                            next.delete(idx);
                            return next;
                          });
                        }}
                        onPause={(e) => {
                          if (isActive && !e.currentTarget.ended) {
                            setReelPaused(prev => {
                              if (prev.has(idx)) return prev;
                              const next = new Set(prev);
                              next.add(idx);
                              return next;
                            });
                          }
                        }}
                      />
                      <div className="video-buffer-spinner"></div>
                    </>
                  ) : (
                    <div
                      className="reel-cover-fallback w-full h-full relative bg-[#0c0514]"
                      style={item.cover_image_url ? { backgroundImage: `url(${resolveMediaUrl(item.cover_image_url)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
                    >
                      {!item.cover_image_url && <div className="absolute inset-0 bg-gradient-to-tr from-purple-950/20 via-[#150724] to-[#0a0212] animate-pulse" />}
                    </div>
                  )
                ) : (
                  <div
                    className="reel-cover-fallback w-full h-full relative bg-[#0c0514]"
                    style={item.cover_image_url ? { backgroundImage: `url(${resolveMediaUrl(item.cover_image_url)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
                  >
                    {!item.cover_image_url && <div className="absolute inset-0 bg-gradient-to-tr from-purple-950/20 via-[#150724] to-[#0a0212] animate-pulse" />}
                  </div>
                )}
                {isPaused && (
                  <div className="reel-pause-indicator pointer-events-none transition-opacity duration-200">
                    <div className="w-14 h-14 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-lg animate-in fade-in zoom-in duration-150">
                      <svg viewBox="0 0 24 24" fill="white" width="24" height="24" className="ml-0.5 opacity-90">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                )}
              </div>

              <div className="reel-top-overlay" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'absolute', top: '0px', left: '10px', right: '10px', zIndex: 10 }}>
                <div style={{ display: 'flex', gap: '4px', alignItems: 'center', marginLeft: '-5px' }}>
                  <div className="reel-watermark-logo" style={{
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '4px', 
                    padding: '4px 10px 4px 6px',
                    borderRadius: '20px'
                  }}>
                    <span style={{ 
                      fontFamily: "'Dancing Script', cursive", 
                      fontWeight: '700', 
                      fontSize: '32px', 
                      color: '#FFFFFF',
                      pointerEvents: 'none',
                      letterSpacing: '1px',
                      textShadow: '0 0 2px rgba(100,100,100,0.9), 0 0 4px rgba(100,100,100,0.8), 0 0 6px rgba(100,100,100,0.7)'
                    }}>Clips</span>
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', pointerEvents: 'auto', position: 'relative' }}>
                  {/* Top-right settings icon permanently removed */}
                </div>
              </div>

              {/* UNIFIED STREAMLINED REELS HUD (Creator, Caption, Music, Actions) */}
              {isActive && (
                <>
                  {/* Left Bottom Info: Avatar + Handle + Follow + Caption + Tags + Music Ticker */}
                  {(() => {
                    const fallbackHandle = item.creator_handle || item.creator_name || 'user';
                    const profile = getUserProfile(item.creator_id, {
                      name: item.creator_name || 'User',
                      username: fallbackHandle,
                      avatar: getViewerAvatar(item.creator_handle, item.creator_name, item.creator_avatar),
                      badge: null
                    });
                    const isFollowed = followedCreators[item.creator_id];
                    const isSelf = item.creator_id === adminId || item.creator_id === localStorage.getItem('adminId');

                    return (
                      <div 
                        className="reel-bottom-info pointer-events-auto"
                        style={{
                          position: 'absolute',
                          left: '12px',
                          right: '68px',
                          bottom: 'calc(46px + env(safe-area-inset-bottom, 0px))',
                          zIndex: 20,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '5px',
                          pointerEvents: 'auto',
                          textAlign: 'left'
                        }}
                      >
                        {/* 1. Creator Line: Avatar + Username + Badges + Follow */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'nowrap' }}>
                          <button 
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              const targetId = item.creator_id || profile.username;
                              if (onNavigateToProfile) onNavigateToProfile(targetId); 
                              else window.location.href = `/profile/${targetId}`; 
                            }}
                            style={{ background: 'none', border: 'none', padding: 0, margin: 0, cursor: 'pointer', flexShrink: 0 }}
                          >
                            <img 
                              src={profile.avatar} 
                              alt="Creator" 
                              className="w-9 h-9 rounded-full border border-white/40 object-cover shadow-md" 
                            />
                          </button>

                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              const targetId = item.creator_id || item.creator_name;
                              if (onNavigateToProfile) onNavigateToProfile(targetId);
                              else window.location.href = `/profile/${targetId}`;
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              margin: 0,
                              cursor: 'pointer',
                              color: '#FFFFFF',
                              fontWeight: 'bold',
                              fontSize: '13px',
                              textShadow: '0 1px 4px rgba(0,0,0,0.8)',
                              maxWidth: '130px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            @{item.creator_handle || slugifyText(item.creator_name || 'creator').replace(/-/g, '')}
                          </button>

                          {item.is_demo_creator && <span className="reel-category-badge">Demo</span>}
                          {item.category && <span className="reel-category-badge">{item.category}</span>}

                          {/* Follow Button */}
                          {!isSelf && item.creator_id && (
                            <button 
                              onClick={(e) => { e.stopPropagation(); toggleFollowCreator(item); }}
                              style={{
                                background: isFollowed ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.25)',
                                border: '1px solid rgba(255,255,255,0.5)',
                                borderRadius: '12px',
                                padding: '2px 8px',
                                fontSize: '10px',
                                fontWeight: 'bold',
                                color: '#FFFFFF',
                                cursor: 'pointer',
                                backdropFilter: 'blur(8px)',
                                textShadow: '0 1px 2px rgba(0,0,0,0.6)',
                                flexShrink: 0
                              }}
                            >
                              {isFollowed ? 'Following' : '+ Follow'}
                            </button>
                          )}
                        </div>

                        {/* 2. Caption Line */}
                        {(item.caption || item.title || item.excerpt) && (
                          <p 
                            style={{
                              color: '#FFFFFF',
                              fontSize: '12px',
                              fontWeight: '500',
                              lineHeight: '1.3',
                              textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                              margin: 0,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden'
                            }}
                          >
                            {item.caption || item.title || item.excerpt}
                          </p>
                        )}

                        {/* 3. Hashtags */}
                        {item.tags && item.tags.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                            {item.tags.slice(0, 3).map(tag => (
                              <span key={tag} style={{ color: '#E0D4FC', fontSize: '11px', fontWeight: '600', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
                                #{tag.replace(/^#/, '')}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* 4. Music Audio Line */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '1px' }}>
                          <span style={{ fontSize: '12px' }}>🎵</span>
                          <span style={{ color: '#FFFFFF', fontSize: '11px', fontWeight: '600', textShadow: '0 1px 2px rgba(0,0,0,0.8)', opacity: 0.9, maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.music_title || 'Original audio'}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Right Action Column: Like, Comment, Share */}
                  {(() => {
                    const isLiked = userLikes[item._id] || item.is_liked_by_me;
                    const likesCount = (item.likes || 0) + (userLikes[item._id] && !item.is_liked_by_me ? 1 : (!userLikes[item._id] && item.is_liked_by_me ? -1 : 0));

                    return (
                      <div 
                        className="reel-actions-col pointer-events-auto"
                        style={{
                          position: 'absolute',
                          right: '10px',
                          bottom: 'calc(48px + env(safe-area-inset-bottom, 0px))',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '12px',
                          zIndex: 25,
                          pointerEvents: 'auto'
                        }}
                      >
                        {/* Like */}
                        <div className="reel-action-item">
                          <button className={`reel-action-btn ${isLiked ? 'like-active' : ''}`} onClick={(e) => { e.stopPropagation(); handleToggleLike(item._id); }}>
                            <span className="reel-action-icon">
                              <svg viewBox="0 0 24 24" width="28" height="28" fill={isLiked ? "#FF3B30" : "none"} stroke={isLiked ? "#FF3B30" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                              </svg>
                            </span>
                          </button>
                          <span className="reel-action-count">{likesCount}</span>
                        </div>

                        {/* Comment */}
                        <div className="reel-action-item">
                          <button className="reel-action-btn" onClick={(e) => { e.stopPropagation(); setSelectedReelForComments(item._id); setShowComments(true); }}>
                            <span className="reel-action-icon">
                              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                              </svg>
                            </span>
                          </button>
                          <span className="reel-action-count">{item.comments_count || (item.comments ? item.comments.length : 0) || 0}</span>
                        </div>

                        {/* Share */}
                        <div className="reel-action-item">
                          <button 
                            type="button"
                            className="reel-action-btn cursor-pointer transition-transform active:scale-90" 
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              setClipToShare(item);
                              setClipShareSearch('');
                              setSentUserIds(new Set());
                              setShowClipShareModal(true);
                            }}
                            title="Share this Clip"
                          >
                            <span className="reel-action-icon">
                              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ transform: 'rotate(15deg) translateY(-2px)' }}>
                                <line x1="22" y1="2" x2="11" y2="13"></line>
                                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                              </svg>
                            </span>
                          </button>
                          <span className="reel-action-count">{item.shares || 0}</span>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}

              {idx > 0 && (
                <button
                  className="reel-nav-btn reel-nav-up"
                  onClick={() => {
                    reelsContainerRef.current?.querySelector(`[data-reel-idx="${idx - 1}"]`)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >↑</button>
              )}
              {idx < reelItems.length - 1 && (
                <button
                  className="reel-nav-btn reel-nav-down"
                  onClick={() => {
                    reelsContainerRef.current?.querySelector(`[data-reel-idx="${idx + 1}"]`)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >↓</button>
              )}

              {showComments && selectedReelForComments === item._id && (
                <div
                  className="reel-comments-sheet"
                  onClick={(e) => e.stopPropagation()}
                >
                  <CommentsSection
                    reelId={selectedReelForComments}
                    userId={adminId}
                    adminData={adminData}
                    onNavigateToProfile={onNavigateToProfile}
                  />
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowComments(false); }}
                    className="reel-comments-close-btn"
                    aria-label="Close comments"
                  >
                    ✕
                  </button>
                </div>
              )}

              {showReportSheet && reportReelId === item._id && (
                <div
                  className="reel-comments-sheet"
                  onClick={(e) => e.stopPropagation()}
                  style={{ zIndex: 110 }}
                >
                  <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
                    <h3 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: '18px', marginBottom: '16px', color: '#fff' }}>
                      {reportSuccess ? '✅ Report Submitted!' : '🚩 Report this Clip'}
                    </h3>
                    {reportSuccess ? (
                      <p style={{ color: '#a3a3a3', fontSize: '14px' }}>Thank you for reporting. Our team will review this clip.</p>
                    ) : (
                      <>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                          {['Inappropriate Content', 'Spam', 'Copyright Violation', 'Misinformation', 'Harassment', 'Other'].map(reason => (
                            <button
                              key={reason}
                              onClick={() => setReportReason(reason)}
                              style={{
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: reportReason === reason ? '1.5px solid #00FFFF' : '1px solid rgba(255,255,255,0.1)',
                                background: reportReason === reason ? 'rgba(0, 255, 255, 0.1)' : 'rgba(255,255,255,0.05)',
                                color: '#fff',
                                textAlign: 'left',
                                cursor: 'pointer',
                                fontFamily: 'Montserrat, sans-serif',
                                fontSize: '13px',
                                fontWeight: reportReason === reason ? 600 : 400,
                                transition: 'all 0.2s',
                              }}
                            >{reason}</button>
                          ))}
                        </div>
                        <textarea
                          placeholder="Additional details (optional)..."
                          value={reportDetails}
                          onChange={(e) => setReportDetails(e.target.value)}
                          style={{
                            width: '100%',
                            minHeight: '60px',
                            padding: '12px',
                            borderRadius: '12px',
                            border: '1px solid rgba(255,255,255,0.1)',
                            background: 'rgba(255,255,255,0.05)',
                            color: '#fff',
                            fontSize: '13px',
                            fontFamily: 'Montserrat, sans-serif',
                            resize: 'vertical',
                            outline: 'none',
                            marginBottom: '12px',
                          }}
                        />
                        <button
                          disabled={!reportReason || reportSubmitting}
                          onClick={async () => {
                            setReportSubmitting(true);
                            trackEvent('report_submit', item._id);
                            await sendContentReport(item._id, 'clip', reportReason, reportDetails);
                            setReportSubmitting(false);
                            setReportSuccess(true);
                            setTimeout(() => setShowReportSheet(false), 2000);
                          }}
                          style={{
                            width: '100%',
                            padding: '14px',
                            borderRadius: '14px',
                            border: 'none',
                            background: reportReason ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'rgba(255,255,255,0.1)',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '14px',
                            fontFamily: 'Montserrat, sans-serif',
                            cursor: reportReason ? 'pointer' : 'not-allowed',
                            opacity: reportReason ? 1 : 0.5,
                            transition: 'all 0.2s',
                          }}
                        >
                          {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowReportSheet(false); }}
                    className="reel-comments-close-btn"
                    aria-label="Close report"
                  >✕</button>
                </div>
              )}
            </div>
          );
        })}



        <style>{`
          @keyframes slideInRight {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
          @keyframes spinBuffer {
            0% { transform: translate(-50%, -50%) rotate(0deg); }
            100% { transform: translate(-50%, -50%) rotate(360deg); }
          }
          .video-buffer-spinner {
            display: none;
            position: absolute;
            top: 50%;
            left: 50%;
            width: 40px;
            height: 40px;
            border: 4px solid rgba(255,255,255,0.3);
            border-top: 4px solid #fff;
            border-radius: 50%;
            z-index: 100;
            pointer-events: none;
            box-shadow: 0 0 15px rgba(0,0,0,0.5);
          }
          .video-is-buffering .video-buffer-spinner {
            display: block;
            animation: spinBuffer 1s linear infinite;
          }
          .video-is-buffering .reel-video-el {
            opacity: 0.7;
          }
        `}</style>

        {adminToken && (
          <div className="reel-creator-mode-switch">
            <button
              className={`reel-mode-btn ${reelCreatorMode === 'auto' ? 'active' : ''}`}
              onClick={() => setReelCreatorMode('auto')}
              title="Auto creator IDs"
            >
              Auto IDs
            </button>
            <button
              className={`reel-mode-btn ${reelCreatorMode === 'official' ? 'active' : ''}`}
              onClick={() => setReelCreatorMode('official')}
              title="Seen.Ly demo ID"
            >
              Demo ID
            </button>
          </div>
        )}

        {adminToken && (
          <button
            className="reel-upload-fab"
            onClick={() => reelUploadInputRef.current?.click()}
            title="Upload New Clip"
          >
            <span className="reel-upload-fab-icon">＋</span>
            <span className="reel-upload-fab-label">Upload</span>
          </button>
        )}
        <input
          ref={reelUploadInputRef}
          type="file"
          accept="video/*"
          style={{ display: 'none' }}
          onChange={handleReelFileUpload}
        />

        {videoUploadState.state === 'loading' && (
          <div className="reel-upload-toast">
            <div className="reel-upload-toast-header">
              <span className="reel-upload-toast-label">📤 Uploading clip...</span>
              <strong className="reel-upload-toast-pct">{reelUploadProgress}%</strong>
            </div>
            <div className="reel-upload-progress-track">
              <div
                className="reel-upload-progress-fill"
                style={{ width: `${reelUploadProgress}%` }}
              />
            </div>
          </div>
        )}
        {videoUploadState.state === 'online' && (
          <div className="reel-upload-toast reel-upload-toast-success">
            <span>✅ {videoUploadState.message}</span>
          </div>
        )}
        {videoUploadState.state === 'error' && (
          <div className="reel-upload-toast reel-upload-toast-error">
            <span>❌ {videoUploadState.message}</span>
          </div>
        )}
      </div>

      <nav className="clips-black-navbar">
        <button onClick={() => { if (typeof setActiveTab === 'function') setActiveTab('home'); else if (onClose) onClose(); }} className="clips-nav-btn">
          <Home size={22} strokeWidth={2.5} />
        </button>

        <button className="clips-nav-btn active">
          <div style={{ width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img 
              src={CLIPS_ICON_WHITE} 
              alt="Clips" 
              style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
              loading="eager"
              fetchpriority="high"
              decoding="sync"
              draggable={false}
            />
          </div>
        </button>

        <button onClick={() => { if (typeof setActiveTab === 'function') setActiveTab('add'); }} className="flex flex-col items-center justify-center flex-1 h-full relative cursor-pointer">
          <div className="magic-add-wrapper">
            <div className="magic-add-btn">
              <PlusSquare size={18} strokeWidth={3} className="text-white z-20" />
            </div>
          </div>
        </button>

        <button onClick={() => { if (typeof setActiveTab === 'function') setActiveTab('search'); }} className="clips-nav-btn">
          <Search size={22} strokeWidth={2.5} />
        </button>

        <button onClick={() => { if (typeof setActiveTab === 'function') setActiveTab('profile'); }} className="clips-nav-btn">
          <User size={22} strokeWidth={2.5} />
        </button>
      </nav>

      {/* Settings Bottom Sheet */}
      {showSettingsSheet && (
        <div 
          className="fixed inset-0 z-[9999] flex flex-col justify-end pointer-events-auto"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
          onClick={() => setShowSettingsSheet(false)}
        >
          <div 
            className="bg-[#111111] w-full max-w-md mx-auto rounded-t-3xl overflow-hidden shadow-[0_-10px_40px_rgba(0,0,0,0.5)] transform transition-transform duration-300 translate-y-0 relative border-t border-white/10"
            onClick={(e) => e.stopPropagation()}
            style={{ paddingBottom: 'calc(max(env(safe-area-inset-bottom), 20px))' }}
          >
            {/* Magnetic Pull Bar */}
            <div className="w-full flex justify-center py-3">
              <div className="w-12 h-1.5 bg-white/20 rounded-full"></div>
            </div>
            
            <div className="px-5 pb-2">
              <h3 className="text-white text-lg font-bold mb-4">Clip Settings</h3>
              
              <div className="flex flex-col gap-2">
                {(() => {
                  const item = reelItems[activeReelIndex];
                  if (!item) return null;
                  
                  const userRole = adminData?.role || localStorage.getItem('userRole');
                  const canDelete = ((userRole === 'admin' || userRole === 'superadmin' || userRole === 'developer') || (item.creator_id && (item.creator_id === adminId || item.creator_id === localStorage.getItem('adminId'))) || (adminData && (item.creator_id === adminData.id || item.creator_id === adminData._id || (item.creator_name && item.creator_name === adminData.name))));
                  
                  return (
                    <>
                      {canDelete && onDelete && (
                        <button 
                          className="w-full text-left px-4 py-3.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold rounded-xl flex items-center gap-3 transition-colors"
                          onClick={() => {
                            setShowSettingsSheet(false);
                            onDelete(item.id || item._id);
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6"/></svg>
                          Delete Clip
                        </button>
                      )}

                      {(userRole === 'admin' || userRole === 'superadmin' || userRole === 'developer') && item.creator_id && (
                        <button 
                          className="w-full text-left px-4 py-3.5 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 font-semibold rounded-xl flex items-center gap-3 transition-colors"
                          onClick={async () => {
                            if(!window.confirm('Ban this user?')) return;
                            setShowSettingsSheet(false);
                            try {
                              const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
                              const res = await fetch(`${API_URL}/api/admin/users/${item.creator_id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                body: JSON.stringify({ status: 'banned' })
                              });
                              if(res.ok) alert('User banned successfully');
                              else alert('Failed to ban user');
                            } catch(e) { console.error(e); }
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>
                          Ban User
                        </button>
                      )}
                      
                      <button 
                        className="w-full text-left px-4 py-3.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl flex items-center gap-3 transition-colors"
                        onClick={() => {
                          toggleReelsMute();
                          setShowSettingsSheet(false);
                        }}
                      >
                        {reelsMuted ? (
                          <><Volume2 size={20} /> Unmute Audio</>
                        ) : (
                          <><VolumeX size={20} /> Mute Audio</>
                        )}
                      </button>
                      
                      {(userRole === 'admin' || userRole === 'developer' || userRole === 'superadmin') && (
                      <button 
                        className="w-full text-left px-4 py-3.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl flex items-center gap-3 transition-colors"
                        onClick={() => {
                          setShowSettingsSheet(false);
                          setIsHUDEditMode(true);
                        }}
                      >
                        <Settings size={20} />
                        Edit HUD Layout
                      </button>
                      )}
                      
                      <button 
                        className="w-full text-left px-4 py-3.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl flex items-center gap-3 transition-colors"
                        onClick={() => {
                          trackEvent('report_open', item._id); 
                          setReportReelId(item._id); 
                          setShowSettingsSheet(false);
                          setShowReportSheet(true); 
                          setReportSuccess(false); 
                          setReportReason(''); 
                          setReportDetails('');
                        }}
                      >
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/></svg>
                        Report Clip
                      </button>
                      
                      <button 
                        className="w-full text-left px-4 py-3.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl flex items-center gap-3 transition-colors"
                        onClick={() => {
                          trackEvent('dev_report', item._id); 
                          sendDeveloperReport('user_feedback', `Clip ${item._id} issue reported by user`, { video_id: item._id }); 
                          alert('Bug report sent to developer!'); 
                          setShowSettingsSheet(false);
                        }}
                      >
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 14.66V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5.34"></path><polygon points="18 2 22 6 12 16 8 16 8 12 18 2"></polygon></svg>
                        Report Bug
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    
      {/* ── LUXURY SEENLY CLIP SHARE MODAL ── */}
      {showClipShareModal && clipToShare && (
        <div 
          className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={() => { setShowClipShareModal(false); setClipToShare(null); }}
        >
          <div 
            className="bg-[#12141A] w-full max-w-md rounded-t-[32px] sm:rounded-[32px] border border-white/10 p-6 flex flex-col gap-4 shadow-2xl relative text-white max-h-[85vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-center pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: 'rotate(15deg)' }}>
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-black text-white tracking-wide">Share Clip</h3>
                  <p className="text-[11px] font-semibold text-gray-400">Send to dancers & friends in Seenly Chat</p>
                </div>
              </div>
              <button 
                onClick={() => { setShowClipShareModal(false); setClipToShare(null); }}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-gray-300 hover:text-white font-bold transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Clip Preview Snippet */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="w-16 h-20 rounded-2xl overflow-hidden bg-slate-900 relative shrink-0 border border-white/20 shadow-md">
                {clipToShare.cover_image_url && !clipToShare.cover_image_url.endsWith('.mp4') ? (
                  <img 
                    src={resolveMediaUrl(clipToShare.cover_image_url)} 
                    alt="Clip Preview" 
                    className="w-full h-full object-cover" 
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : clipToShare.video_url ? (
                  <video 
                    src={`${resolveMediaUrl(clipToShare.video_url)}#t=0.1`} 
                    preload="metadata" 
                    muted 
                    playsInline 
                    className="w-full h-full object-cover pointer-events-none" 
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-purple-900 to-indigo-900 flex items-center justify-center">
                    <span className="text-xl">🎬</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <div className="w-7 h-7 rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center border border-white/40 shadow-sm">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="white" className="ml-0.5">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 uppercase">
                    🎬 Clip • {clipToShare.duration || 15}s
                  </span>
                </div>
                <h4 className="text-xs font-black text-white truncate">
                  @{clipToShare.creator_handle || clipToShare.creator_name || 'dancer'}
                </h4>
                <p className="text-[11px] text-gray-400 line-clamp-2 mt-0.5">
                  {clipToShare.caption || clipToShare.excerpt || clipToShare.title || 'Seenly Dance Clip'}
                </p>
              </div>
            </div>

            {/* Search Dancer */}
            <div className="relative flex items-center w-full h-11 rounded-2xl bg-white/5 border border-white/10 px-3.5 focus-within:border-indigo-500/50 transition-colors">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-400 shrink-0">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input 
                value={clipShareSearch}
                onChange={e => setClipShareSearch(e.target.value)}
                placeholder="Search dancer by name or @username..."
                className="w-full bg-transparent border-none focus:outline-none text-xs font-semibold text-white placeholder-gray-500 ml-2.5"
              />
            </div>

            {/* Dancer Share List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[260px] custom-scrollbar pr-1">
              {(function() {
                  const myId = String(adminId || localStorage.getItem('adminId'));
                  const mergedMap = new Map();
                  
                  (allUsers || []).forEach(u => {
                    const uid = String(u._id || u.id);
                    if (uid && uid !== myId) mergedMap.set(uid, u);
                  });

                  (dynamicSearchedUsers || []).forEach(u => {
                    const uid = String(u._id || u.id);
                    if (uid && uid !== myId) mergedMap.set(uid, u);
                  });

                  const list = Array.from(mergedMap.values());
                  if (!clipShareSearch) return list.slice(0, 10);
                  const q = clipShareSearch.toLowerCase();
                  return list.filter(u => 
                    (u.name || u.display_name || '').toLowerCase().includes(q) || 
                    (u.username || '').toLowerCase().includes(q)
                  ).slice(0, 15);
                })()
                .map(user => {
                  const targetUid = user.id || user._id;
                  const isSent = sentUserIds.has(targetUid);
                  return (
                    <div 
                      key={targetUid}
                      className="flex items-center justify-between p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img 
                          src={user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.display_name || 'U')}`} 
                          alt={user.name || user.display_name} 
                          className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0" 
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate">{user.name || user.display_name || 'Dancer'}</h4>
                          <p className="text-[10px] text-gray-400 font-semibold truncate">@{user.username || 'user'}</p>
                        </div>
                      </div>
                      <button 
                        disabled={isSent}
                        onClick={() => handleSendClipToUser(user)}
                        className={`px-4 py-2 text-xs font-black rounded-xl transition-all active:scale-95 cursor-pointer shrink-0 flex items-center gap-1.5 ${
                          isSent 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 cursor-default' 
                            : 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25 hover:opacity-90'
                        }`}
                      >
                        {isSent ? (
                          <>
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3">
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                            <span>Sent</span>
                          </>
                        ) : (
                          <span>Send</span>
                        )}
                      </button>
                    </div>
                  );
                })}
            </div>

            {/* Quick Actions Footer */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
              <button 
                onClick={() => {
                  const clipUrl = `${window.location.origin}?clip=${clipToShare._id || clipToShare.id}`;
                  navigator.clipboard?.writeText(clipUrl);
                  setIsCopiedLink(true);
                  if (navigator.vibrate) navigator.vibrate(30);
                  setTimeout(() => setIsCopiedLink(false), 2000);
                }}
                className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>{isCopiedLink ? 'Copied! ✨' : 'Copy Link'}</span>
              </button>

              <button 
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: clipToShare.title || 'Seenly Dance Clip',
                      text: clipToShare.caption || 'Watch this dance clip on Seenly!',
                      url: `${window.location.origin}?clip=${clipToShare._id || clipToShare.id}`
                    }).catch(() => {});
                  }
                }}
                className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="18" cy="5" r="3"></circle>
                  <circle cx="6" cy="12" r="3"></circle>
                  <circle cx="18" cy="19" r="3"></circle>
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                </svg>
                <span>Share App</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}