import { initVisitorTracking } from '../utils/visitorTracker';
import { normalizePostId, toggleLikeCanonical, fetchPostLikesMap } from '../services/postFramework';
import { fetchAtomCountsMap } from '../services/atomEngine';
import { recordHashtagClick, fetchTrendingHashtags, searchContentByHashtag, normalizeHashtag } from '../services/hashtagService';
/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import {   
  MessageSquare, 
  Bell, 
  BadgeCheck, 
  Activity, 
  Users, 
  TrendingUp, 
  Play, 
  UserCog, 
  BarChart2, 
  Home, 
  Film, 
  Search, 
  PlusSquare, 
  User, 
  Music,
  MoreVertical,
  Heart,
  Share2,
  Trash2,
  AlertCircle,
  Settings,
  GitBranch,
  Atom,
  Shield
, PlaySquare, PlusCircle, Compass, MessageCircle , Clapperboard, Disc3, RotateCw, RefreshCw, Camera, Check, X, Sparkles, Volume2, VolumeX } from 'lucide-react';

import { useAlgorithmMemory } from '../hooks/useAlgorithmMemory';
import { generateOfflineAvatar, fallbackFeed, fallbackReels, fallbackStatuses } from './demoData';
const ReelsViewer = lazy(() => import('./ReelsViewer'));
const FirebaseLogin = lazy(() => import('./FirebaseLogin'));
const DeveloperControlPanel = lazy(() => import('./DeveloperControlPanel'));
const MusicLibrarySelector = lazy(() => import('./MusicLibrarySelector'));
const PYQAssistant = lazy(() => import('./PYQAssistant'));
const ChatMessenger = lazy(() => import('./ChatMessenger'));
const StorageManager = lazy(() => import('./StorageManager'));
import SkeletonImage from './SkeletonImage';
import { featureStorageService } from '../services/featureStorageService';
import { normalizeRenderAuthor, isFakeOrSyntheticId, resolveLegacyIdAlias } from '../services/seenlyDataGuard';
import { realtimeSyncService } from '../services/realtimeSyncService';
import { globalUsernameRegistry } from '../services/globalUsernameRegistry';
import { ipTrackerService } from '../services/ipTrackerService';
import { socialFollowService } from '../services/socialFollowService';
import { useSocialStore } from '../store/useSocialStore';
import NotificationsModal, { fetchUserNotifications, getNotifReadStorageKey } from './NotificationsModal';
import { supabase } from '../supabase';
import { isVerifiedAdminSync } from '../utils/adminAuth';
import { resolveCanonicalUser, syncCanonicalUserFields } from '../services/canonicalIdentityService';
import { startRenderKeepAlive } from '../utils/renderKeepAlive';
import { triggerGoogleOneTap } from '../utils/googleOneTap';
import versionData from '../version.json';
const ThreadsView = lazy(() => import('./ThreadsView'));
import VerifiedBadge from './VerifiedBadge';
import { CLIPS_ICON_DARK, CLIPS_ICON_WHITE } from './SeenlyClipsIcon';
import CentralManager from '../utils/CentralManager';
const CentralManagerDashboard = lazy(() => import('./CentralManagerDashboard'));
import PostCaption from './PostCaption';
const ProfileDashboard = lazy(() => import('./ProfileDashboard'));
import SplashScreen from './SplashScreen';
const OnboardingSetupModal = lazy(() => import('./OnboardingSetupModal'));
import AdvancedVideoPlayer from './AdvancedVideoPlayer';
import GlobalLoaderOverlay from './GlobalLoaderOverlay';
import NetworkStatusBanner from './NetworkStatusBanner';
const SeenlyEditorView = lazy(() => import('./SeenlyEditorView'));
const SeenlyCreateStudio = lazy(() => import('./SeenlyCreateStudio'));
const SeenlyDocsModal = lazy(() => import('./SeenlyDocsModal'));
import seenlyLogo from '../assets/seenly-logo.png';
import seenlyLogoSvg from '../assets/seenly-logo.svg';
import seenlyLogoHd from '../assets/seenly-logo-hd.png';
import SmartMediaThumbnail from './SmartMediaThumbnail';
import { useSEO } from '../hooks/useSEO';
import { canUserDeleteItem, permanentlyDeleteMediaItem, getRecentlyDeletedIdsSet, recordRecentlyDeletedId, purgeItemFromLocalCaches } from '../utils/permanentDelete';

// Detect whether a media URL points to a video stream/file (ignoring hash/query params)
const isVideoMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const clean = url.split('#')[0].split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogv)$/i.test(clean) || clean.includes('/video') || clean.includes('/reels/videos/');
};

// Strict firewall preventing Clips/Reels from ever leaking into the Home Post Feed
const isLeakedReelItem = (item, reelIdsSet) => {
  if (!item || typeof item !== 'object') return true;
  const id = String(item.id || item._id || item.$id || '').trim();
  if (!id) return true;
  if (id.startsWith('reel_')) return true;
  if (item.collection_name === 'reels' || item._collection === 'reels' || item.is_reel === true || item.isReel === true) return true;
  if (reelIdsSet && reelIdsSet.has(id)) return true;
  return false;
};

const sanitizeFeedPosts = (items, reelIdsSet) => {
  if (!Array.isArray(items)) return [];
  const deletedIds = getRecentlyDeletedIdsSet();
  const seen = new Set();
  return items.filter(item => {
    if (isLeakedReelItem(item, reelIdsSet)) return false;
    const id = String(item.id || item._id || item.$id || '').trim();
    if (deletedIds.has(id)) return false;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};


// Ghost-post fix: a locally-pending post is only kept while its save is
// genuinely in flight. Once the server answers authoritatively, a pending
// copy the server does not have is dropped (it was deleted or never saved),
// instead of being resurrected from browser cache forever.
const SEENLY_CACHE_VERSION = '2026-12-19-ghost1';
const LOCAL_PENDING_TTL_MS = 10 * 60 * 1000;
try {
  if (localStorage.getItem('SEENLY_CACHE_VERSION') !== SEENLY_CACHE_VERSION) {
    ['SEENLY_CACHE_FEED','SEENLY_CACHE_REELS','SEENLY_CACHE_ALL_REELS','SEENLY_CACHE_STATUSES'].forEach(k => localStorage.removeItem(k));
    localStorage.setItem('SEENLY_CACHE_VERSION', SEENLY_CACHE_VERSION);
  }
} catch (_) {}
const isFreshLocalPending = (item, serverIds) => {
  if (!item?._localPending) return false;
  const id = String(item.id || item._id || '');
  if (serverIds && serverIds.has(id)) return false; // server copy wins, pending cleared
  const at = Number(item._localPendingAt || 0);
  return at > 0 && (Date.now() - at) < LOCAL_PENDING_TTL_MS;
};

// Fast, zero-main-thread-blocking image renderer (eliminates pixel-scanning lag on low-RAM devices)
const AutoCroppedImage = ({ src, alt, className, style, onError }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <img 
      src={src} 
      alt={alt} 
      loading="lazy"
      decoding="async"
      style={style}
      onLoad={() => setIsLoaded(true)}
      className={`${className} ${isLoaded ? 'opacity-100' : 'opacity-85'} transition-opacity duration-200`}
      onError={onError}
    />
  );
};

// Instagram-style background music bar & player for Feed photo posts
const FeedPhotoMusicOverlay = ({ postId, musicUrl, musicTitle, musicArtist, musicStartTime = 0, musicVolume = 0.8 }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const instanceIdRef = useRef(`fpm_${postId || Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    const onOtherPlay = (e) => {
      if (e?.detail?.id !== instanceIdRef.current && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };
    const onVisibility = () => {
      if (document.hidden && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };
    window.addEventListener('sync-video-play', onOtherPlay);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('sync-video-play', onOtherPlay);
      document.removeEventListener('visibilitychange', onVisibility);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  if (!musicUrl) return null;

  const toggleMusic = (e) => {
    e.stopPropagation();
    if (!audioRef.current) {
      audioRef.current = new Audio(musicUrl);
      audioRef.current.loop = true;
    }
    const audio = audioRef.current;
    audio.volume = Math.max(0, Math.min(1, Number(musicVolume) || 0.8));

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      window.dispatchEvent(new CustomEvent('sync-video-play', { detail: { id: instanceIdRef.current } }));
      try {
        if ((audio.currentTime || 0) === 0 && Number(musicStartTime) > 0) {
          audio.currentTime = Number(musicStartTime);
        }
      } catch {}
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  return (
    <button
      type="button"
      onClick={toggleMusic}
      className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2 px-3 py-2 rounded-full bg-black/60 hover:bg-black/75 backdrop-blur-md border border-white/15 text-white text-xs transition-all cursor-pointer"
    >
      <span className="flex items-center gap-2 min-w-0">
        <Music size={13} className={`shrink-0 text-pink-300 ${isPlaying ? 'animate-spin' : ''}`} />
        <span className="truncate font-semibold">
          {musicTitle || 'Added Track'}
          {musicArtist ? <span className="text-white/70 font-normal"> • {musicArtist}</span> : null}
        </span>
      </span>
      <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">
        {isPlaying ? <Volume2 size={13} /> : <VolumeX size={13} />}
      </span>
    </button>
  );
};

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
const SETTINGS_API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

// Normalize reel IDs and flatten structured render_spec/metadata fields for seamless playback
const normalizeReelData = (reel) => {
  if (!reel) return null;
  const reelId = String(reel.id || reel._id || reel.$id || '');
  const meta = (reel.metadata && typeof reel.metadata === 'object') ? reel.metadata : {};
  const spec = (reel.render_spec && typeof reel.render_spec === 'object') ? reel.render_spec : {};
  const fitMode = reel.fit_mode || spec.fit_mode || meta.fit_mode || reel.video_fit || 'contain';
  return {
    ...reel,
    id: reelId,
    _id: reelId,
    fit_mode: fitMode === 'cover' ? 'cover' : 'contain',
    filter_id: reel.filter_id || spec.filter_id || meta.filter_id || 'normal',
    filter_css: reel.filter_css || spec.filter_css || meta.filter_css || 'none',
    text_overlays: Array.isArray(reel.text_overlays)
      ? reel.text_overlays
      : (Array.isArray(spec.text_overlays) ? spec.text_overlays : (Array.isArray(meta.text_overlays) ? meta.text_overlays : [])),
    music_url: reel.music_url ?? spec.music_url ?? meta.music_url ?? '',
    music_title: reel.music_title ?? spec.music_title ?? meta.music_title ?? '',
    music_artist: reel.music_artist ?? spec.music_artist ?? meta.music_artist ?? '',
    music_start_time: reel.music_start_time ?? spec.music_start_time ?? meta.music_start_time ?? 0,
    music_volume: reel.music_volume ?? spec.music_volume ?? meta.music_volume ?? 0.8,
    video_volume: reel.video_volume ?? spec.video_volume ?? meta.video_volume ?? 1,
  };
};

const resolveMediaUrl = (url) => {
  if (!url || typeof url !== 'string' || url === 'null' || url === 'undefined') return '';
  if (url.includes('photo-1500648767791')) {
    return 'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png';
  }
  if (url.startsWith('http') || url.startsWith('//') || url.startsWith('data:')) return url;
  if (url.startsWith('/') || url.startsWith('./')) return url;
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const PROD_SMOKE_GRADIENTS = [
  'radial-gradient(circle, rgba(245, 61, 226, 0.75) 0%, rgba(214, 236, 19, 0.6) 45%, transparent 80%)',
  'radial-gradient(circle, rgba(61, 245, 162, 0.75) 0%, rgba(138, 19, 236, 0.6) 45%, transparent 80%)',
  'radial-gradient(circle, rgba(245, 89, 61, 0.75) 0%, rgba(19, 236, 52, 0.6) 45%, transparent 80%)',
  'radial-gradient(circle, rgba(61, 148, 245, 0.75) 0%, rgba(236, 19, 138, 0.6) 45%, transparent 80%)',
  'radial-gradient(circle, rgba(245, 203, 61, 0.75) 0%, rgba(19, 138, 236, 0.6) 45%, transparent 80%)',
  'radial-gradient(circle, rgba(168, 85, 247, 0.75) 0%, rgba(236, 72, 153, 0.6) 45%, transparent 80%)',
  'radial-gradient(circle, rgba(34, 197, 94, 0.75) 0%, rgba(59, 130, 246, 0.6) 45%, transparent 80%)',
  'radial-gradient(circle, rgba(249, 115, 22, 0.75) 0%, rgba(168, 85, 247, 0.6) 45%, transparent 80%)'
];

const getSmokeGradient = (story, index = 0) => {
  if (typeof index === 'number' && index >= 0) {
    return PROD_SMOKE_GRADIENTS[index % PROD_SMOKE_GRADIENTS.length];
  }
  const seed = story.title || story.creator_name || String(story.id || story._id || 'seen.ly');
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PROD_SMOKE_GRADIENTS[Math.abs(hash) % PROD_SMOKE_GRADIENTS.length];
};


const SeenlyClipsIcon = ({ size = 24, className = '', isActive = false }) => (
  <div 
    className={`relative inline-flex items-center justify-center shrink-0 transition-transform duration-200 ${
      isActive ? 'scale-110 drop-shadow-[0_2px_8px_rgba(255,0,0,0.5)]' : 'hover:scale-105 opacity-85'
    } ${className}`}
    style={{ width: `${size}px`, height: `${size}px` }}
  >
    <img 
      src={isActive ? "/clips-icon-active.png" : "/clips-icon.png"} 
      alt="Clips" 
      className="w-full h-full object-contain select-none pointer-events-none" 
      draggable={false} 
    />
  </div>
);

const extractClipIdFromLocation = () => {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const qId = params.get('clip') || params.get('reel') || params.get('clipId') || params.get('reelId');
    if (qId && qId.trim()) return qId.trim();
    const match = (window.location.pathname || '').match(/^\/(?:clips|reels|stories)\/([^/?#]+)/i);
    if (match && match[1]) return decodeURIComponent(match[1]).trim();
  } catch (_) {}
  return '';
};


const normalizeCanonicalProfile = (profile = {}) => {
  const id = resolveLegacyIdAlias(profile.id || profile._id || profile.uid || '');
  if (!id || isFakeOrSyntheticId(id)) return null;
  return {
    ...profile,
    id,
    _id: id,
    uid: id,
    name: profile.name || profile.display_name || profile.username || '',
    username: String(profile.username || '').trim().replace(/^@+/, '').toLowerCase(),
    avatar_url: profile.avatar_url || ''
  };
};

const normalizeCanonicalProfiles = (profiles = []) => {
  const byId = new Map();
  (Array.isArray(profiles) ? profiles : []).forEach((profile) => {
    const normalized = normalizeCanonicalProfile(profile);
    if (normalized) byId.set(String(normalized.id), normalized);
  });
  return Array.from(byId.values());
};

const fetchCanonicalProfiles = async () => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, status, created_at')
    .limit(500);
  if (error) throw error;
  return normalizeCanonicalProfiles(data || []);
};

export default function PixelPerfectSocialApp({ viewMode = 'desktop', setViewMode }) {
  const { rankFeed, recordInteraction, recordTagClick } = useAlgorithmMemory();
  const isFakeOrDemoAvatar = (url) => {
    if (!url || typeof url !== 'string') return true;
    const trimmed = url.trim();
    if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return true;
    return /(ui-avatars\.com|placeholder|pravatar|dicebear|robohash|picsum)/i.test(trimmed);
  };

  const getRefinedAvatar = (nameOrHandle, avatarUrl) => {
    if (!isFakeOrDemoAvatar(avatarUrl)) {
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
    return generateOfflineAvatar(cleanName);
  };

  const [activeTab, setActiveTab] = useState(() => {
    localStorage.removeItem('just_logged_in_admin');
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const tabParam = (urlParams.get('tab') || urlParams.get('page') || '').toLowerCase();
      const isAdmin = urlParams.get('admin') === 'true' || urlParams.get('dev') === 'true' || urlParams.get('dev') === '1' || urlParams.get('admin') === '1';
      const path = (window.location.pathname || '').replace(/\/+$/, '').toLowerCase() || '/';

      if (isAdmin || tabParam === 'developer' || tabParam === 'dev' || tabParam === 'admin' || tabParam === 'panel' || path === '/admin' || path === '/dev' || path === '/developer' || tabParam === 'analytics' || urlParams.get('analytics') === 'true') {
        const hasAuth = Boolean(localStorage.getItem('adminToken') && localStorage.getItem('adminId'));
        const role = String(localStorage.getItem('userRole') || '').toLowerCase();
        const email = String(localStorage.getItem('userEmail') || '').toLowerCase();
        const isAllowedFounder = role === 'superadmin' && (email === 'vipno1official@gmail.com' || email === 'preetam638863@gmail.com');
        if (hasAuth && isAllowedFounder) {
          return 'developer';
        }
        // Log unauthorized developer access attempt with IP and force redirect to home
        ipTrackerService.recordIpActivityChain({
          userId: localStorage.getItem('adminId') || 'guest',
          username: localStorage.getItem('userHandle') || 'guest',
          feature: 'security_guard',
          action: 'unauthorized_dev_panel_attempt',
          details: { path, tabParam }
        });
        return 'home';
      }
      if (['stories', 'clips', 'reels'].includes(tabParam) || path === '/clips' || path.startsWith('/clips/') || path === '/reels' || path.startsWith('/reels/') || path === '/stories' || Boolean(extractClipIdFromLocation())) return 'clips';
      if (['messages', 'chat', 'chats'].includes(tabParam) || path === '/messages' || path === '/chat') {
        const hasAuth = Boolean(localStorage.getItem('adminToken') && localStorage.getItem('adminId'));
        return hasAuth ? 'messages' : 'home';
      }
      if (['explore', 'discovery'].includes(tabParam) || path === '/explore' || path === '/discover') return 'explore';
      if (['threads'].includes(tabParam) || path === '/threads') return 'threads';
      if (['add', 'create', 'studio'].includes(tabParam) || path === '/add' || path === '/create') return 'add';
      if (['profile', 'account'].includes(tabParam) || path === '/profile' || path === '/account') return 'profile';
      if (['pyq'].includes(tabParam) || path === '/pyq' || urlParams.get('paperId') || urlParams.get('pyqId') || urlParams.get('papers')) return 'pyq';
    } catch(e) {}

    return 'home';
  });

  const isPopStateNavRef = useRef(false);

  // Sync activeTab with Browser History & Clean Path Routes (/pyq, /clips, /explore, /profile...) so Refresh keeps exact page
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPopStateNavRef.current) {
      isPopStateNavRef.current = false;
      return;
    }
    try {
      const url = new URL(window.location.href);
      const currentPath = url.pathname.replace(/\/+$/, '').toLowerCase() || '/';
      const targetPath = activeTab === 'home' ? '/' : `/${activeTab}`;
      if (activeTab === 'clips') {
        const clipFromLoc = extractClipIdFromLocation();
        if (clipFromLoc && !url.searchParams.get('clip')) {
          url.searchParams.set('clip', clipFromLoc);
        }
        url.searchParams.delete('reel');
        url.searchParams.delete('clipId');
        url.searchParams.delete('reelId');
      } else {
        url.searchParams.delete('clip');
        url.searchParams.delete('reel');
        url.searchParams.delete('clipId');
        url.searchParams.delete('reelId');
      }
      if (activeTab === 'home') {
        url.searchParams.delete('tab');
        if (currentPath !== '/' || window.location.search.includes('tab=') || window.location.search.includes('clip=')) {
          window.history.pushState({ tab: 'home' }, '', '/' + (url.search || ''));
        } else if (!window.history.state?.tab) {
          window.history.replaceState({ tab: 'home' }, '', '/' + (url.search || ''));
        }
      } else {
        url.searchParams.delete('tab');
        if (currentPath !== targetPath || url.search !== window.location.search) {
          window.history.pushState({ tab: activeTab }, '', targetPath + (url.search || ''));
        }
      }
      sessionStorage.setItem('SEENLY_ACTIVE_TAB', activeTab);
    } catch (_) {}
  }, [activeTab]);

  // Documentation, Privacy & Legal Modal State
  const [docsModalTab, setDocsModalTab] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const docsParam = urlParams.get('docs') || urlParams.get('doc') || urlParams.get('legal');
      if (docsParam) return docsParam.toLowerCase();
      if (urlParams.get('privacy') === 'true' || window.location.pathname === '/privacy') return 'privacy';
      if (urlParams.get('e2ee') === 'true' || window.location.pathname === '/e2ee') return 'e2ee';
      if (urlParams.get('terms') === 'true' || window.location.pathname === '/terms') return 'terms';
      if (urlParams.get('security') === 'true' || window.location.pathname === '/security') return 'security';
      if (urlParams.get('architecture') === 'true' || window.location.pathname === '/architecture') return 'architecture';
    } catch(e) {}
    return null;
  });

  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [viewingMedia, setViewingMedia] = useState('reel');
  const [requestedClipId, setRequestedClipId] = useState(() => extractClipIdFromLocation());
  const activeClipIdRef = useRef(extractClipIdFromLocation());
  const fetchedSingleClipIdsRef = useRef(new Set());
  const [showGlobalMusicModal, setShowGlobalMusicModal] = useState(false);
  const [statuses, setStatuses] = useState(() => {
    try {
      const deletedSet = getRecentlyDeletedIdsSet();
      const cached = JSON.parse(localStorage.getItem('SEENLY_CACHE_STATUSES') || '[]');
      return Array.isArray(cached) ? cached.filter(r => !deletedSet.has(String(r?.id || r?._id || ''))) : [];
    } catch { return []; }
  });
  const [reelsFeed, setReelsFeed] = useState(() => {
    try {
      const deletedSet = getRecentlyDeletedIdsSet();
      const cached = JSON.parse(localStorage.getItem('SEENLY_CACHE_REELS') || '[]');
      return Array.isArray(cached) ? cached.filter(r => !deletedSet.has(String(r?.id || r?._id || ''))) : [];
    } catch { return []; }
  }); // Trending-limited for main page
  const [allReelsFull, setAllReelsFull] = useState(() => {
    try {
      const deletedSet = getRecentlyDeletedIdsSet();
      const cached = JSON.parse(localStorage.getItem('SEENLY_CACHE_ALL_REELS') || '[]');
      return Array.isArray(cached) ? cached.filter(r => !deletedSet.has(String(r?.id || r?._id || ''))) : [];
    } catch { return []; }
  }); // ALL reels for Clips viewer (unlimited scroll)
  const knownReelIdsRef = useRef((() => {
    const ids = new Set();
    try {
      const r1 = JSON.parse(localStorage.getItem('SEENLY_CACHE_ALL_REELS') || '[]');
      const r2 = JSON.parse(localStorage.getItem('SEENLY_CACHE_REELS') || '[]');
      [...(Array.isArray(r1) ? r1 : []), ...(Array.isArray(r2) ? r2 : [])].forEach(r => {
        const k = String(r?.id || r?._id || r?.$id || '').trim();
        if (k) ids.add(k);
      });
    } catch (_) {}
    return ids;
  })());
  const [feed, setFeed] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('SEENLY_CACHE_FEED') || '[]');
      const cleaned = sanitizeFeedPosts(cached, knownReelIdsRef.current);
      if (cleaned.length !== (Array.isArray(cached) ? cached.length : 0)) {
        try { localStorage.setItem('SEENLY_CACHE_FEED', JSON.stringify(cleaned)); } catch (_) {}
      }
      return cleaned;
    } catch { return []; }
  });
  const sbAuthoritativeReelsRef = useRef(null);
  const sbAuthoritativeNewsRef = useRef(null);
  const shouldSkipSplash = () => {
    try {
      const p = new URLSearchParams(window.location.search);
      const path = (window.location.pathname || '').replace(/\/+$/, '').toLowerCase();
      const hasPathRoute = ['/pyq', '/clips', '/reels', '/explore', '/discover', '/threads', '/profile', '/account', '/messages', '/add', '/create'].includes(path);
      const hasDeepLink = Boolean(
        hasPathRoute || p.get('tab') || p.get('page') || p.get('paperId') || p.get('pyqId') || p.get('papers') ||
        p.get('docs') || p.get('doc') || p.get('legal') || p.get('reel') || p.get('post')
      );
      if (hasDeepLink) return true;
      return sessionStorage.getItem('SEENLY_SPLASH_SHOWN') === '1';
    } catch {
      return false;
    }
  };
  const [isLoading, setIsLoading] = useState(() => !shouldSkipSplash());
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingStatus, setLoadingStatus] = useState("Initializing...");
  const [isFeedRefreshing, setIsFeedRefreshing] = useState(false);
  const [isFadingOutSplash, setIsFadingOutSplash] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ users: [], posts: [], reels: [] });
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [recommendations, setRecommendations] = useState({ tags: [], reels: [] });
  const [postLikes, setPostLikes] = useState({});
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [showPyqBubble, setShowPyqBubble] = useState(localStorage.getItem('SHOW_PYQ_BUBBLE') === 'true');
  const [enableSmokeTheme, setEnableSmokeTheme] = useState(localStorage.getItem('ENABLE_SMOKE_THEME') !== 'false');
  const [allowMusicHub, setAllowMusicHub] = useState(localStorage.getItem('ALLOW_MUSIC_HUB') !== 'false');
  const [siteMaintenanceMode, setSiteMaintenanceMode] = useState(localStorage.getItem('MAINTENANCE_MODE') === 'true');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const withAsyncTransition = (action, duration = 800) => { action(); };
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Native Browser Back Button / Gesture Support (placed after modal state declarations to avoid TDZ)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      if (window.__SEENLY_PYQ_MODAL_OPEN__) {
        return; // Let PYQAssistant close its open modal first
      }
      if (docsModalTab) {
        setDocsModalTab(null);
        return;
      }
      if (showGlobalMusicModal) {
        setShowGlobalMusicModal(false);
        return;
      }
      if (showLoginModal) {
        setShowLoginModal(false);
        return;
      }
      try {
        const path = (window.location.pathname || '').replace(/\/+$/, '').toLowerCase();
        const params = new URLSearchParams(window.location.search);
        const tabParam = (params.get('tab') || params.get('page') || '').toLowerCase();
        const clipIdFromLoc = extractClipIdFromLocation();
        const nextTab = ['clips', 'stories', 'reels'].includes(tabParam) || path === '/clips' || path.startsWith('/clips/') || path === '/reels' || path.startsWith('/reels/') || Boolean(clipIdFromLoc)
          ? 'clips'
          : ['explore', 'discovery'].includes(tabParam) || path === '/explore'
          ? 'explore'
          : ['threads'].includes(tabParam) || path === '/threads'
          ? 'threads'
          : ['add', 'create', 'studio'].includes(tabParam) || path === '/add'
          ? 'add'
          : ['profile', 'account'].includes(tabParam) || path === '/profile'
          ? 'profile'
          : ['messages', 'chat', 'chats'].includes(tabParam) || path === '/messages'
          ? 'messages'
          : tabParam === 'pyq' || path === '/pyq' || params.get('paperId') || params.get('pyqId') || params.get('papers')
          ? 'pyq'
          : 'home';
        isPopStateNavRef.current = true;
        if (nextTab === 'clips' && clipIdFromLoc) {
          setRequestedClipId(clipIdFromLoc);
        } else {
          setRequestedClipId('');
        }
        setActiveTab(nextTab);
      } catch (_) {}
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [docsModalTab, showGlobalMusicModal, showLoginModal]);

  useEffect(() => {
    const applyGlobalSettings = (settings) => {
      if (!settings || typeof settings !== 'object') return;
      if (typeof settings.pyq_enabled === 'boolean') {
        setShowPyqBubble(settings.pyq_enabled);
        localStorage.setItem('SHOW_PYQ_BUBBLE', String(settings.pyq_enabled));
      }
      if (typeof settings.smoke_theme_enabled === 'boolean') {
        setEnableSmokeTheme(settings.smoke_theme_enabled);
        localStorage.setItem('ENABLE_SMOKE_THEME', String(settings.smoke_theme_enabled));
      }
      if (typeof settings.allow_public_uploads === 'boolean') {
        localStorage.setItem('ALLOW_PUBLIC_UPLOADS', String(settings.allow_public_uploads));
      }
      if (typeof settings.allow_comments === 'boolean') {
        localStorage.setItem('ALLOW_COMMENTS', String(settings.allow_comments));
      }
      if (typeof settings.allow_music_hub === 'boolean') {
        setAllowMusicHub(settings.allow_music_hub);
        localStorage.setItem('ALLOW_MUSIC_HUB', String(settings.allow_music_hub));
      }
      if (typeof settings.maintenance_mode === 'boolean') {
        setSiteMaintenanceMode(settings.maintenance_mode);
        localStorage.setItem('MAINTENANCE_MODE', String(settings.maintenance_mode));
      }
      if (Number.isFinite(Number(settings.trending_reels_limit))) {
        localStorage.setItem('TRENDING_REELS_LIMIT', String(Number(settings.trending_reels_limit)));
      }
      if (Number.isFinite(Number(settings.trending_reels_hours))) {
        localStorage.setItem('TRENDING_REELS_HOURS', String(Number(settings.trending_reels_hours)));
      }
    };

    const loadPlatformSettings = async () => {
      try {
        // 1. Primary Source of Truth: Supabase global_site_settings (Pan-site across all devices)
        const sbSettings = await featureStorageService.loadSiteSettingsFromDb();
        if (sbSettings) {
          applyGlobalSettings(sbSettings);
        }

        // 2. Secondary Backend sync if Supabase had no record yet
        if (!sbSettings) {
          const response = await fetch(`${SETTINGS_API_URL}/api/settings`);
          const result = await response.json();
          if (response.ok && result?.data) {
            applyGlobalSettings(result.data);
          }
        }
      } catch (error) {
        console.warn('Platform settings database load failed; using local settings:', error);
      }
    };

    const updatePyqSettings = (e) => {
      if (e && e.detail && typeof e.detail.enabled === 'boolean') {
        setShowPyqBubble(e.detail.enabled);
        localStorage.setItem('SHOW_PYQ_BUBBLE', String(e.detail.enabled));
      } else {
        setShowPyqBubble(localStorage.getItem('SHOW_PYQ_BUBBLE') === 'true');
      }
    };
    const updateSmokeTheme = () => setEnableSmokeTheme(localStorage.getItem('ENABLE_SMOKE_THEME') !== 'false');
    const handleSiteSettingsEvent = (e) => {
      if (e?.detail) applyGlobalSettings(e.detail);
    };
    
    // Deep link check: if URL has /pyq, tab=pyq, paperId, pyqId or papers, open PYQ directly
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const currentPath = (window.location.pathname || '').replace(/\/+$/, '').toLowerCase() || '/';
      if (currentPath === '/pyq' || urlParams.get('tab') === 'pyq' || urlParams.get('paperId') || urlParams.get('pyqId') || urlParams.get('papers')) {
        setActiveTab('pyq');
      }
    } catch (_) {}

    loadPlatformSettings();
    startRenderKeepAlive();

    // Auto Google One-Tap Sign-In when user is not logged in yet
    let oneTapTimer = null;
    const hasAuthSession = Boolean(localStorage.getItem('adminToken') && localStorage.getItem('adminId'));
    if (!hasAuthSession && !window.location.hostname.includes('localhost')) {
      oneTapTimer = setTimeout(() => {
        triggerGoogleOneTap({
          onUserSignedIn: async (fbUser) => {
            const canonical = await resolveCanonicalUser({
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || '',
              photoURL: fbUser.photoURL || '',
              phoneNumber: fbUser.phoneNumber || ''
            });
            if (canonical) {
              const finalId = canonical.id || canonical._id || fbUser.uid;
              const validToken = 'firebase_onetap_' + finalId + '_' + Date.now();
              localStorage.setItem('adminToken', validToken);
              localStorage.setItem('adminId', finalId);
              localStorage.setItem('userRole', canonical.role || 'user');
              localStorage.setItem('userEmail', canonical.email || fbUser.email || '');
              localStorage.setItem('userName', canonical.name || '');
              localStorage.setItem('userHandle', canonical.username || '');
              localStorage.setItem('userAvatar', canonical.avatar_url || '');
              localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(canonical));
              setToken(validToken);
              setAdminId(finalId);
              setAdminData(canonical);
            }
          }
        });
      }, 1200);
    }

    // 3. Realtime Pan-Site Listener: Instant push to all active users when Admin changes any setting
    const settingsChannel = supabase
      .channel('seenly_global_site_settings_sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'collections', filter: 'id=eq.global_site_settings' },
        (payload) => {
          if (payload?.new?.document) {
            applyGlobalSettings(payload.new.document);
          }
        }
      )
      .subscribe();

    window.addEventListener('pyqSettingsUpdated', updatePyqSettings);
    window.addEventListener('smokeThemeUpdated', updateSmokeTheme);
    window.addEventListener('siteSettingsUpdated', handleSiteSettingsEvent);
    const handleOpenDocsEvent = (e) => {
      setDocsModalTab(typeof e?.detail === 'string' && e.detail ? e.detail : 'privacy');
    };
    window.addEventListener('openSeenlyDocs', handleOpenDocsEvent);
    return () => {
      if (oneTapTimer) clearTimeout(oneTapTimer);
      supabase.removeChannel(settingsChannel);
      window.removeEventListener('pyqSettingsUpdated', updatePyqSettings);
      window.removeEventListener('smokeThemeUpdated', updateSmokeTheme);
      window.removeEventListener('siteSettingsUpdated', handleSiteSettingsEvent);
      window.removeEventListener('openSeenlyDocs', handleOpenDocsEvent);
    };
  }, []);

  const requireValidProfile = (actionCallback) => {
    if (!token || !adminId) {
      setActiveTab('profile'); // Forces FirebaseLogin since token is missing
      return;
    }
    if (!adminData) {
      alert("Still connecting to profile data... please wait a second.");
      return;
    }
    
    // Check if profile is fully set up. Require name and a valid username.
    const isSetup = !adminData.requires_setup && adminData.username && adminData.name && adminData.username.length >= 3;
    
    if (!isSetup) {
      setAdminData(prev => ({ ...prev, requires_setup: true }));
      return;
    }
    
    if (typeof actionCallback === 'function') {
      actionCallback();
    }
  };

  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor || window.opera;
      if (/android/i.test(userAgent) || /iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
        setIsMobileDevice(true);
      }
    };
    checkMobile();
  }, []);

  useEffect(() => {
    const handleIncomingCall = () => {
      setActiveTab('messages');
    };
    const handleOpenProfile = (e) => {
      // Find the user by username/handle in allUsers if needed, or if ID is passed
      const handle = e.detail;
      if (handle) {
         setSelectedProfileId(handle);
         setActiveTab('profile');
      }
    };
    window.addEventListener('incoming-call', handleIncomingCall);
    window.addEventListener('open-profile', handleOpenProfile);
    return () => {
      window.removeEventListener('incoming-call', handleIncomingCall);
      window.removeEventListener('open-profile', handleOpenProfile);
    };
  }, []);


  const videoRefs = useRef({});
  const [savedPosts, setSavedPosts] = useState({});
  const [activeThreadPost, setActiveThreadPost] = useState(null);

  // Profile Specific State
  const [profileViewMode, setProfileViewMode] = useState('dashboard'); // 'dashboard' or 'content'
  const [profileActiveTab, setProfileActiveTab] = useState('grid'); // 'grid', 'list', or 'similar'
  const [adminData, setAdminData] = useState(() => {
    try {
      const saved = localStorage.getItem('SEENLY_CURRENT_USER');
      if (saved) return JSON.parse(saved);
      const name = localStorage.getItem('userName');
      const handle = localStorage.getItem('userHandle');
      const avatar = localStorage.getItem('userAvatar');
      const id = localStorage.getItem('adminId');
      if (id || name || handle) {
        return {
          id: id || '',
          _id: id || '',
          name: name || 'User',
          username: handle || 'user',
          avatar_url: avatar || ''
        };
      }
    } catch (e) {}
    return null;
  });
  const [allUsers, setAllUsers] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('SEENLY_CACHE_USERS') || '[]');
      return normalizeCanonicalProfiles(cached);
    } catch { return []; }
  });
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [selectedProfileRecord, setSelectedProfileRecord] = useState(null);
  const [showStorageManager, setShowStorageManager] = useState(false);
  const [storageUsageSummary, setStorageUsageSummary] = useState(null);
  const [openMenuFor, setOpenMenuFor] = useState(null);
  const [isBioExpanded, setIsBioExpanded] = useState(false);

  // Chat Messenger Deep Wiring States
  const [initialChatUser, setInitialChatUser] = useState(null);
  const [sharedPostPayload, setSharedPostPayload] = useState(null);
  const [showSharePostModal, setShowSharePostModal] = useState(false);
  const [postToShare, setPostToShare] = useState(null);
  const [shareSearchQuery, setShareSearchQuery] = useState('');
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  // Strict Canonical Identity & Avatar Lookup
  const getUserProfile = (userId, fallbackObj = {}) => {
    const cleanFallbackAvatar = !isFakeOrDemoAvatar(fallbackObj.avatar) ? fallbackObj.avatar : '';
    const fallbackHandle = String(fallbackObj.username || '').trim().toLowerCase();

    // 1. If item belongs to the currently logged-in user, strictly prioritize canonical adminData
    const canonicalUserId = resolveLegacyIdAlias(userId || '');
    const isCurrentUser = adminData && (
      (canonicalUserId && (String(canonicalUserId) === String(adminData.id) || String(canonicalUserId) === String(adminData._id) || String(canonicalUserId) === String(adminData.uid) || String(canonicalUserId) === String(adminId))) ||
      (!canonicalUserId && fallbackHandle && adminData.username && fallbackHandle === String(adminData.username).trim().toLowerCase())
    );

    if (isCurrentUser) {
      const resolvedName = adminData.name || adminData.display_name || fallbackObj.name || 'User';
      const rawAvatar = !isFakeOrDemoAvatar(adminData.avatar_url) ? adminData.avatar_url : cleanFallbackAvatar;
      return {
        name: resolvedName,
        username: adminData.username || fallbackObj.username || 'user',
        avatar: getRefinedAvatar(resolvedName, rawAvatar),
        badge: adminData.badge_type || (adminData.is_verified ? 'blue' : fallbackObj.badge)
      };
    }

    // 2. Canonical ID is authoritative. A stale handle in post metadata must
    // never resolve to a different person's profile; handle lookup is only
    // for legacy items that carry no author ID at all.
    const user = canonicalUserId
      ? (allUsers || []).find(u =>
          String(u.id) === String(canonicalUserId) ||
          String(u._id) === String(canonicalUserId) ||
          String(u.uid) === String(canonicalUserId)
        )
      : (allUsers || []).find(u =>
          fallbackHandle && u.username && String(u.username).trim().toLowerCase() === fallbackHandle
        );

    if (!user) {
      const resolvedName = fallbackObj.name || fallbackObj.username || 'User';
      return {
        ...fallbackObj,
        name: resolvedName,
        username: fallbackObj.username || 'user',
        avatar: getRefinedAvatar(resolvedName, cleanFallbackAvatar)
      };
    }

    const resolvedName = user.name || user.display_name || fallbackObj.name || user.username || 'User';
    const rawAvatar = !isFakeOrDemoAvatar(user.avatar_url) ? user.avatar_url : cleanFallbackAvatar;
    return {
      name: resolvedName,
      username: user.username || fallbackObj.username || 'user',
      avatar: getRefinedAvatar(resolvedName, rawAvatar),
      badge: user.badge_type || (user.is_verified ? 'blue' : fallbackObj.badge)
    };
  };

  // Edit Profile Modal states
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showCentralManager, setShowCentralManager] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [usernameStatus, setUsernameStatus] = useState({ checking: false, available: null, reason: '' });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const usernameCheckTimerRef = useRef(null);
  const editAvatarInputRef = useRef(null);

  const openEditProfileModal = () => {
    setEditName(adminData?.name || '');
    setEditBio(adminData?.bio || '');
    setEditTags(adminData?.tags?.join(', ') || '');
    setEditUsername(adminData?.username || adminData?.email?.split('@')[0] || '');
    setEditAvatar(adminData?.avatar_url || '');
    setUsernameStatus({ checking: false, available: true, reason: 'Current username' });
    setShowEditProfileModal(true);
  };

  const checkUsernameAvailability = (username) => {
    setEditUsername(username);
    
    if (usernameCheckTimerRef.current) {
      clearTimeout(usernameCheckTimerRef.current);
    }
    
    const cleanVal = username.trim().toLowerCase();
    if (!cleanVal) {
      setUsernameStatus({ checking: false, available: null, reason: '' });
      return;
    }

    if (adminData && adminData.username && adminData.username.toLowerCase() === cleanVal) {
      setUsernameStatus({ checking: false, available: true, reason: 'This is your current handle' });
      return;
    }
    
    setUsernameStatus({ checking: true, available: null, reason: 'Checking availability...' });
    
    // O(1) indexed Supabase lookup + local cache (zero load on Render server even at 100M+ users)
    usernameCheckTimerRef.current = setTimeout(async () => {
      try {
        const result = await globalUsernameRegistry.checkAvailability(cleanVal, adminId);
        setUsernameStatus({
          checking: false,
          available: result.available,
          reason: result.reason
        });
      } catch (err) {
        console.error('Error checking username:', err);
        setUsernameStatus({ checking: false, available: false, reason: 'Connection error checking availability.' });
      }
    }, 350);
  };

  const handleEditAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('avatar', file);
    
    setIsSavingProfile(true);
    try {
      const res = await fetch(`${API_URL}/api/profile/avatar`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        const returnedUrl = data.url || data.data?.avatar_url;
        if (returnedUrl) {
          setEditAvatar(returnedUrl);
        }
      } else {
        alert('Failed to upload avatar.');
      }
    } catch (err) {
      console.error('Error uploading avatar:', err);
      alert('Error uploading avatar.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const hasProfileEdits = useMemo(() => {
    if (!showEditProfileModal) return false;
    const origName = String(adminData?.name || '').trim();
    const origUser = String(adminData?.username || adminData?.email?.split('@')[0] || '').trim().toLowerCase();
    const origBio = String(adminData?.bio || '').trim();
    const origTags = (Array.isArray(adminData?.tags) ? adminData.tags : []).map(t => String(t).trim()).filter(Boolean).join(',');
    const origAvatar = String(adminData?.avatar_url || '');

    const curName = String(editName || '').trim();
    const curUser = String(editUsername || '').trim().toLowerCase();
    const curBio = String(editBio || '').trim();
    const curTags = String(editTags || '').split(',').map(t => t.trim()).filter(Boolean).join(',');
    const curAvatar = String(editAvatar || '');

    return (
      curName !== origName ||
      curUser !== origUser ||
      curBio !== origBio ||
      curTags !== origTags ||
      curAvatar !== origAvatar
    );
  }, [showEditProfileModal, adminData, editName, editUsername, editBio, editTags, editAvatar]);

  const handleSaveEditProfile = async () => {
    // Zero-Load Smart Guard: If user only reviewed profile and changed nothing, exit immediately with 0 DB/server calls!
    if (!hasProfileEdits) {
      setShowEditProfileModal(false);
      return;
    }

    const cleanUsername = editUsername.trim().toLowerCase();
    const isSameUsername = adminData?.username && adminData.username.toLowerCase() === cleanUsername;
    if (!isSameUsername && cleanUsername.length >= 3 && usernameStatus.available === false) {
      return;
    }
    
    setIsSavingProfile(true);
    try {
      const parsedTags = editTags.split(',').map(t => t.trim()).filter(Boolean);

      // 1. True Delta Patch Save (only writes the exact changed fields/tables; unchanged DP/username/etc. are untouched)
      const { profile: updatedUser, deltaPatch, changedFields } = await globalUsernameRegistry.saveCanonicalProfile({
        userId: adminId,
        oldUsername: adminData?.username || '',
        oldProfile: adminData,
        name: editName,
        username: cleanUsername,
        bio: editBio,
        tags: parsedTags,
        avatar_url: editAvatar
      });

      // 2. Non-blocking delta sync to Render backend ONLY with the changed fields
      if (deltaPatch && Object.keys(deltaPatch).length > 0) {
        fetch(`${API_URL}/api/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify(deltaPatch)
        }).catch(() => {});
      }

      if (updatedUser) {
        setAdminData(updatedUser);
        syncCanonicalUserFields(adminId, updatedUser);
        try {
          localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(updatedUser));
          if (changedFields?.nameChanged) localStorage.setItem('userName', updatedUser.name || '');
          if (changedFields?.usernameChanged) localStorage.setItem('userHandle', updatedUser.username || '');
          if (changedFields?.avatarChanged) localStorage.setItem('userAvatar', updatedUser.avatar_url || '');
        } catch (e) {}

        setAllUsers(prev => (prev || []).map(u => 
          (String(u.id) === String(adminId) || String(u._id) === String(adminId))
            ? { ...u, ...updatedUser }
            : u
        ));

        // Only update reels/posts in UI memory if identity/avatar/name/handle actually changed
        if (changedFields?.nameChanged || changedFields?.usernameChanged || changedFields?.avatarChanged) {
          const applyReelUpdate = (reel) => {
            if (String(reel.creator_id) === String(adminId)) {
              return {
                ...reel,
                creator_name: updatedUser.name,
                creator_handle: updatedUser.username,
                creator_avatar: updatedUser.avatar_url
              };
            }
            return reel;
          };

          setReelsFeed(prev => (prev || []).map(applyReelUpdate));
          setAllReelsFull(prev => (prev || []).map(applyReelUpdate));
          setStatuses(prev => (prev || []).map(applyReelUpdate));
        }

        if (changedFields?.nameChanged || changedFields?.usernameChanged || changedFields?.avatarChanged || changedFields?.tagsChanged) {
          setFeed(prev => rankFeed((prev || []).map(post => {
            if (String(post.author_id) === String(adminId)) {
              return {
                ...post,
                author_name: updatedUser.name,
                author_handle: updatedUser.username,
                author_avatar: updatedUser.avatar_url
              };
            }
            return post;
          }), adminId));
        }

        setShowEditProfileModal(false);
      }
    } catch (err) {
      console.error('Error saving profile:', err);
      alert(err.message || 'Error saving profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const [token, setToken] = useState(() => localStorage.getItem('adminToken'));

  // Global Event Listener: Deep link directly into Clips (Reels) section from Messenger or Links
  useEffect(() => {
    const handleOpenReelViewer = (e) => {
      const { id, reel } = e.detail || {};
      if (!id && !reel) return;

      const targetId = String(id || reel?.id || reel?._id);
      const allReels = allReelsFull && allReelsFull.length > 0 ? allReelsFull : reelsFeed;
      const foundIdx = allReels.findIndex(r => String(r.id || r._id) === targetId);

        if (foundIdx !== -1) {
        activeClipIdRef.current = targetId;
        setRequestedClipId('');
        setViewingMedia('all');
        setActiveStoryIndex(foundIdx);
        setActiveTab('clips');
      } else if (reel) {
        const normReel = normalizeReelData(reel);
        activeClipIdRef.current = targetId;
        setRequestedClipId('');
        setAllReelsFull(prev => [normReel, ...(prev || []).filter(r => String(r.id || r._id) !== targetId)]);
        setViewingMedia('all');
        setActiveStoryIndex(0);
        setActiveTab('clips');
      } else {
        activeClipIdRef.current = targetId;
        setRequestedClipId(targetId);
        setViewingMedia('all');
        setActiveStoryIndex(0);
        setActiveTab('clips');
      }
    };

    window.addEventListener('open-reel-viewer', handleOpenReelViewer);
    return () => window.removeEventListener('open-reel-viewer', handleOpenReelViewer);
  }, [allReelsFull, reelsFeed]);

  // Deep-link resolver for shared Clip URLs (?clip=ID, ?reel=ID, /clips/ID):
  // Finds the exact clip in loaded reels or fetches directly from Supabase/API so refresh/share always lands on THAT exact reel.
  useEffect(() => {
    const targetId = String(requestedClipId || '').trim();
    if (!targetId) return;

    const list = allReelsFull && allReelsFull.length > 0 ? allReelsFull : reelsFeed;
    const foundIdx = (list || []).findIndex(r => String(r?.id || r?._id || r?.$id || '') === targetId);
    if (foundIdx !== -1) {
      if ((!allReelsFull || allReelsFull.length === 0) && reelsFeed.length > 0) {
        setAllReelsFull(reelsFeed);
      }
      setViewingMedia('all');
      setActiveStoryIndex(foundIdx);
      setActiveTab('clips');
      setRequestedClipId('');
      return;
    }

    if (fetchedSingleClipIdsRef.current.has(targetId)) return;
    fetchedSingleClipIdsRef.current.add(targetId);

    let cancelled = false;
    (async () => {
      try {
        let rawDoc = null;
        const { data: sbRow } = await supabase
          .from('collections')
          .select('id, collection_name, document, updated_at')
          .eq('id', targetId)
          .eq('collection_name', 'reels')
          .maybeSingle();

        if (sbRow && sbRow.document) {
          rawDoc = { ...sbRow.document, id: sbRow.id, _id: sbRow.id, _collection: 'reels', created_at: sbRow.document?.created_at || sbRow.updated_at };
        } else {
          const res = await fetch(`${API_URL}/api/reels/${encodeURIComponent(targetId)}`).catch(() => null);
          const payload = res && res.ok ? await res.json().catch(() => null) : null;
          const item = payload?.data || payload;
          if (item && (item.id || item._id)) {
            rawDoc = { ...item, _collection: 'reels' };
          }
        }

        if (cancelled) return;
        if (rawDoc) {
          const norm = normalizeReelData(rawDoc);
          const normId = String(norm?.id || norm?._id || '');
          if (normId) {
            knownReelIdsRef.current.add(normId);
            sbAuthoritativeReelsRef.current?.add(normId);
            setAllReelsFull(prev => [norm, ...(prev || []).filter(r => String(r?.id || r?._id || '') !== normId)]);
            setReelsFeed(prev => [norm, ...(prev || []).filter(r => String(r?.id || r?._id || '') !== normId)]);
            setViewingMedia('all');
            setActiveStoryIndex(0);
            setActiveTab('clips');
          }
        }
      } catch (err) {
        console.warn('Deep-link clip lookup error:', err);
      } finally {
        if (!cancelled) {
          setRequestedClipId('');
        }
      }
    })();

    return () => { cancelled = true; };
  }, [requestedClipId, allReelsFull, reelsFeed]);

  // Keep Clips viewer pinned to the same active clip even if live feed updates reorder/prepend reels
  useEffect(() => {
    if (activeTab !== 'clips' || requestedClipId) return;
    if (viewingMedia === 'search' || viewingMedia === 'recommendation' || viewingMedia === 'status') return;
    const pinnedId = String(activeClipIdRef.current || '').trim();
    if (!pinnedId || !Array.isArray(allReelsFull) || allReelsFull.length === 0) return;
    const alignedIdx = allReelsFull.findIndex(r => String(r?.id || r?._id || r?.$id || '') === pinnedId);
    if (alignedIdx !== -1 && alignedIdx !== activeStoryIndex) {
      setActiveStoryIndex(alignedIdx);
    }
  }, [allReelsFull, activeTab, requestedClipId, viewingMedia]);

  const [adminId, setAdminId] = useState(() => localStorage.getItem('adminId'));

  // A profile click carries the canonical author ID. Resolve that exact ID
  // from D1 if the profile list has not loaded yet; never invent a member.
  useEffect(() => {
    const selected = String(selectedProfileId || '').trim();
    if (!selected || selected === String(adminId || '')) {
      setSelectedProfileRecord(null);
      return undefined;
    }
    const canonicalId = resolveLegacyIdAlias(selected);
    const known = (allUsers || []).find((u) =>
      String(u.id) === canonicalId ||
      String(u._id) === canonicalId ||
      String(u.username || '').toLowerCase() === selected.replace(/^@+/, '').toLowerCase()
    );
    if (known) {
      setSelectedProfileRecord(known);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        let query = supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url, status, created_at');
        query = isFakeOrSyntheticId(canonicalId)
          ? query.eq('username', selected.replace(/^@+/, '').toLowerCase())
          : query.eq('id', canonicalId);
        const { data, error } = await query.maybeSingle();
        if (!cancelled && !error && data) {
          const normalized = normalizeCanonicalProfile(data);
          if (normalized) {
            setSelectedProfileRecord(normalized);
            setAllUsers((prev) => normalizeCanonicalProfiles([...(prev || []), normalized]));
          }
        }
      } catch (_) {}
    })();
    return () => { cancelled = true; };
  }, [selectedProfileId, adminId, allUsers]);

  const handleToggleFeedLike = useCallback(async (rawPostId, fallbackLikes = 0) => {
    const postId = normalizePostId(rawPostId);
    if (!postId) return;
    const activeUid = adminId || localStorage.getItem('adminId') || '';
    if (!activeUid) return;

    let prevState = { liked: false, count: Number(fallbackLikes) || 0 };
    setPostLikes(prev => {
      const current = prev[postId] || { liked: false, count: Number(fallbackLikes) || 0 };
      prevState = current;
      const nextLiked = !current.liked;
      return {
        ...prev,
        [postId]: {
          liked: nextLiked,
          count: nextLiked ? current.count + 1 : Math.max(0, current.count - 1)
        }
      };
    });

    const synced = await toggleLikeCanonical({
      postId,
      userId: activeUid,
      targetType: 'news',
      currentLiked: prevState.liked,
      currentCount: prevState.count
    });
    if (synced?.persisted) {
      setPostLikes(prev => ({
        ...prev,
        [postId]: { liked: synced.liked, count: synced.count }
      }));
    }
  }, [adminId]);

  const [atomCounts, setAtomCounts] = useState({});

  useEffect(() => {
    const ids = (feed || []).map(normalizePostId).filter(Boolean);
    if (ids.length === 0) return;
    let cancelled = false;
    fetchPostLikesMap(ids, adminId || localStorage.getItem('adminId') || '').then((map) => {
      if (!cancelled && map && Object.keys(map).length > 0) {
        setPostLikes((prev) => ({ ...prev, ...map }));
      }
    });
    fetchAtomCountsMap(ids).then((counts) => {
      if (!cancelled && counts) {
        setAtomCounts((prev) => ({ ...prev, ...counts }));
      }
    });
    return () => { cancelled = true; };
  }, [feed, adminId]);

  // ─── Record User Identity & Anti-Corruption Login Session in Supabase ───
  useEffect(() => {
    if (adminId || adminData?.id || adminData?._id) {
      const uid = String(adminId || adminData?.id || adminData?._id || '').trim();
      const uname = adminData?.username || adminData?.email?.split('@')[0] || localStorage.getItem('userHandle') || 'user';
      if (uid) {
        featureStorageService.recordUserLogin({
          userId: uid,
          username: uname,
          email: adminData?.email || ''
        });
      }
    }
  }, [adminId, adminData]);

  // Canonical live refresh helper (merges fast Supabase collections + Render API, never wipes non-empty state)
  const fetchAllData = useCallback(async () => {
    try {
      const now = Date.now();
      const [sbNewsRes, sbReelsRes, newsRes, reelsRes, profilesRes] = await Promise.all([
        supabase.from('collections').select('id, document, updated_at').eq('collection_name', 'news').order('updated_at', { ascending: false }).limit(80),
        supabase.from('collections').select('id, document, updated_at').eq('collection_name', 'reels').order('updated_at', { ascending: false }).limit(80),
        fetch(`${API_URL}/api/news?_t=${now}`).catch(() => null),
        fetch(`${API_URL}/api/reels?_t=${now}`).catch(() => null),
        fetchCanonicalProfiles().catch(() => null)
      ]);

      const deletedSet = getRecentlyDeletedIdsSet();
      const sbReels = (!sbReelsRes.error && Array.isArray(sbReelsRes?.data))
        ? sbReelsRes.data.map(r => normalizeReelData({ ...(r.document || {}), id: r.id, _id: r.id, _collection: 'reels', created_at: r.document?.created_at || r.updated_at })).filter(r => r && !deletedSet.has(String(r.id || r._id || '')))
        : [];
      if (!sbReelsRes.error && Array.isArray(sbReelsRes?.data)) {
        sbAuthoritativeReelsRef.current = new Set(sbReels.map(r => String(r.id || r._id || '')).filter(Boolean));
      }
      const rawApiReels = (reelsRes && reelsRes.ok) ? (((await reelsRes.json().catch(() => ({})))?.data || []).map(r => normalizeReelData({ ...r, _collection: 'reels' })).filter(Boolean)) : [];
      const apiReels = rawApiReels.filter(r => {
        const k = String(r?.id || r?._id || '');
        if (!k || deletedSet.has(k)) return false;
        if (sbAuthoritativeReelsRef.current && sbAuthoritativeReelsRef.current.size > 0 && !sbAuthoritativeReelsRef.current.has(k)) return false;
        return true;
      });
      const mergedReelsMap = new Map();
      [...sbReels, ...apiReels].forEach(item => {
        const k = String(item?.id || item?._id || '');
        if (k) {
          knownReelIdsRef.current.add(k);
          if (!mergedReelsMap.has(k)) mergedReelsMap.set(k, item);
        }
      });
      const mergedReels = Array.from(mergedReelsMap.values());
      if (mergedReels.length > 0 || sbAuthoritativeReelsRef.current) {
        setAllReelsFull(mergedReels);
        setReelsFeed(mergedReels);
        setStatuses(mergedReels.slice(0, Number(localStorage.getItem('TRENDING_REELS_LIMIT')) || 12));
        try {
          localStorage.setItem('SEENLY_CACHE_ALL_REELS', JSON.stringify(mergedReels));
          localStorage.setItem('SEENLY_CACHE_REELS', JSON.stringify(mergedReels));
        } catch (_) {}
      }

      const sbNews = (!sbNewsRes.error && Array.isArray(sbNewsRes?.data))
        ? sbNewsRes.data.map(r => ({ ...(r.document || {}), id: r.id, _id: r.id, _collection: 'news', created_at: r.document?.created_at || r.updated_at })).filter(p => !deletedSet.has(String(p.id || p._id || '')))
        : [];
      if (!sbNewsRes.error && Array.isArray(sbNewsRes?.data)) {
        sbAuthoritativeNewsRef.current = new Set(sbNews.map(p => String(p.id || p._id || '')).filter(Boolean));
      }
      const rawApiNews = (newsRes && newsRes.ok) ? (((await newsRes.json().catch(() => ({})))?.data || []).map(n => ({ ...n, _collection: 'news' }))) : [];
      const apiNews = rawApiNews.filter(n => {
        const k = String(n?.id || n?._id || '');
        if (!k || deletedSet.has(k)) return false;
        if (sbAuthoritativeNewsRef.current && sbAuthoritativeNewsRef.current.size > 0 && !sbAuthoritativeNewsRef.current.has(k)) return false;
        return true;
      });
      const mergedNewsMap = new Map();
      [...sbNews, ...apiNews].forEach(item => {
        const k = String(item?.id || item?._id || '');
        if (k && !mergedNewsMap.has(k)) mergedNewsMap.set(k, item);
      });
      const cleanAuthoritativeNews = sanitizeFeedPosts(Array.from(mergedNewsMap.values()), knownReelIdsRef.current);
      if (cleanAuthoritativeNews.length > 0 || sbAuthoritativeNewsRef.current) {
        setFeed(prev => {
          const serverNewsIds = new Set(cleanAuthoritativeNews.map(p => String(p.id || p._id || '')));
          const pendingLocal = (prev || []).filter(p => isFreshLocalPending(p, serverNewsIds) && !deletedSet.has(String(p.id || p._id || '')) && !knownReelIdsRef.current.has(String(p.id || p._id || '')));
          const combined = sanitizeFeedPosts([...cleanAuthoritativeNews, ...pendingLocal], knownReelIdsRef.current);
          const ranked = rankFeed(combined, adminId);
          try { localStorage.setItem('SEENLY_CACHE_FEED', JSON.stringify(ranked)); } catch (_) {}
          return ranked;
        });
      } else if (knownReelIdsRef.current.size > 0) {
        setFeed(prev => sanitizeFeedPosts(prev, knownReelIdsRef.current));
      }

      if (Array.isArray(profilesRes) && profilesRes.length > 0) {
        setAllUsers(profilesRes);
        try { localStorage.setItem('SEENLY_CACHE_USERS', JSON.stringify(profilesRes)); } catch (_) {}
      }
      // Refresh current user's identity strictly from Supabase canonical source (never overwrite from /api/profiles)
      if (adminId) {
        const canonicalMe = await resolveCanonicalUser({
          uid: adminId,
          email: localStorage.getItem('userEmail') || ''
        });
        if (canonicalMe) {
          setAdminData(canonicalMe);
          try {
            localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(canonicalMe));
            localStorage.setItem('userHandle', canonicalMe.username || '');
            localStorage.setItem('userName', canonicalMe.name || '');
            localStorage.setItem('userAvatar', canonicalMe.avatar_url || '');
          } catch (_) {}
        }
      }
    } catch (err) {
      console.warn('Live refresh notice:', err);
    }
  }, [adminId, rankFeed]);

  const activeTabRef = useRef(activeTab);
  const activeStoryIndexRef = useRef(activeStoryIndex);
  useEffect(() => { activeTabRef.current = activeTab; }, [activeTab]);
  useEffect(() => { activeStoryIndexRef.current = activeStoryIndex; }, [activeStoryIndex]);

  // ─── Ultra-Low Latency Global Realtime Live Mirror (Zero over-requests, instant delete/create/settings sync) ───
  useEffect(() => {
    realtimeSyncService.init(adminId);
    let refreshTimer = null;

    const removeItemEverywhere = (targetId) => {
      const clean = String(targetId || '').trim();
      if (!clean) return;
      recordRecentlyDeletedId(clean);
      purgeItemFromLocalCaches(clean);
      sbAuthoritativeReelsRef.current?.delete(clean);
      sbAuthoritativeNewsRef.current?.delete(clean);
      setFeed(prev => (prev || []).filter(p => String(p.id || p._id || p.$id) !== clean));
      setReelsFeed(prev => (prev || []).filter(r => String(r.id || r._id || r.$id) !== clean));
      setAllReelsFull(prev => (prev || []).filter(r => String(r.id || r._id || r.$id) !== clean));
      setStatuses(prev => (prev || []).filter(s => String(s.id || s._id || s.$id) !== clean));
    };

    const upsertLiveReel = (rawReel) => {
      if (!rawReel || typeof rawReel !== 'object') return;
      const norm = normalizeReelData({ ...rawReel, _collection: 'reels' });
      const cleanId = String(norm?.id || norm?._id || '').trim();
      if (!cleanId) return;
      if (getRecentlyDeletedIdsSet().has(cleanId)) return;

      knownReelIdsRef.current.add(cleanId);
      sbAuthoritativeReelsRef.current?.add(cleanId);

      const upsertIntoList = (prev, { preserveViewerPosition = false, limit = 0 } = {}) => {
        const arr = Array.isArray(prev) ? prev : [];
        const existingIdx = arr.findIndex(r => String(r?.id || r?._id || r?.$id || '') === cleanId);
        let next;
        if (existingIdx !== -1) {
          next = arr.map((r, i) => (i === existingIdx ? { ...r, ...norm } : r));
        } else if (preserveViewerPosition && activeTabRef.current === 'clips' && arr.length > 0) {
          const insertAt = Math.min(arr.length, Math.max(1, (activeStoryIndexRef.current || 0) + 1));
          next = [...arr.slice(0, insertAt), norm, ...arr.slice(insertAt)];
        } else {
          next = [norm, ...arr];
        }
        return limit > 0 ? next.slice(0, limit) : next;
      };

      setAllReelsFull(prev => {
        const next = upsertIntoList(prev, { preserveViewerPosition: true });
        try { localStorage.setItem('SEENLY_CACHE_ALL_REELS', JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setReelsFeed(prev => {
        const next = upsertIntoList(prev);
        try { localStorage.setItem('SEENLY_CACHE_REELS', JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setStatuses(prev => {
        const limit = Number(localStorage.getItem('TRENDING_REELS_LIMIT')) || 12;
        const next = upsertIntoList(prev, { limit });
        try { localStorage.setItem('SEENLY_CACHE_STATUSES', JSON.stringify(next)); } catch (_) {}
        return next;
      });
    };

    const unsubscribe = realtimeSyncService.subscribe((event) => {
      if (event.type === 'mirror_action') {
        if (event.action === 'delete_item' && event.id) {
          removeItemEverywhere(event.id);
        } else if (event.action === 'reel_created' && event.reel) {
          upsertLiveReel(event.reel);
        } else if (event.action === 'settings_updated' && event.settings) {
          window.dispatchEvent(new CustomEvent('siteSettingsUpdated', { detail: event.settings }));
        }
      } else if (event.type === 'collection_change') {
        const col = event.collection;
        if (event.eventType === 'DELETE' && event.record?.id) {
          removeItemEverywhere(event.record.id);
          return;
        }
        if (col === 'settings' && event.record?.document) {
          window.dispatchEvent(new CustomEvent('siteSettingsUpdated', { detail: event.record.document }));
          return;
        }
        if (col === 'reels' && event.record?.document) {
          upsertLiveReel({
            ...event.record.document,
            id: event.record.id || event.record.document.id,
            _id: event.record.id || event.record.document._id,
            created_at: event.record.document?.created_at || event.record.updated_at
          });
          return;
        }
        if (col === 'news' || col === 'reels') {
          if (refreshTimer) clearTimeout(refreshTimer);
          refreshTimer = setTimeout(() => {
            fetchAllData();
          }, 1500);
        }
      } else if (event.type === 'post_change') {
        if (event.eventType === 'DELETE' && event.record?.id) {
          removeItemEverywhere(event.record.id);
        }
      } else if (event.type === 'new_message') {
        setUnreadMessagesCount(prev => (prev || 0) + 1);
      } else if (event.type === 'profile_updated') {
        if (event.profile?.id === adminId) {
          setAdminData(prev => ({ ...prev, ...event.profile }));
        }
      }
    });

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      unsubscribe();
    };
  }, [adminId, fetchAllData]);

  // ─── Global Chat Notification System ───────────────────────────
  useEffect(() => {
    // Request notification permission on first login + subscribe to Push
    if (token && adminId && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') subscribeToPush(adminId);
      });
    } else if (token && adminId && 'Notification' in window && Notification.permission === 'granted') {
      subscribeToPush(adminId);
    }

    // Subscribe to Web Push (for phone notifications even when browser is closed)
    async function subscribeToPush(userId) {
      try {
        const reg = await navigator.serviceWorker?.ready;
        if (!reg) return;

        // Get VAPID public key from Go server
        const GO_API = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
          ? 'http://localhost:8081' : 'https://seenly-go-engine.onrender.com';
        
        const vapidRes = await fetch(`${GO_API}/api/push/vapid`);
        const { publicKey } = await vapidRes.json();
        if (!publicKey) return;

        // Convert VAPID key to Uint8Array
        const urlBase64ToUint8Array = (base64String) => {
          const padding = '='.repeat((4 - base64String.length % 4) % 4);
          const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
          const rawData = window.atob(base64);
          return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
        };

        // Subscribe
        const subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey)
        });

        // Send subscription to Go server
        await fetch(`${GO_API}/api/push/subscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: userId, subscription: subscription.toJSON() })
        });
        console.log('📱 Push subscription registered for phone notifications');
      } catch(e) {
        console.warn('Push subscription failed:', e);
      }
    }

    // Listen for service worker "NAVIGATE_TO_CHAT" messages (when user clicks a notification)
    const handleSwMessage = (event) => {
      if (event.data && event.data.type === 'NAVIGATE_TO_CHAT') {
        setActiveTab('messages');
      }
    };
    navigator.serviceWorker?.addEventListener('message', handleSwMessage);

    // Connect a dedicated notification WebSocket (separate from ChatMessenger's WS)
    if (!token || !adminId) return;

    const wsUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
      ? 'ws://localhost:8081/ws/chat' 
      : 'wss://seenly-go-engine.onrender.com/ws/chat';

    const notifSocket = new WebSocket(wsUrl);
    
    notifSocket.onopen = () => {
      notifSocket.send(JSON.stringify({ type: 'identify', sender_id: adminId }));
    };

    notifSocket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'new_message') {
          const m = data.payload;
          if (m.sender_id === adminId) return; // Don't notify for own messages

          // Only show browser notification if the tab is not focused OR user is not on messages tab
          if (document.hidden || activeTab !== 'messages') {
            const senderName = m.sender_name || 'Someone';
            const msgPreview = m.content?.substring(0, 60) || 'Sent you a message';

            // Try service worker notification first (works even when tab is in background)
            if (navigator.serviceWorker?.controller) {
              navigator.serviceWorker.controller.postMessage({
                type: 'SHOW_NOTIFICATION',
                title: `💬 ${senderName}`,
                body: msgPreview,
                chatId: m.chat_id
              });
            } else if ('Notification' in window && Notification.permission === 'granted') {
              // Fallback to regular Notification API
              const notif = new Notification(`💬 ${senderName}`, {
                body: msgPreview,
                icon: '/logo192.png',
                badge: '/logo192.png',
                vibrate: [200, 100, 200],
                tag: 'seenly-chat-' + (m.chat_id || 'general'),
                renotify: true
              });
              notif.onclick = () => {
                window.focus();
                setActiveTab('messages');
                notif.close();
              };
            }
          }
        }
      } catch(e) { /* ignore parse errors */ }
    };

    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleSwMessage);
      notifSocket.close();
    };
  }, [token, adminId]);

  // Global Deep Integration: open-chat-with-user, real-time unread sync & initial unread count
  useEffect(() => {
    const handleOpenChatWithUser = (e) => {
      const targetUser = e?.detail;
      if (!targetUser) return;
      requireValidProfile(() => {
        setInitialChatUser(targetUser);
        setActiveTab('messages');
      });
    };

    const handleUnreadSync = (e) => {
      setUnreadMessagesCount(Math.max(0, Number(e?.detail) || 0));
    };

    window.addEventListener('open-chat-with-user', handleOpenChatWithUser);
    window.addEventListener('seenly-unread-sync', handleUnreadSync);

    const syncInitialUnread = async () => {
      if (!token || !adminId) {
        setUnreadMessagesCount(0);
        return;
      }
      try {
        const { data: partData } = await supabase
          .from('chat_participants')
          .select('chat_id')
          .eq('user_id', adminId);
        const chatIds = (partData || [])
          .map(c => c.chat_id)
          .filter(id => id && id !== '7d376380-7e02-4cdd-aa8d-dd939342b489');
        if (chatIds.length === 0) {
          setUnreadMessagesCount(0);
          return;
        }
        const { count } = await supabase
          .from('messages')
          .select('id', { count: 'exact', head: true })
          .in('chat_id', chatIds)
          .neq('sender_id', adminId)
          .neq('sender_id', 'sys_visitor_log')
          .neq('status', 'read');
        if (typeof count === 'number') {
          setUnreadMessagesCount(count);
        }
      } catch (_) {}
    };
    syncInitialUnread();
    if (token && adminId) {
      socialFollowService.hydrateFollowedCreators(adminId);
    }
    fetchUserNotifications(adminId).then((list) => {
      try {
        const lastRead = new Date(localStorage.getItem(getNotifReadStorageKey(adminId)) || 0).getTime();
        const unread = list.filter((item) => new Date(item.createdAt).getTime() > lastRead).length;
        setUnreadNotifCount(unread);
      } catch (_) {}
    }).catch(() => {});

    return () => {
      window.removeEventListener('open-chat-with-user', handleOpenChatWithUser);
      window.removeEventListener('seenly-unread-sync', handleUnreadSync);
    };
  }, [token, adminId]);



  // Load Initial Backend Data
  useEffect(() => {
    const skipSplash = shouldSkipSplash();
    if (!skipSplash) {
      setIsLoading(true);
      try { sessionStorage.setItem('SEENLY_SPLASH_SHOWN', '1'); } catch (_) {}
    } else {
      setIsLoading(false);
    }
    const now = Date.now();
    const viewerId = localStorage.getItem('adminId') || '';

    const fetchAndFilterReels = () => {
      const now = Date.now();
      const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
      const reelsPromise = fetch(`${API_URL}/api/reels?limit=500&_t=${now}&viewer_id=${viewerId}`)
        .then(res => res.ok ? res.json() : { data: [] })
        .then(data => {
          if (data && Array.isArray(data.data)) {
            const deletedSet = getRecentlyDeletedIdsSet();
            let allReels = data.data
              .map(normalizeReelData)
              .filter(r => {
                if (!r) return false;
                const k = String(r.id || r._id || '');
                if (!k || deletedSet.has(k)) return false;
                if (sbAuthoritativeReelsRef.current && sbAuthoritativeReelsRef.current.size > 0 && !sbAuthoritativeReelsRef.current.has(k)) {
                  return false;
                }
                return true;
              });
            allReels.forEach(r => {
              const k = String(r?.id || r?._id || '').trim();
              if (k) knownReelIdsRef.current.add(k);
            });
            setFeed(prev => sanitizeFeedPosts(prev, knownReelIdsRef.current));
            const limit = Number(localStorage.getItem('TRENDING_REELS_LIMIT')) || 12;
            
            // 24-Hour Velocity Engagement Algorithm
            const scoredReels = allReels.map(r => {
              const views = Number(r.views || r.view_count || 0);
              const likes = Number(r.likes || r.like_count || 0);
              const comments = Number(r.comments || r.comment_count || 0);
              const shares = Number(r.shares || r.share_count || 0);
              const createdMs = new Date(r.created_at || r.timestamp || now).getTime();
              const hoursSinceUpload = Math.max(0, (now - createdMs) / (1000 * 60 * 60));
              const isWithin24h = (now - createdMs) <= TWENTY_FOUR_HOURS;
              const engagementScore = ((views * 1.0) + (likes * 2.5) + (comments * 3.5) + (shares * 5.0)) / Math.pow(hoursSinceUpload + 2, 1.5);
              return {
                ...r,
                trendingScore: engagementScore,
                trending_started_at: r.trending_started_at || new Date(createdMs).toISOString(),
                trending_expires_at: r.trending_expires_at || new Date(createdMs + TWENTY_FOUR_HOURS).toISOString(),
                isWithin24h
              };
            });

            // Sort by dynamic trending engagement score
            scoredReels.sort((a, b) => b.trendingScore - a.trendingScore);
            const trending24h = scoredReels.filter(r => r.isWithin24h);
            const finalTrending = trending24h.length >= 4 ? trending24h.slice(0, limit) : scoredReels.slice(0, limit);

            setReelsFeed(prev => {
              const map = new Map();
              [...(prev || []).filter(r => !deletedSet.has(String(r?.id || r?._id || ''))), ...finalTrending].forEach(r => {
                const k = String(r?.id || r?._id || '');
                if (k && !map.has(k)) map.set(k, r);
              });
              const merged = Array.from(map.values());
              try { localStorage.setItem('SEENLY_CACHE_REELS', JSON.stringify(merged)); } catch (_) {}
              return merged;
            });
            setStatuses(prev => {
              const map = new Map();
              const freshPrev = (prev || []).filter(r => {
                const k = String(r?.id || r?._id || '');
                return k && !deletedSet.has(k);
              });
              // Keep very recently added Supabase/local clips first so Aura Status always shows newest uploads live
              const recentTop = freshPrev.filter(r => (now - new Date(r.created_at || r.timestamp || 0).getTime()) <= 2 * 3600000);
              [...recentTop, ...finalTrending, ...freshPrev].forEach(r => {
                const k = String(r?.id || r?._id || '');
                if (k && !map.has(k)) map.set(k, r);
              });
              const mergedStatuses = Array.from(map.values()).slice(0, limit);
              try { localStorage.setItem('SEENLY_CACHE_STATUSES', JSON.stringify(mergedStatuses)); } catch (_) {}
              return mergedStatuses;
            });
            
            // Store ALL reels merged with existing Supabase reels, keeping newest clips surfaced near the top
            const allNormalized = allReels;
            const followedMap = useSocialStore?.getState?.()?.followedCreators || {};
            setAllReelsFull(prev => {
              const map = new Map();
              const verifiedPrev = (prev || []).filter(r => !deletedSet.has(String(r?.id || r?._id || '')));
              [...verifiedPrev, ...allNormalized].forEach(r => {
                const k = String(r?.id || r?._id || '');
                if (k && !map.has(k)) map.set(k, r);
              });
              const merged = Array.from(map.values());
              const nowMs = Date.now();
              merged.sort((a, b) => {
                const ageHrsA = Math.max(0.05, (nowMs - new Date(a.created_at || a.timestamp || 0).getTime()) / 3600000);
                const ageHrsB = Math.max(0.05, (nowMs - new Date(b.created_at || b.timestamp || 0).getTime()) / 3600000);
                // Keep brand-new uploads (< 3h) prioritized chronologically ahead of older engaged reels
                const freshBoostA = ageHrsA <= 3 ? 250 / (ageHrsA + 0.1) : 0;
                const freshBoostB = ageHrsB <= 3 ? 250 / (ageHrsB + 0.1) : 0;
                const engA = (Number(a.likes) || 0) * 3 + (Number(a.comments) || 0) * 4 + (Number(a.views) || 0) * 0.25 + (followedMap[String(a.creator_id || '')] ? 40 : 0);
                const engB = (Number(b.likes) || 0) * 3 + (Number(b.comments) || 0) * 4 + (Number(b.views) || 0) * 0.25 + (followedMap[String(b.creator_id || '')] ? 40 : 0);
                const rankA = freshBoostA + (engA + 15) / Math.pow(ageHrsA + 1.5, 1.15);
                const rankB = freshBoostB + (engB + 15) / Math.pow(ageHrsB + 1.5, 1.15);
                return rankB - rankA;
              });
              try {
                localStorage.setItem('SEENLY_CACHE_ALL_REELS', JSON.stringify(merged));
              } catch (e) {}
              return merged;
            });
          }
        })
        .catch(err => console.error('Failed to load reels', err));

      const statusPromise = fetch(`${API_URL}/api/global-status?_t=${now}`)
        .then(res => res.ok ? res.json() : { data: [] })
        .then(data => {
          if (data && Array.isArray(data.data) && data.data.length > 0) {
            const limit = Number(localStorage.getItem('TRENDING_REELS_LIMIT')) || 12;
            const normStatuses = data.data.map(normalizeReelData).slice(0, limit);
            setStatuses(prev => prev && prev.length > 0 ? prev : normStatuses);
          }
        })
        .catch(err => console.error('Failed to load status', err));

      return Promise.all([reelsPromise, statusPromise]);
    };

    window.addEventListener('trendingSettingsUpdated', fetchAndFilterReels);

    let isMounted = true;
    const loadCoreData = async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsFeedRefreshing(true);
      }

      // Offline First: If network is offline, immediately present rich cached/fallback data without delay
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        console.info("⚡ Offline mode detected: Presenting offline cache and fallback feed instantly");
        if (isMounted) {
          setFeed(prev => (prev && prev.length > 0 ? prev : fallbackFeed));
          setReelsFeed(prev => (prev && prev.length > 0 ? prev : fallbackReels));
          setStatuses(prev => (prev && prev.length > 0 ? prev : fallbackStatuses));
          setAllReelsFull(prev => (prev && prev.length > 0 ? prev : fallbackReels));
          setAllUsers(prev => normalizeCanonicalProfiles(prev));
          setLoadingProgress(100);
          setLoadingStatus("Offline Cache Ready");
          setIsFadingOutSplash(true);
          setTimeout(() => { if (isMounted) setIsLoading(false); }, 150);
        }
        return;
      }

      let attempts = 0;
      let success = false;
      const MAX_ATTEMPTS = 2;
      
      while (!success && attempts < MAX_ATTEMPTS && isMounted) {
        try {
          attempts++;
          if (isMounted && !isManualRefresh) {
            setLoadingStatus(attempts > 1 ? `Connecting to Server (Retry ${attempts})...` : "Connecting to Seenly Network...");
            setLoadingProgress(20 + (attempts * 20));
          }

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 6000);

          // 0. Fast-path Supabase fetch (strictly separated queries so Reels can NEVER leak into Feed)
          Promise.allSettled([
            supabase.from('collections').select('id, collection_name, document, updated_at').eq('collection_name', 'news').order('updated_at', { ascending: false }).limit(80),
            supabase.from('collections').select('id, collection_name, document, updated_at').eq('collection_name', 'reels').order('updated_at', { ascending: false }).limit(150)
          ])
            .then(([newsResSb, reelsResSb]) => {
              if (!isMounted) return;
              const deletedSet = getRecentlyDeletedIdsSet();
              const sbReelsOk = reelsResSb?.status === 'fulfilled' && !reelsResSb.value?.error;
              const sbReelRows = sbReelsOk ? (reelsResSb.value?.data || []) : [];
              const sbReels = sbReelRows
                .filter(r => r.collection_name === 'reels' && r.document && !deletedSet.has(String(r.id)))
                .map(r => normalizeReelData({ ...r.document, id: r.id, _id: r.id, _collection: 'reels', created_at: r.document?.created_at || r.updated_at }))
                .filter(Boolean);

              if (sbReelsOk) {
                sbAuthoritativeReelsRef.current = new Set(sbReels.map(r => String(r.id || r._id || '')).filter(Boolean));
              }

              sbReels.forEach(r => {
                const k = String(r?.id || r?._id || '').trim();
                if (k) knownReelIdsRef.current.add(k);
              });

              if (sbReels.length > 0) {
                const pinnedId = String(activeClipIdRef.current || '').trim();
                const sbIds = new Set(sbReels.map(r => String(r?.id || r?._id || '')));
                setAllReelsFull(prev => {
                  const pinnedExtra = pinnedId && !sbIds.has(pinnedId)
                    ? (prev || []).filter(r => String(r?.id || r?._id || '') === pinnedId)
                    : [];
                  const mergedSb = [...pinnedExtra, ...sbReels];
                  try { localStorage.setItem('SEENLY_CACHE_ALL_REELS', JSON.stringify(mergedSb)); } catch (_) {}
                  return mergedSb;
                });
                setReelsFeed(sbReels);
                const nextStatuses = sbReels.slice(0, Number(localStorage.getItem('TRENDING_REELS_LIMIT')) || 12);
                setStatuses(nextStatuses);
                try {
                  localStorage.setItem('SEENLY_CACHE_REELS', JSON.stringify(sbReels));
                  localStorage.setItem('SEENLY_CACHE_STATUSES', JSON.stringify(nextStatuses));
                } catch (_) {}
              }

              const sbNewsOk = newsResSb?.status === 'fulfilled' && !newsResSb.value?.error;
              const sbNewsRows = sbNewsOk ? (newsResSb.value?.data || []) : [];
              const sbPosts = sbNewsRows
                .filter(r => r.collection_name === 'news' && r.document && !deletedSet.has(String(r.id)))
                .map(r => ({ ...r.document, id: r.id, _id: r.id, _collection: 'news', created_at: r.document?.created_at || r.updated_at }));

              if (sbNewsOk) {
                sbAuthoritativeNewsRef.current = new Set(sbPosts.map(p => String(p.id || p._id || '')).filter(Boolean));
              }

              if (sbPosts.length > 0) {
                setFeed(prev => {
                  const sbServerIds = new Set(sbPosts.map(p => String(p.id || p._id || '')));
                  const verifiedPrev = (prev || []).filter(p => isFreshLocalPending(p, sbServerIds) && !deletedSet.has(String(p.id || p._id || '')) && !knownReelIdsRef.current.has(String(p.id || p._id || '')));
                  const clean = sanitizeFeedPosts([...sbPosts, ...verifiedPrev], knownReelIdsRef.current);
                  const ranked = rankFeed(clean, adminId);
                  try { localStorage.setItem('SEENLY_CACHE_FEED', JSON.stringify(ranked)); } catch (_) {}
                  return ranked;
                });
              } else if (sbReels.length > 0) {
                setFeed(prev => sanitizeFeedPosts(prev, knownReelIdsRef.current));
              }
            })
            .catch(() => {});

          // 1. Fetch Trending Reels & Statuses
          const reelsPromise = fetchAndFilterReels().then(() => {
            if (isMounted && !isManualRefresh) {
              setLoadingStatus("Loaded Trending Clips");
              setLoadingProgress(60);
            }
          }).catch(e => console.warn('Reels fetch notice:', e));

          // 2. Fetch Feed and Profiles simultaneously
          const [_, newsRes, profilesRes] = await Promise.all([
            reelsPromise,
            fetch(`${API_URL}/api/news`, { signal: controller.signal }),
            fetchCanonicalProfiles().catch(() => [])
          ]);
          clearTimeout(timeoutId);

          if (isMounted && !isManualRefresh) {
            setLoadingStatus("Synchronizing Feed & Profiles...");
            setLoadingProgress(85);
          }

          if (newsRes.ok) {
            const newsData = await newsRes.json();
            const profilesData = profilesRes;
            
            if (isMounted) {
              // Process profiles first so identity is ready
              const finalUsers = normalizeCanonicalProfiles(profilesData);
              if (finalUsers.length > 0) {
                setAllUsers(finalUsers);
                try { localStorage.setItem('SEENLY_CACHE_USERS', JSON.stringify(finalUsers)); } catch (e) {}
              }

              if (adminId) {
                const canonicalMe = await resolveCanonicalUser({
                  uid: adminId,
                  email: localStorage.getItem('userEmail') || ''
                });
                if (canonicalMe) {
                  setAdminData(canonicalMe);
                  try {
                    localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(canonicalMe));
                    localStorage.setItem('userName', canonicalMe.name || '');
                    localStorage.setItem('userHandle', canonicalMe.username || '');
                    localStorage.setItem('userAvatar', canonicalMe.avatar_url || '');
                  } catch (e) {}
                }
              }
              
              // Process and rank feed strictly from authoritative News posts (filtering out deleted/stale Render cache)
              if (newsData && Array.isArray(newsData.data)) {
                const deletedSet = getRecentlyDeletedIdsSet();
                const rawItems = newsData.data
                  .map(p => ({ ...p, _collection: 'news' }))
                  .filter(p => {
                    const k = String(p?.id || p?._id || '');
                    if (!k || deletedSet.has(k)) return false;
                    if (sbAuthoritativeNewsRef.current && sbAuthoritativeNewsRef.current.size > 0 && !sbAuthoritativeNewsRef.current.has(k)) {
                      return false;
                    }
                    return true;
                  });
                setFeed(prev => {
                  const verifiedPrev = (prev || []).filter(p =>
                    !deletedSet.has(String(p?.id || p?._id || '')) &&
                    !String(p?.id || p?._id || '').startsWith('fallback_') &&
                    (isFreshLocalPending(p, sbAuthoritativeNewsRef.current) || (p?._collection === 'news' && !p?._localPending && (!sbAuthoritativeNewsRef.current || sbAuthoritativeNewsRef.current.size === 0 || sbAuthoritativeNewsRef.current.has(String(p?.id || p?._id || ''))))) &&
                    !knownReelIdsRef.current.has(String(p?.id || p?._id || ''))
                  );
                  const clean = sanitizeFeedPosts([...rawItems, ...verifiedPrev], knownReelIdsRef.current);
                  const ranked = rankFeed(clean, adminId);
                  try { localStorage.setItem('SEENLY_CACHE_FEED', JSON.stringify(ranked)); } catch (e) {}
                  return ranked;
                });
              }
            }
          }

          if (isMounted) {
            setLoadingProgress(100);
            setLoadingStatus("Ready!");
            sessionStorage.setItem('SEENLY_SESSION_LOADED', 'true');
            success = true;
            
            setIsFadingOutSplash(true);
            setTimeout(() => {
              if (isMounted) setIsLoading(false);
            }, 250);
          }
        } catch (err) {
          console.warn("Data load network notice:", err);
          if (isMounted) {
            if (attempts >= MAX_ATTEMPTS) {
              setIsFadingOutSplash(true);
              setTimeout(() => { if (isMounted) setIsLoading(false); }, 200);
            }
          }
        } finally {
          if (isMounted && isManualRefresh) {
            setIsFeedRefreshing(false);
          }
        }
      }
    };

    const refetchCoreData = async () => {
      await loadCoreData(true);
    };

    loadCoreData();

    // CONNECT TO GOLANG WEBSOCKET FOR REAL-TIME REELS
    const wsUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
      ? 'ws://localhost:8081/ws/reels' 
      : `wss://${window.location.hostname.replace('react', 'go-server')}/ws/reels`;
      
    // Note: Since we are using standard WebSockets in Go instead of Socket.io, 
    // we need to use the native WebSocket API.
    let socket;
    try {
      socket = new WebSocket(wsUrl);
      
      socket.onopen = () => console.log('Golang WebSocket connected for real-time reels');
      
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          
          if (payload.type === 'initial_reels') {
             console.log('Received initial reels from Golang:', payload.data.length);
             // We can optionally use this instead of the REST API!
          } else if (payload.type === 'new_reel') {
            const newReel = payload.data;
            console.log('New reel received via Golang WebSocket!', newReel);
            setAllReelsFull(prev => {
              if (prev.some(r => r.id === newReel.id)) return prev;
              return [...prev, newReel]; // Append to the BOTTOM so the active video doesn't shift and stutter
            });
          }
        } catch (err) {
          console.error('Error parsing Golang WS message:', err);
        }
      };
      
    } catch (e) {
      console.error('WebSocket connection failed:', e);
    }

    return () => {
      if (socket) socket.close();
      isMounted = false;
      window.removeEventListener('trendingSettingsUpdated', fetchAndFilterReels);
    };
  }, []);

  // Fetch public profiles logic is now integrated into loadCoreData for guaranteed synchronization


  // Sync logic removed to show actual database content

  // Fetch recommendations (DB hashtags + backend reels) for Discover tab
  useEffect(() => {
    if (activeTab === 'search') {
      fetchTrendingHashtags(18, feed, allReelsFull).then((dbTags) => {
        if (dbTags.length > 0) {
          setRecommendations((prev) => ({
            ...prev,
            tags: dbTags.map((t) => t.name || t),
          }));
        }
      }).catch(() => {});

      fetch(`${API_URL}/api/recommendations`)
        .then(r => r.json())
        .then(data => {
          if (data.success && data.data) {
            setRecommendations((prev) => ({
              tags: (prev.tags && prev.tags.length > 0) ? prev.tags : (data.data.tags || []),
              reels: (data.data.reels || []).map(normalizeReelData)
            }));
          }
        }).catch(() => {});
    }
  }, [activeTab, feed, allReelsFull]);

  const openReelById = async (reelId) => {
    if (!reelId) return;
    const collections = [
      { type: 'reel', items: reelsFeed },
      { type: 'recommendation', items: recommendations.reels },
      { type: 'search', items: searchResults.reels },
      { type: 'status', items: statuses },
    ];

    for (const col of collections) {
      const idx = col.items.findIndex(item => String(item.id || item._id) === String(reelId));
      if (idx !== -1) {
        setViewingMedia(col.type);
        setActiveStoryIndex(idx);
        setActiveTab('stories');
        return;
      }
    }

    // Fallback: fetch directly
    try {
      const res = await fetch(`${API_URL}/api/reels/${encodeURIComponent(reelId)}`);
      if (res.ok) {
        const item = await res.json();
        if (item?.data) {
          const norm = normalizeReelData(item.data);
          setReelsFeed(prev => [norm, ...prev]);
          setAllReelsFull(prev => [norm, ...prev]);
          setViewingMedia('reel');
          setActiveStoryIndex(0);
          setActiveTab('stories');
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const runHybridSearch = async (rawQuery) => {
    const trimmed = String(rawQuery || '').trim();
    if (!trimmed) {
      setSearchResults({ users: [], posts: [], reels: [] });
      return;
    }

    setIsSearching(true);
    try {
      const lower = trimmed.toLowerCase();
      const tagSlug = normalizeHashtag(trimmed);

      let matchedPosts = [];
      let matchedReels = [];

      if (trimmed.startsWith('#') && tagSlug) {
        const tagRes = await searchContentByHashtag(tagSlug, { feed, reels: allReelsFull });
        matchedPosts = tagRes.posts;
        matchedReels = tagRes.reels;
      } else {
        matchedPosts = (feed || []).filter((p) => {
          const txt = `${p.title || ''} ${p.content || ''} ${p.caption || ''} ${p.author_name || ''} ${p.author_handle || ''}`.toLowerCase();
          return txt.includes(lower) || (Array.isArray(p.tags) && p.tags.some((t) => String(t).toLowerCase().includes(tagSlug || lower)));
        });
        matchedReels = (allReelsFull || []).filter((r) => {
          const txt = `${r.title || ''} ${r.caption || ''} ${r.creator_name || ''} ${r.creator_handle || ''}`.toLowerCase();
          return txt.includes(lower) || (Array.isArray(r.tags) && r.tags.some((t) => String(t).toLowerCase().includes(tagSlug || lower)));
        });
      }

      const matchedUsers = (allUsers || []).filter((u) => {
        const uname = `${u.name || ''} ${u.username || ''} ${u.handle || ''}`.toLowerCase();
        return uname.includes(lower.replace(/^@/, ''));
      });

      setSearchResults({
        users: matchedUsers,
        posts: matchedPosts,
        reels: matchedReels.map(normalizeReelData),
      });

      // Non-blocking remote search merge
      fetch(`${API_URL}/api/search?q=${encodeURIComponent(tagSlug && trimmed.startsWith('#') ? tagSlug : trimmed)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!data?.success || !data?.data) return;
          setSearchResults((prev) => {
            const mergeUnique = (a = [], b = []) => {
              const seen = new Set(a.map((x) => String(x?.id || x?._id || '')));
              return [...a, ...b.filter((x) => { const k = String(x?.id || x?._id || ''); return k && !seen.has(k); })];
            };
            return {
              users: mergeUnique(prev.users, data.data.users || []),
              posts: mergeUnique(prev.posts, data.data.posts || []),
              reels: mergeUnique(prev.reels, (data.data.reels || []).map(normalizeReelData)),
            };
          });
        })
        .catch(() => {});
    } catch (err) {
      console.error('Search failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    await runHybridSearch(searchQuery);
  };

  const handleHashtagClick = async (rawTag) => {
    const slug = normalizeHashtag(rawTag);
    if (!slug) return;
    recordTagClick(slug, adminId);
    recordHashtagClick(slug).catch(() => {});
    setFeed((prev) => rankFeed(prev || [], adminId));
    setActiveThreadPost(null);
    const formatted = `#${slug}`;
    setSearchQuery(formatted);
    setActiveTab('search');
    await runHybridSearch(formatted);
  };

  const handleMentionClick = async (rawHandle) => {
    const cleanHandle = String(rawHandle || '').replace(/^@/, '').trim().toLowerCase();
    if (!cleanHandle) return;
    setActiveThreadPost(null);
    const localUser = (allUsers || []).find(
      (u) => String(u.username || u.handle || '').toLowerCase() === cleanHandle
    );
    if (localUser?.id || localUser?._id) {
      setSelectedProfileId(localUser.id || localUser._id);
      setActiveTab('profile');
      return;
    }
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .ilike('username', cleanHandle)
        .limit(1)
        .maybeSingle();
      if (data?.id) {
        setSelectedProfileId(data.id);
        setActiveTab('profile');
        return;
      }
    } catch (_) {}
    setSearchQuery(`@${cleanHandle}`);
    setActiveTab('search');
    await runHybridSearch(cleanHandle);
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Are you sure you want to permanently delete this post and its media from database & storage?")) return;
    try {
      const targetPost = (feed || []).find(p => String(p.id || p._id || p.$id) === String(postId)) || null;
      await permanentlyDeleteMediaItem({
        id: postId,
        type: 'news',
        item: targetPost,
        token,
        adminId,
        adminData,
      });
      setFeed(prev => prev.filter(p => String(p.id || p._id || p.$id) !== String(postId)));
      alert("Post & media permanently deleted from database and storage.");
    } catch (err) {
      console.error('Post delete error:', err);
      alert("Failed to delete post: " + (err?.message || 'Permission or network error.'));
    }
  };

  const handleDeleteReel = async (reelId) => {
    if (!window.confirm("Are you sure you want to permanently delete this clip and its video from database & storage?")) return;
    try {
      const targetReel =
        (allReelsFull || []).find(r => String(r.id || r._id || r.$id) === String(reelId)) ||
        (reelsFeed || []).find(r => String(r.id || r._id || r.$id) === String(reelId)) ||
        (statuses || []).find(s => String(s.id || s._id || s.$id) === String(reelId)) ||
        null;
      await permanentlyDeleteMediaItem({
        id: reelId,
        type: 'reels',
        item: targetReel,
        token,
        adminId,
        adminData,
      });
      setStatuses(prev => prev.filter(s => String(s.id || s._id || s.$id) !== String(reelId)));
      setReelsFeed(prev => prev.filter(r => String(r.id || r._id || r.$id) !== String(reelId)));
      setAllReelsFull(prev => prev.filter(r => String(r.id || r._id || r.$id) !== String(reelId)));
      alert("Clip & video permanently deleted from database and storage.");
      setActiveTab('home');
    } catch (err) {
      console.error('Clip delete error:', err);
      alert("Failed to delete clip: " + (err?.message || 'Permission or network error.'));
    }
  };

  const handleUploadPanelComplete = (savedData, destination = 'auto') => {
    if (!savedData) return;
    const mediaObj = savedData.data || savedData;
    const isClip = destination === 'reels' || (destination !== 'feed' && (mediaObj.video_url || mediaObj.media_type === 'video' || mediaObj.aspect_ratio === '9:16'));

    if (isClip) {
      const norm = normalizeReelData({ ...mediaObj, _collection: 'reels' });
      const rk = String(norm?.id || norm?._id || '').trim();
      if (rk) {
        knownReelIdsRef.current.add(rk);
        sbAuthoritativeReelsRef.current?.add(rk);
        activeClipIdRef.current = rk;
      }
      setRequestedClipId('');
      setReelsFeed(prev => {
        const next = [norm, ...(prev || []).filter(r => (r.id || r._id) !== (norm.id || norm._id))];
        try { localStorage.setItem('SEENLY_CACHE_REELS', JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setAllReelsFull(prev => {
        const next = [norm, ...(prev || []).filter(r => (r.id || r._id) !== (norm.id || norm._id))];
        try { localStorage.setItem('SEENLY_CACHE_ALL_REELS', JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setStatuses(prev => {
        const limit = Number(localStorage.getItem('TRENDING_REELS_LIMIT')) || 12;
        const next = [norm, ...(prev || []).filter(r => (r.id || r._id) !== (norm.id || norm._id))].slice(0, limit);
        try { localStorage.setItem('SEENLY_CACHE_STATUSES', JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setViewingMedia('all');
      setActiveStoryIndex(0);
      setActiveTab('clips');
      realtimeSyncService.broadcastMirror('reel_created', { reel: norm });
      console.log('🎬 [Seenly Routing]: Redirected to newly uploaded Clip on Clips feed at index 0');
    } else {
      const normPost = { ...mediaObj, _collection: 'news', _localPending: true, _localPendingAt: Date.now() };
      setFeed(prev => {
        const next = sanitizeFeedPosts([normPost, ...(prev || [])], knownReelIdsRef.current);
        try { localStorage.setItem('SEENLY_CACHE_FEED', JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setActiveTab('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      console.log('📸 [Seenly Routing]: Redirected to newly uploaded Post on Main Feed');
    }
  };

  // --- Dynamic Per-Route SEO & Rich Schema.org Metadata ---
  const [musicEverOpened, setMusicEverOpened] = useState(false);
  const openGlobalMusic = () => {
    setMusicEverOpened(true);
    setShowGlobalMusicModal(true);
  };

  const [seoConfig, setSeoConfig] = useState({
    title: 'Seenly — Privacy-First Social Platform, Clips & DU PYQ PARKING',
    description: 'Seenly combines short-form Clips, 24h Trending discovery, E2EE encrypted chat, Creator Profiles, and PYQ PARKING for Delhi University (DU) Question Papers.',
    keywords: 'Seenly, Seenly Social, PYQ PARKING, Delhi University PYQ, DU previous year question papers, short clips, encrypted messaging',
    image: 'https://www.seenly.social/seenly-logo-hd.png',
    url: 'https://www.seenly.social/',
    type: 'website'
  });
  useSEO(seoConfig);

  useEffect(() => {
    const SITE = 'https://www.seenly.social';
    let newSeo = {
      title: 'Seenly — Privacy-First Social Platform, Clips & DU PYQ PARKING',
      description: 'Seenly combines short-form Clips, 24h Trending discovery, E2EE encrypted chat, Creator Profiles, and PYQ PARKING for Delhi University (DU) Question Papers.',
      keywords: 'Seenly, Seenly Social, PYQ PARKING, Delhi University PYQ, DU question paper PDF, short clips, E2EE chat',
      image: `${SITE}/seenly-logo-hd.png`,
      url: `${SITE}/`,
      type: 'website',
      jsonLd: null
    };

    if (activeTab === 'pyq') {
      const params = new URLSearchParams(window.location.search);
      const pid = params.get('paperId') || params.get('pyqId');
      newSeo.title = 'PYQ PARKING — Delhi University (DU) Question Papers PDF | Seenly';
      newSeo.description = 'Search, view online & download Delhi University (DU) Previous Year Question Papers by Subject, UPC Code, Year & Semester on Seenly PYQ PARKING.';
      newSeo.keywords = 'PYQ PARKING, Delhi University PYQ, DU previous year question paper PDF, DU UPC code paper, DU AEC SOL PYQ, Seenly PYQ';
      newSeo.url = pid ? `${SITE}/pyq?paperId=${encodeURIComponent(pid)}` : `${SITE}/pyq`;
      newSeo.type = 'website';
      newSeo.jsonLd = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "PYQ PARKING — Delhi University Question Papers",
        "url": newSeo.url,
        "description": newSeo.description,
        "provider": {
          "@type": "Organization",
          "name": "Seenly Social",
          "url": SITE
        }
      };
    } else if (activeTab === 'search' || activeTab === 'explore' || activeTab === 'discover') {
      newSeo.title = 'Discover Trending Clips, Creators & Tags | Seenly Social';
      newSeo.description = 'Explore trending creators, popular hashtags, and viral short videos across Seenly Social.';
      newSeo.url = `${SITE}/discover`;
    } else if (activeTab === 'threads') {
      newSeo.title = 'Community Threads & Discussions | Seenly Social';
      newSeo.description = 'Join student discussions, viral threads, and community posts on Seenly Social.';
      newSeo.url = `${SITE}/threads`;
    } else if (activeTab === 'profile') {
      const profileUser = (selectedProfileId && selectedProfileId !== adminId) 
          ? allUsers.find(u => String(u._id || u.id) === String(selectedProfileId)) || { username: selectedProfileId }
          : adminData;
      
      if (profileUser && (profileUser.username || profileUser.name)) {
        const username = profileUser.username || 'user';
        const name = profileUser.name || username;
        newSeo.title = `${name} (@${username}) — Seenly Social`;
        newSeo.description = profileUser.bio || `Watch clips and follow @${username} on Seenly Social.`;
        newSeo.url = `${SITE}/@${encodeURIComponent(username)}`;
        if (profileUser.avatar_url) newSeo.image = profileUser.avatar_url;
        newSeo.type = 'profile';
        newSeo.jsonLd = {
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          "mainEntity": {
            "@type": "Person",
            "name": name,
            "alternateName": username,
            "description": profileUser.bio || "",
            "image": profileUser.avatar_url || "",
            "url": `${SITE}/@${encodeURIComponent(username)}`
          }
        };
      }
    } else if (activeTab === 'clips' || activeTab === 'stories') {
      const allReels = allReelsFull && allReelsFull.length > 0 ? allReelsFull : reelsFeed;
      const clip = allReels[activeStoryIndex];
      newSeo.title = clip?.caption ? `${clip.caption.substring(0, 55)} | Clips | Seenly` : 'Trending Short Clips & Videos | Seenly Social';
      newSeo.description = clip?.caption || 'Watch trending short-form videos and creator clips on Seenly Social.';
      newSeo.url = clip ? `${SITE}/clips/${encodeURIComponent(clip.id || clip._id || '')}` : `${SITE}/clips`;
      newSeo.type = 'video.other';
      if (clip) {
        newSeo.jsonLd = {
          "@context": "https://schema.org",
          "@type": "VideoObject",
          "name": clip.caption || "Seenly Clip",
          "description": clip.caption || "Watch this short video on Seenly.",
          "uploadDate": clip.created_at || new Date().toISOString(),
          "contentUrl": clip.video_url,
          "thumbnailUrl": clip.cover_image_url || clip.thumbnail_url || `${SITE}/seenly-logo-hd.png`
        };
      }
    } else if (['messages', 'settings', 'chat', 'chats', 'developer'].includes(activeTab)) {
      newSeo.type = '404';
      newSeo.title = 'Seenly — Private Area';
    }
    
    setSeoConfig(newSeo);
  }, [activeTab, selectedProfileId, activeStoryIndex, allUsers, reelsFeed, allReelsFull, adminData, adminId]);

  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-[#FAF7EE] flex items-center justify-center text-xs font-bold text-[#2B2315]/70">Loading Seenly...</div>}>
    <>
      <GlobalLoaderOverlay isVisible={isGlobalLoading} />
      <NetworkStatusBanner />
      {(isLoading || isFadingOutSplash) && (
        <SplashScreen 
          progress={loadingProgress} 
          status={loadingStatus} 
          isFadingOut={isFadingOutSplash} 
        />
      )}

      {adminData?.requires_setup && (
        <OnboardingSetupModal 
          adminData={adminData} 
          token={token} 
          onComplete={() => {
            setAdminData(prev => ({ ...prev, requires_setup: false }));
          }} 
        />
      )}
      
      {(!isLoading || isFadingOutSplash) && (
        <div className={`relative w-full mx-auto h-[100dvh] flex ${viewMode === 'desktop' ? 'flex-row w-[100dvw] bg-[#FAF7EE]' : 'flex-col w-full min-[501px]:max-w-[460px] bg-[#FAF7EE] min-[501px]:shadow-2xl min-[501px]:border-x min-[501px]:border-[#2B2315]/10'} overflow-hidden font-sans overscroll-none overscroll-y-none transition-opacity duration-500 ease-out ${isLoading ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
          
          {/* DESKTOP SIDEBAR - AUTHENTIC SEENLY DESIGN */}
          {viewMode === 'desktop' && activeTab !== 'clips' && activeTab !== 'stories' && activeTab !== 'messages' && (
            <aside 
              className="clip-desktop-sidebar w-[280px] border-r border-white/40 flex flex-col shrink-0 h-[100dvh] overflow-y-auto pb-[env(safe-area-inset-bottom)] z-50 shadow-[4px_0_24px_rgba(0,10,30,0.03)]"
              style={{
                background: 'linear-gradient(140deg, rgba(224,242,254,0.85) 0%, rgba(255,255,255,0.95) 25%, rgba(252,231,243,0.85) 50%, rgba(219,234,254,0.85) 75%, rgba(15,23,42,0.08) 100%)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)'
              }}
            >
              <div className="pl-8 pt-8 pb-6 cursor-pointer" onClick={() => setActiveTab('home')}>
                <img src={seenlyLogo} alt="Seen.Ly Logo" className="h-[36px] object-contain mix-blend-multiply" draggable="false" />
              </div>
              
              <nav className="clip-sidebar-nav flex flex-col gap-1 px-4 flex-1 mt-2">
                <button onClick={() => { setSelectedProfileId(null); setActiveTab('home'); }} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-all ${activeTab === 'home' ? 'bg-gradient-to-br from-white/80 to-white/40 border border-white/70 shadow-[0_4px_20px_rgba(30,10,60,0.05),_inset_0_2px_5px_rgba(255,255,255,0.9)] text-[#15052A] font-extrabold tracking-wide transform scale-[1.02] rounded-2xl' : 'font-semibold text-[#15052A]/60 tracking-wide hover:bg-white/40 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A]/90 hover:scale-[1.01] rounded-2xl transition-all duration-300'}`}>
                  <Home size={24} strokeWidth={activeTab === 'home' ? 3 : 2.2} /> <span className="text-[17px] ml-1">Home</span>
                </button>
                <button onClick={() => { activeClipIdRef.current = ''; setRequestedClipId(''); setViewingMedia('reel'); setActiveStoryIndex(0); setActiveTab('clips'); }} className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl transition-all duration-300 ${(activeTab === 'clips' || activeTab === 'stories') ? 'bg-gradient-to-br from-white/90 to-white/60 border border-white shadow-[0_4px_20px_rgba(30,10,60,0.08),_inset_0_2px_5px_rgba(255,255,255,0.9)] text-[#15052A] font-extrabold tracking-wide transform scale-[1.02]' : 'font-semibold text-[#15052A]/70 tracking-wide hover:bg-white/50 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A] hover:scale-[1.01]'}`}>
                  <div className={`shrink-0 w-8 h-8 rounded-xl bg-white border border-[#15052A]/10 p-1 flex items-center justify-center transition-all shadow-sm ${(activeTab === 'clips' || activeTab === 'stories') ? 'scale-105 border-purple-400' : ''}`}>
                    <img 
                      src={CLIPS_ICON_DARK} 
                      alt="Clips" 
                      className="w-full h-full object-contain" 
                      loading="eager"
                      fetchpriority="high"
                      decoding="sync"
                      draggable={false}
                    />
                  </div>
                  <span className="text-[17px] font-extrabold text-[#15052A] tracking-tight">Clips</span>
                </button>
                <button onClick={() => setActiveTab('pyq')} className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl transition-all duration-300 ${activeTab === 'pyq' ? 'bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 shadow-[0_4px_20px_rgba(16,185,129,0.12)] text-emerald-900 font-extrabold' : 'font-semibold text-[#15052A]/70 hover:bg-white/50 hover:text-[#15052A]'}`}>
                  <div className="shrink-0 w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 text-sm">🎓</div>
                  <span className="text-[17px] font-extrabold tracking-tight">PYQ</span>
                </button>
                <button onClick={() => requireValidProfile(() => setActiveTab('add'))} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-all ${activeTab === 'add' ? 'bg-gradient-to-br from-white/80 to-white/40 border border-white/70 shadow-[0_4px_20px_rgba(30,10,60,0.05),_inset_0_2px_5px_rgba(255,255,255,0.9)] text-[#15052A] font-extrabold tracking-wide transform scale-[1.02] rounded-2xl' : 'font-semibold text-[#15052A]/60 tracking-wide hover:bg-white/40 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A]/90 hover:scale-[1.01] rounded-2xl transition-all duration-300'}`}>
                  <PlusSquare size={24} strokeWidth={activeTab === 'add' ? 3 : 2.2} /> <span className="text-[17px] ml-1">Create</span>
                </button>
                <button onClick={() => requireValidProfile(() => setIsEditorOpen(true))} className={`group flex items-center gap-3.5 px-4 py-3 rounded-2xl transition-all duration-300 ${isEditorOpen ? 'bg-gradient-to-r from-purple-600/25 via-pink-500/25 to-cyan-500/20 border border-purple-500/40 shadow-[0_4px_20px_rgba(147,51,234,0.22)] scale-[1.02]' : 'bg-gradient-to-r from-purple-500/8 to-pink-500/8 border border-purple-400/20 hover:from-purple-500/15 hover:to-pink-500/15 hover:border-purple-400/40 hover:shadow-[0_4px_16px_rgba(147,51,234,0.12)] hover:scale-[1.01]'}`}>
                  <div className="relative shrink-0 w-8 h-8 rounded-xl bg-gradient-to-tr from-[#7928CA] via-[#FF0080] to-[#00DFD8] p-[1.5px] shadow-[0_2px_8px_rgba(255,0,128,0.3)] group-hover:shadow-[0_4px_14px_rgba(0,223,216,0.45)] transition-all">
                    <div className="w-full h-full bg-[#15052A] rounded-[9.5px] flex items-center justify-center">
                      <Clapperboard size={17} className="text-white group-hover:scale-110 transition-transform duration-200" strokeWidth={2.4} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[17px] font-extrabold text-[#15052A] tracking-tight whitespace-nowrap">
                      Seenly Editor
                    </span>
                    <span className="shrink-0 text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-gradient-to-r from-purple-600 to-pink-500 text-white tracking-wider shadow-sm border border-purple-400/30">
                      PRO
                    </span>
                  </div>
                </button>
                
                {/* Global Music Player Button */}
                <button onClick={openGlobalMusic} className="group flex items-center gap-4 px-4 py-3 rounded-full transition-all font-semibold text-[#15052A]/60 tracking-wide hover:bg-white/40 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A]/90 hover:scale-[1.01] rounded-2xl transition-all duration-300">
                  <div className="relative shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-md" style={{ background: 'linear-gradient(to top right, #ec4899, #9333ea)' }}>
                    <Music size={16} className="text-white group-hover:animate-[spin_3s_linear_infinite]" />
                  </div>
                  <span className="text-[17px] ml-1">Music Player</span>
                </button>

                <button onClick={() => setActiveTab('search')} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-all ${activeTab === 'search' ? 'bg-gradient-to-br from-white/80 to-white/40 border border-white/70 shadow-[0_4px_20px_rgba(30,10,60,0.05),_inset_0_2px_5px_rgba(255,255,255,0.9)] text-[#15052A] font-extrabold tracking-wide transform scale-[1.02] rounded-2xl' : 'font-semibold text-[#15052A]/60 tracking-wide hover:bg-white/40 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A]/90 hover:scale-[1.01] rounded-2xl transition-all duration-300'}`}>
                  <Compass size={24} strokeWidth={activeTab === 'search' ? 2.5 : 2.2} fill={activeTab === 'search' ? 'currentColor' : 'none'} /> <span className="text-[17px] ml-1">Discover</span>
                </button>
                <button onClick={() => { setSelectedProfileId(null); setActiveTab('profile'); }} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-all ${activeTab === 'profile' ? 'bg-gradient-to-br from-white/80 to-white/40 border border-white/70 shadow-[0_4px_20px_rgba(30,10,60,0.05),_inset_0_2px_5px_rgba(255,255,255,0.9)] text-[#15052A] font-extrabold tracking-wide transform scale-[1.02] rounded-2xl' : 'font-semibold text-[#15052A]/60 tracking-wide hover:bg-white/40 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A]/90 hover:scale-[1.01] rounded-2xl transition-all duration-300'}`}>
                  <User size={24} strokeWidth={activeTab === 'profile' ? 2.5 : 2.2} fill={activeTab === 'profile' ? 'currentColor' : 'none'} /> <span className="text-[17px] ml-1">Profile</span>
                </button>
                
                <button onClick={() => requireValidProfile(() => setActiveTab('messages'))} className={`flex items-center gap-4 px-4 py-3 rounded-full transition-all ${activeTab === 'messages' ? 'bg-gradient-to-br from-white/80 to-white/40 border border-white/70 shadow-[0_4px_20px_rgba(30,10,60,0.05),_inset_0_2px_5px_rgba(255,255,255,0.9)] text-[#15052A] font-extrabold tracking-wide transform scale-[1.02] rounded-2xl' : 'font-semibold text-[#15052A]/60 tracking-wide hover:bg-white/40 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A]/90 hover:scale-[1.01] rounded-2xl transition-all duration-300'}`}>
                  <div className="relative">
                    <MessageCircle size={24} strokeWidth={activeTab === 'messages' ? 2.5 : 2.2} fill={activeTab === 'messages' ? 'currentColor' : 'none'} />
                    <span className="absolute -top-1 -right-1.5 bg-[#FFD700] text-[#3A125E] text-[10px] font-extrabold w-4.5 h-4.5 rounded-full flex items-center justify-center border border-[#FAF7EE]">1</span>
                  </div>
                  <span className="text-[17px] ml-1">Messages</span>
                </button>

                {/* Documentation, Privacy & Legal Portal Link */}
                <button 
                  onClick={() => setDocsModalTab('privacy')} 
                  className={`flex items-center gap-4 px-4 py-3 rounded-full transition-all ${docsModalTab ? 'bg-gradient-to-br from-white/80 to-white/40 border border-white/70 shadow-[0_4px_20px_rgba(30,10,60,0.05),_inset_0_2px_5px_rgba(255,255,255,0.9)] text-[#15052A] font-extrabold tracking-wide transform scale-[1.02] rounded-2xl' : 'font-semibold text-[#15052A]/60 tracking-wide hover:bg-white/40 hover:shadow-[0_4px_12px_rgba(30,10,60,0.03)] hover:text-[#15052A]/90 hover:scale-[1.01] rounded-2xl transition-all duration-300'}`}
                >
                  <Shield size={24} strokeWidth={docsModalTab ? 2.5 : 2.2} className="text-[#3A125E]" />
                  <span className="text-[17px] ml-1">Docs & Privacy</span>
                </button>
              </nav>
              
              {setViewMode && (
                <div className="p-6">
                  <button onClick={() => setViewMode('phone')} className="w-full py-3.5 rounded-2xl bg-white/50 border border-white/50 shadow-[0_2px_8px_rgba(58,18,94,0.04)] text-[#3A125E] font-bold flex items-center justify-center gap-2 hover:bg-white/80 hover:shadow-[2px_4px_12px_rgba(58,18,94,0.08)] hover:scale-[1.02] transition-all text-[15px]">
                    📱 Switch to Mobile View
                  </button>
                </div>
              )}
            </aside>
          )}

          <div className={`flex-1 flex flex-col relative h-[100dvh] ${viewMode === 'desktop' ? 'bg-[#FAF7EE] overflow-y-auto overflow-x-hidden glassy-scrollbar' : 'bg-[#FAF7EE] overflow-hidden'}`}>
            <div className={`w-full mx-auto flex flex-col min-h-full relative ${viewMode === 'desktop' ? 'px-1 lg:px-2 pb-8 pt-2' : ''}`}>

      {/* 1. Global Header */}
      {viewMode !== 'desktop' && activeTab !== 'clips' && activeTab !== 'stories' && activeTab !== 'add' && activeTab !== 'messages' && (
        <header 
          className="sticky top-0 z-50 bg-white border-b border-gray-200 pr-3 pl-2 flex justify-between items-center shrink-0 min-h-[44px]"
        >
          <div className={`flex items-center cursor-pointer select-none ${viewMode === 'desktop' ? 'md:hidden' : ''}`} onClick={() => setActiveTab('home')}>
              <img src={seenlyLogo} alt="Seen.Ly Logo" draggable="false" onContextMenu={(e) => e.preventDefault()} className="h-[28px] object-contain mix-blend-multiply pointer-events-none" style={{ WebkitFontSmoothing: 'antialiased', WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }} />
            </div>

          <div className="flex items-center gap-[8px]">
            {/* Messages Button */}
            <div className="relative cursor-pointer w-7 h-7 rounded-full bg-[#FAF7EE] flex items-center justify-center border border-[#2B2315]/30 hover:bg-black/5 transition-colors shrink-0" onClick={() => requireValidProfile(() => setActiveTab('messages'))}>
              <MessageSquare size={14} className="text-[#2B2315]" />
              {unreadMessagesCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFD700] text-[#3A125E] text-[8px] font-extrabold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center border border-[#FAF7EE]">
                  {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                </span>
              )}
            </div>

            {/* PYQ Header Button directly next to Message Button (matching exact size w-7 h-7 & Seenly style) */}
            {showPyqBubble && (
              <button 
                onClick={() => setActiveTab('pyq')}
                title="Special DU PYQ Archive"
                className="relative cursor-pointer w-7 h-7 rounded-full bg-[#FAF7EE] flex items-center justify-center border border-[#2B2315]/30 hover:bg-[#3A125E]/5 transition-all shrink-0 shadow-sm active:scale-95 group select-none"
              >
                <span className="text-[#3A125E] font-serif font-black italic text-[9.5px] tracking-tight group-hover:scale-105 transition-transform">
                  PYQ
                </span>
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#d4af37] border border-[#FAF7EE] animate-pulse"></span>
              </button>
            )}
            
            {/* Global Music Player / Discover Hub Button */}
            <div 
              className="relative cursor-pointer w-7 h-7 rounded-full flex items-center justify-center shadow-[0_2px_10px_rgba(236,72,153,0.5)] hover:opacity-90 transition-opacity shrink-0 group"
              style={{ background: 'linear-gradient(to top right, #ec4899, #9333ea)' }}
              onClick={openGlobalMusic}
            >
              <Music size={14} className="text-white group-hover:animate-[spin_3s_linear_infinite]" />
            </div>

            {/* Notifications Bell */}
            <button
              type="button"
              onClick={() => setShowNotificationsModal(true)}
              aria-label="Open Notifications"
              className="relative cursor-pointer w-7 h-7 rounded-full bg-[#FAF7EE] flex items-center justify-center border border-[#2B2315]/30 hover:bg-black/5 transition-colors shrink-0"
            >
              <Bell size={14} className="text-[#2B2315]" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFD700] text-[#3A125E] text-[8px] font-extrabold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center border border-[#FAF7EE]">
                  {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
                </span>
              )}
            </button>
          </div>
        </header>
      )}

      {/* 2. Main Content Area */}
      <main className="flex-1 overflow-y-auto hide-scrollbar relative overscroll-y-none">
        {activeTab === 'home' && (
          <div className="pb-24 pt-2 px-1 flex flex-col gap-5">
            {/* Global Trending Status Horizontal Scroll */}
            <div className="flex flex-col py-1">
              <style>{`
                @keyframes circleGlowPulse {
                  0%, 100% {
                    box-shadow: 0 0 10px rgba(255, 255, 255, 0.8), 0 2px 6px rgba(0, 0, 0, 0.15);
                  }
                  50% {
                    box-shadow: 0 0 18px rgba(255, 255, 255, 1), 0 0 10px rgba(155, 81, 224, 0.5);
                  }
                }
                .circular-glow-pulse {
                  animation: circleGlowPulse 2.5s infinite ease-in-out;
                }
                @keyframes smokeAmbient {
                  0% { transform: scale(1) translate(0, 0) rotate(0deg); opacity: 0.3; filter: hue-rotate(0deg); }
                  50% { transform: scale(1.5) translate(-10%, -10%) rotate(180deg); opacity: 0.6; filter: hue-rotate(180deg); }
                  100% { transform: scale(1) translate(0, 0) rotate(360deg); opacity: 0.3; filter: hue-rotate(360deg); }
                }
                .smoke-layer {
                  position: absolute;
                  inset: -50%;
                  animation: smokeAmbient 10s infinite linear alternate;
                  pointer-events: none;
                  z-index: 0;
                  mix-blend-mode: normal;
                  filter: blur(12px);
                }
              `}</style>
              <div className="mx-2.5 mb-1.5 px-2.5 py-[3.5px] rounded-md border border-[#2B2315]/20 bg-[#2B2315]/[0.04] inline-flex items-center self-start">
                <h2 className="text-[#1E180E] font-sans font-black text-[11.5px] tracking-[0.11em] uppercase flex items-center gap-1.5 leading-none m-0" style={{ fontWeight: 900 }}>
                  <Sparkles size={11} strokeWidth={2.7} className="text-[#3A125E] shrink-0" />
                  <span style={{ fontWeight: 900 }}>Aura Status</span>
                </h2>
              </div>

              <div 
                className="flex overflow-x-auto gap-3.5 py-2 px-2 glassy-scrollbar overscroll-x-contain pb-4" 
                style={{ WebkitOverflowScrolling: 'touch' }}
              >

                {/* Status / Trending Clips List */}
                {statuses.length > 0 ? (
                  statuses.map((story, i) => {
                    const creatorProfile = getUserProfile(story.creator_id || story.author_id, {
                      name: story.creator_name || story.creator_handle || 'Creator',
                      username: story.creator_handle || story.author_handle,
                      avatar: story.creator_avatar || story.user_avatar || story.author_avatar || story.avatar_url
                    });
                    const creatorName = creatorProfile.name;
                    const avatarSrc = creatorProfile.avatar;
                    const centerMediaSrc = story.cover_image_url ? resolveMediaUrl(story.cover_image_url) : avatarSrc;

                    return (
                      <div 
                        key={story.id || story._id || i}
                        onClick={() => {
                          activeClipIdRef.current = String(story.id || story._id || '');
                          setRequestedClipId('');
                          setViewingMedia('status');
                          setActiveStoryIndex(i);
                          setActiveTab('clips');
                        }}
                        className="flex flex-col items-center shrink-0 cursor-pointer select-none group ultra-clip-glow rounded-[24px]"
                      >
                        <div className="w-[114px] h-[182px] p-[2px] rounded-[24px] bg-[#D4D4D4] shadow-sm border border-[#E8E8E8]">
                          <div className="bg-white p-[3.5px] h-full relative rounded-[22px]">
                            <div className="border border-[#EDEDED] rounded-[18.5px] h-full w-full relative overflow-hidden flex flex-col items-center justify-start bg-[#F8F8F8]">
                              {enableSmokeTheme && (
                                <div 
                                  className="smoke-layer" 
                                  style={{ background: getSmokeGradient(story, i) }}
                                ></div>
                              )}
                              
                              {/* Mini creator avatar badge (top-left) */}
                              <div className="absolute top-2 left-2 w-7 h-7 rounded-full p-0.5 bg-[#D4D4D4] shadow-xs flex items-center justify-center z-20 aspect-square shrink-0">
                                <div className="w-full h-full rounded-full border border-white overflow-hidden bg-white aspect-square">
                                  <img 
                                    src={avatarSrc} 
                                    alt="Creator"
                                    className="w-full h-full object-cover rounded-full aspect-square"
                                    onError={(e) => {
                                      e.target.onerror = null;
                                      e.target.src = generateOfflineAvatar(creatorName);
                                    }}
                                  />
                                </div>
                              </div>

                              {/* Center circular avatar (74px) with crisp Seenly Signature Theme Ring */}
                              <div 
                                className="w-[74px] h-[74px] rounded-full p-[2.5px] relative mt-5 shrink-0 aspect-square group-hover:scale-105 transition-transform duration-300 ease-out z-10 flex items-center justify-center cursor-pointer"
                                style={{
                                  background: 'linear-gradient(135deg, #3A125E 0%, #FFD700 50%, #3A125E 100%)',
                                  boxShadow: '0 4px 10px rgba(58, 18, 94, 0.25)'
                                }}
                              >
                                <div 
                                  className="w-full h-full rounded-full overflow-hidden bg-white p-[1.5px] flex items-center justify-center select-none"
                                >
                                  <SmartMediaThumbnail
                                    src={resolveMediaUrl(story.cover_image_url || story.thumbnail)}
                                    videoUrl={resolveMediaUrl(story.video_url || story.media_url)}
                                    alt={story.title || 'Clip'}
                                    className="w-full h-full object-cover rounded-full"
                                    fallbackAvatar={avatarSrc}
                                    title={story.title}
                                    creatorName={creatorName}
                                    shape="circle"
                                  />
                                </div>
                              </div>

                              {/* Center Play Button (glassmorphism) */}
                              <div className="mt-2 z-10 flex items-center justify-center">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center shadow-xs hover:scale-110 transition-transform bg-white/85 border border-gray-200 text-gray-700 shadow-xs">
                                  <Play size={10} fill="currentColor" stroke="currentColor" strokeWidth={2} className="ml-0.5" />
                                </div>
                              </div>

                              {/* Handle label (pinned to bottom) */}
                              <div className="absolute bottom-2 left-1 right-1 flex flex-col items-center justify-center leading-[1.1] text-center z-10">
                                <span className="text-[9px] font-extrabold text-gray-800 tracking-wide text-center lowercase break-words max-w-full px-0.5 line-clamp-1">
                                  @{creatorProfile.username || story.creator_handle || 'user'}
                                </span>
                              </div>

                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  Array(3).fill(0).map((_, idx) => (
                    <div key={idx} className="flex flex-col items-center shrink-0 animate-pulse">
                      <div className="w-[114px] h-[182px] rounded-[24px] bg-black/5"></div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* News Feed Post Cards */}
            <div className={`grid gap-6 ${viewMode === 'desktop' ? 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 items-start' : 'grid-cols-1'}`}>
              {feed.length > 0 ? (
                feed.map((post, i) => {
                  const normAuthor = normalizeRenderAuthor(post);
                  const authorId = normAuthor.authorId;
                  const profile = getUserProfile(authorId, {
                    name: normAuthor.name,
                    username: normAuthor.username,
                    avatar: post.author_avatar || post.avatar_url || '',
                    badge: post.badge_type || null
                  });

                  return (
                    <div 
                      key={post.id || post._id || i}
                      className="bg-white rounded-[24px] p-5 ultra-glow-ambient border border-gray-100/90 flex flex-col relative overflow-hidden group transition-all duration-300 hover:border-purple-200/60"
                    >
                      {/* Dancing silhouettes background pattern watermark at the bottom */}
                      <div 
                        className="absolute bottom-0 left-0 right-0 h-[80px] opacity-[0.03] pointer-events-none z-0"
                        style={{
                          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' width='100' height='100'%3E%3Cpath d='M50 20c2 0 4 2 4 4s-2 4-4 4-4-2-4-4 2-4 4-4zm-5 12h10v20H45V32zm-6 24h6v20h-6V56zm16 0h6v20h-6V56z' fill='%233A125E'/%3E%3C/svg%3E")`,
                          backgroundRepeat: 'repeat-x',
                          backgroundPosition: 'bottom'
                        }}
                      ></div>

                      {/* Header row */}
                      {/* Header row */}
                      <div className="flex justify-between items-center z-10">
                        <div className="flex items-center gap-3.5">
                          {/* Refined Post Avatar (No gradient ring) */}
                          <div 
                            className="w-[46px] h-[46px] rounded-full p-[1.5px] bg-[#2B2315]/10 cursor-pointer shrink-0 flex items-center justify-center"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProfileId(authorId);
                              setActiveTab('profile');
                            }}
                          >
                            <div className="w-full h-full rounded-full border border-gray-200 overflow-hidden bg-white">
                              <img 
                                src={profile.avatar} 
                                alt="Avatar"
                                className="w-full h-full object-cover"
                                onError={(e) => { 
                                  e.target.onerror = null; 
                                  e.target.src = getRefinedAvatar(profile.name || 'User'); 
                                }}
                              />
                            </div>
                          </div>
                          <div className="flex flex-col">
                            <h3 
                              className="font-bold text-[15px] text-[#111] leading-tight flex items-center gap-1.5 cursor-pointer hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProfileId(authorId);
                                setActiveTab('profile');
                              }}
                            >
                              {profile.name}
                              {profile.badge && (
                                <VerifiedBadge 
                                  className="ml-1 shrink-0 mt-0.5 shadow-sm rounded-full" 
                                  type={profile.badge} 
                                  size={15} 
                                />
                              )}
                            </h3>
                            <span className="text-gray-500 font-medium text-[13px] mt-0.5">
                              @{profile.username} • {new Date(post.published_at || post.created_at || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric'})}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Post Caption (Now rendered above media) */}
                      <div className="mt-2 px-1 relative z-10">
                        <PostCaption
                          content={post.content || post.excerpt}
                          onHashtagClick={handleHashtagClick}
                          onMentionClick={handleMentionClick}
                        />
                        
                        {/* Tags */}
                        {post.tags && post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-1 mb-2">
                            {post.tags.map((tag) => {
                              const clean = String(tag).replace(/^#+/, '').toLowerCase();
                              if (!clean) return null;
                              return (
                                <button
                                  type="button"
                                  key={clean}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleHashtagClick(clean);
                                  }}
                                  className="text-[#3A125E] hover:text-[#6b21a8] bg-[#3A125E]/[0.06] hover:bg-[#3A125E]/[0.12] px-2 py-0.5 rounded-full font-bold cursor-pointer text-[12px] transition-colors"
                                >
                                  #{clean}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>


                      {/* Post Media Container: Edge-to-edge layout with Auto GIF Jhalak for Videos */}
                      {(post.video_url || post.cover_image_url || post.image_url || post.media_url) && (
                        <div className="-mx-5 mt-3 z-10 relative overflow-hidden flex justify-center items-center bg-black border border-gray-100/50 rounded-xl shadow-sm">
                          {(() => {
                            const videoSrc = [post.video_url, post.media_url, post.cover_image_url, post.image_url]
                              .find(u => isVideoMediaUrl(u)) || '';
                            const imagePosterSrc = [post.cover_image_url, post.image_url, post.media_url]
                              .find(u => u && !isVideoMediaUrl(u)) || '';
                            if (videoSrc) {
                              const feedFit = (post.fit_mode || post.metadata?.fit_mode || post.render_spec?.fit_mode) === 'cover' ? 'cover' : 'contain';
                              const feedOverlays = post.text_overlays || post.metadata?.text_overlays || post.render_spec?.text_overlays || [];
                              return (
                                <div className="relative w-full">
                                  <AdvancedVideoPlayer 
                                    src={resolveMediaUrl(videoSrc)} 
                                    poster={imagePosterSrc ? resolveMediaUrl(imagePosterSrc) : undefined}
                                    className="w-full"
                                    objectFit={feedFit}
                                    autoPlay={false}
                                    gifPreview={false}
                                    loop={false}
                                    muted={true}
                                    filterCss={post.filter_css || post.metadata?.filter_css || 'none'}
                                    musicUrl={post.music_url || post.metadata?.music_url || ''}
                                    musicStartTime={post.music_start_time ?? post.metadata?.music_start_time ?? 0}
                                    musicVolume={post.music_volume ?? post.metadata?.music_volume ?? 0.8}
                                    videoVolume={post.video_volume ?? post.metadata?.video_volume ?? 1}
                                  />
                                  {Array.isArray(feedOverlays) && feedOverlays.length > 0 && (
                                    <div className="absolute inset-0 pointer-events-none z-20">
                                      {feedOverlays.map((ov, oIdx) => (
                                        <div
                                          key={ov.id || oIdx}
                                          style={{
                                            position: 'absolute',
                                            top: `${ov.y ?? 50}%`,
                                            left: `${ov.x ?? 50}%`,
                                            transform: 'translate(-50%, -50%)',
                                            color: ov.color || '#ffffff',
                                            fontFamily: ov.font || 'Arial, sans-serif',
                                            fontSize: `${Math.max(13, Number(ov.size || 60) / 2.8)}px`,
                                            fontWeight: 'bold',
                                            textShadow: '2px 2px 5px rgba(0,0,0,0.85)',
                                            whiteSpace: 'pre-wrap',
                                          }}
                                        >
                                          {ov.text}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            }
                            if (!imagePosterSrc) return null;
                            const photoMusicUrl = post.music_url || post.metadata?.music_url || '';
                            const photoFilterCss = post.filter_css || post.metadata?.filter_css || 'none';
                            return (
                              <div className="relative w-full">
                                <AutoCroppedImage 
                                  src={resolveMediaUrl(imagePosterSrc)} 
                                  alt={post.title || 'Feed Image'} 
                                  style={photoFilterCss && photoFilterCss !== 'none' ? { filter: photoFilterCss } : undefined}
                                  className="w-full h-auto max-h-[65vh] object-contain block"
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                  }}
                                />
                                {photoMusicUrl && (
                                  <FeedPhotoMusicOverlay
                                    postId={post.id || post._id}
                                    musicUrl={photoMusicUrl}
                                    musicTitle={post.music_title || post.metadata?.music_title || ''}
                                    musicArtist={post.music_artist || post.metadata?.music_artist || ''}
                                    musicStartTime={post.music_start_time ?? post.metadata?.music_start_time ?? 0}
                                    musicVolume={post.music_volume ?? post.metadata?.music_volume ?? 0.8}
                                  />
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      )}

                      {/* Unified Post Action Bar (Below image) */}
                      <div className="mt-4 grid grid-cols-3 items-center z-10 px-0.5 w-full">
                        {/* Left Actions */}
                        <div className="flex gap-4 items-center justify-start">
                          {(() => {
                            const postId = post.id || post._id;
                            const postLikeState = postLikes[postId] || { liked: false, count: post.likes || 0 };
                            return (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  requireValidProfile(() => {
                                    handleToggleFeedLike(postId, post.likes || 0);
                                  });
                                }}
                                className={`transition-colors cursor-pointer ${postLikeState.liked ? 'text-red-500' : 'text-gray-500 hover:text-red-500'}`}
                              >
                                <Heart size={21} strokeWidth={2} fill={postLikeState.liked ? "currentColor" : "none"} />
                              </button>
                            );
                          })()}
                          <button onClick={(e) => { e.stopPropagation(); setActiveThreadPost(post); }} className="text-gray-500 hover:text-blue-500 transition-colors cursor-pointer" title="Comments & Replies">
                            <MessageSquare size={21} strokeWidth={2} />
                          </button>
                          <button 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      requireValidProfile(() => {
                        setPostToShare(post);
                        setShowSharePostModal(true);
                      }); 
                    }} 
                    className="text-gray-500 hover:text-[#9B51E0] transition-colors cursor-pointer -rotate-12 mt-[-2px]"
                    title="Share via Seenly Message"
                  >
                            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="22" y1="2" x2="11" y2="13"></line>
                              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                            </svg>
                          </button>
                        </div>
                        
                        {/* CENTER ACTION: PROFESSIONAL INBUILT PILL */}
                        <div className="flex justify-center items-center">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveThreadPost(post);
                            }}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black transition-all group cursor-pointer"
                          >
                            <Atom size={16} strokeWidth={2} className="text-[#3A125E] group-hover:text-black transition-colors" />
                            <span className="text-[12.5px] font-bold tracking-tight">
                              {atomCounts[post.id || post._id] ?? post.threadsCount ?? 0} Atoms
                            </span>
                          </button>
                        </div>
                        
                        {/* Right Actions */}
                        <div className="flex gap-4 items-center justify-end relative z-10">
                          {/* Save Button */}
                          {(() => {
                            const postId = post.id || post._id;
                            const isSaved = !!savedPosts[postId];
                            return (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  requireValidProfile(() => {
                                    setSavedPosts(prev => ({
                                      ...prev,
                                      [postId]: !prev[postId]
                                    }));
                                  });
                                }}
                                className={`transition-colors cursor-pointer ${isSaved ? 'text-yellow-600' : 'text-gray-500 hover:opacity-75'}`}
                              >
                                <svg viewBox="0 0 24 24" width="20" height="20" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                                </svg>
                              </button>
                            );
                          })()}

                          {/* Post Settings Menu */}
                          {canUserDeleteItem(post, adminId, adminData) && (
                            <>
                              <button 
                                className="text-gray-500 hover:text-[#2B2315] p-1 rounded-full hover:bg-gray-50 transition-colors cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuFor(openMenuFor === (post.id || post._id) ? null : (post.id || post._id));
                                }}
                              >
                                <MoreVertical size={18} />
                              </button>

                              {openMenuFor === (post.id || post._id) && (
                                <div className="absolute right-0 bottom-8 bg-white border border-gray-100 rounded-xl p-1.5 shadow-xl z-20 min-w-[130px] animate-in fade-in slide-in-from-bottom-1 duration-150">
                                  <button 
                                    className="w-full text-left px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50 rounded-lg flex items-center gap-1.5 cursor-pointer"
                                    onClick={() => {
                                      setOpenMenuFor(null);
                                      handleDeletePost(post.id || post._id);
                                    }}
                                  >
                                    <Trash2 size={14} /> Delete
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {/* Likes Count (Below Action Bar) */}
                      <div className="mt-3 px-1 z-10 relative">
                        {(() => {
                          const postId = post.id || post._id;
                          const postLikeState = postLikes[postId] || { liked: false, count: post.likes || 0 };
                          return (
                            <div className="text-[13px] font-extrabold text-[#2B2315] mb-1">
                              {postLikeState.count} {postLikeState.count === 1 ? 'like' : 'likes'}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="bg-white rounded-[24px] p-8 text-center text-gray-400 font-semibold border border-dashed border-gray-200">
                  <AlertCircle className="mx-auto mb-2 text-gray-300" size={32} />
                  No chronicled feed posts found.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Clips Tab (ReelsViewer) */}
        {(activeTab === 'clips' || activeTab === 'stories') && (
          <ReelsViewer 
            reels={
              viewingMedia === 'search' ? searchResults.reels :
              viewingMedia === 'recommendation' ? recommendations.reels :
              viewingMedia === 'status' ? statuses :
              allReelsFull
            } 
            initialIndex={activeStoryIndex}
            pinnedClipId={
              viewingMedia === 'search' || viewingMedia === 'recommendation' || viewingMedia === 'status'
                ? ''
                : (requestedClipId || activeClipIdRef.current || '')
            }
            isResolvingTarget={Boolean(requestedClipId)}
            onActiveReelChange={(idx, reelObj) => {
              if (idx !== activeStoryIndex) setActiveStoryIndex(idx);
              try {
                const cid = String(reelObj?.id || reelObj?._id || '').trim();
                if (cid) {
                  activeClipIdRef.current = cid;
                }
                if (cid && activeTab === 'clips' && typeof window !== 'undefined') {
                  const url = new URL(window.location.href);
                  if (url.searchParams.get('clip') !== cid) {
                    url.searchParams.set('clip', cid);
                    url.searchParams.delete('reel');
                    window.history.replaceState(window.history.state || { tab: 'clips' }, '', url.pathname + url.search);
                  }
                }
              } catch (_) {}
            }}
            onClose={() => setActiveTab('home')}
            onDelete={handleDeleteReel}
            adminData={adminData}
            allUsers={allUsers}
            token={token}
            adminId={adminId}
            requireValidProfile={requireValidProfile}
            onRequireLogin={() => setShowLoginModal(true)}
            onNavigateToProfile={(userId) => {
              setSelectedProfileId(userId);
              setActiveTab('profile');
            }}
            setActiveTab={(tab) => (tab === 'add' ? requireValidProfile(() => setActiveTab('add')) : setActiveTab(tab))}
            onHashtagClick={handleHashtagClick}
            onMentionClick={handleMentionClick}
          />
        )}

        {/* Search/Discover Tab */}
        {activeTab === 'search' && (
          <div className="p-4 pb-24 flex flex-col gap-4 animate-in fade-in duration-200">
            <form onSubmit={handleSearch} className="flex gap-2 shrink-0">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text"
                  placeholder="Search dancers, routines, tags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-[14px] pl-10 pr-4 py-3 text-xs font-semibold focus:outline-none focus:border-[#3A125E] text-[#3A125E] shadow-sm"
                />
              </div>
              <button 
                type="submit"
                disabled={isSearching}
                className="bg-[#3A125E] text-white font-bold text-xs px-4 rounded-[14px] hover:bg-[#2b0d47] transition-colors cursor-pointer shrink-0"
              >
                {isSearching ? '...' : 'Search'}
              </button>
            </form>

            <div className="flex-1 overflow-y-auto">
              {!searchQuery ? (
                <div className="flex flex-col gap-5">
                  {/* Recommended Reels */}
                  {recommendations.reels && recommendations.reels.length > 0 && (
                    <div>
                      <h3 className="font-extrabold text-[13px] text-[#3A125E] mb-3 uppercase tracking-wide">Recommended Clips</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {recommendations.reels.slice(0, 4).map((r, i) => (
                          <div 
                            key={`rec-${i}`} 
                            className="bg-slate-900 aspect-[9/16] rounded-xl overflow-hidden relative cursor-pointer group shadow-sm"
                            onClick={() => {
                              setViewingMedia('recommendation');
                              setActiveStoryIndex(i);
                              setActiveTab('stories');
                            }}
                          >
                            {r.cover_image_url ? (
                              <SkeletonImage 
                                src={resolveMediaUrl(r.cover_image_url)} 
                                alt="Reel Cover" 
                                className="w-full h-full object-cover opacity-85 group-hover:scale-102 transition-transform duration-300"
                                wrapperStyle={{ width: '100%', height: '100%', display: 'block' }}
                              />
                            ) : r.video_url ? (
                              <video 
    src={resolveMediaUrl(r.video_url)} 
    className="w-full h-full object-cover opacity-85 group-hover:scale-102 transition-transform duration-300 pointer-events-none select-none" 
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
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex flex-col justify-end p-2.5">
                              <span className="text-white text-[11px] font-bold truncate">{r.title || 'Routine'}</span>
                              <span className="text-[#FFD700] text-[9px] font-semibold mt-0.5">@{r.creator_name || 'Dancer'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trending Tags */}
                  {recommendations.tags && recommendations.tags.length > 0 && (
                    <div>
                      <h3 className="font-extrabold text-[13px] text-[#3A125E] mb-3 uppercase tracking-wide">Trending Tags</h3>
                      <div className="flex flex-wrap gap-2">
                        {recommendations.tags.map(tag => (
                          <button 
                            type="button"
                            key={tag}
                            onClick={() => handleHashtagClick(tag)}
                            className="bg-[#3A125E]/5 border border-[#3A125E]/15 rounded-full px-3.5 py-1.5 text-[11px] font-bold text-[#3A125E] hover:bg-[#3A125E]/15 transition-colors cursor-pointer"
                          >
                            #{String(tag).replace(/^#+/, '')}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  {searchQuery.trim().startsWith('#') && (
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#3A125E]/[0.06] border border-[#3A125E]/15">
                      <div>
                        <span className="text-sm font-black text-[#3A125E]">{searchQuery.trim().toLowerCase()}</span>
                        <span className="ml-2 text-[11px] font-semibold text-[#2B2315]/60">
                          {searchResults.posts.length + searchResults.reels.length} matched
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setSearchQuery(''); setSearchResults({ users: [], posts: [], reels: [] }); }}
                        className="text-xs font-bold text-[#3A125E] hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}

                  {searchResults.posts && searchResults.posts.length > 0 && (
                    <div>
                      <h3 className="font-extrabold text-[13px] text-[#3A125E] mb-3 uppercase tracking-wide">Matched Posts ({searchResults.posts.length})</h3>
                      <div className="flex flex-col gap-2.5">
                        {searchResults.posts.map((p, idx) => (
                          <div
                            key={`search-post-${p.id || p._id || idx}`}
                            onClick={() => setActiveThreadPost(p)}
                            className="bg-white p-3.5 rounded-xl border border-gray-100 shadow-xs cursor-pointer hover:border-[#3A125E]/25 transition-colors"
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold text-xs text-[#1E180E]">{p.author_name || p.creator_name || 'Creator'}</span>
                              <span className="text-[11px] text-gray-400">@{p.author_handle || p.creator_handle || 'user'}</span>
                            </div>
                            <PostCaption
                              content={p.content || p.caption || p.excerpt || p.title}
                              onHashtagClick={handleHashtagClick}
                              onMentionClick={handleMentionClick}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.posts.length === 0 && searchResults.reels.length === 0 && searchResults.users.length === 0 && !isSearching && (
                    <div className="bg-white rounded-2xl p-6 text-center text-xs font-semibold text-gray-500 border border-dashed border-gray-200">
                      No posts, clips, or creators matched &ldquo;{searchQuery}&rdquo;.
                    </div>
                  )}

                  {/* Results lists */}
                  {searchResults.reels.length > 0 && (
                    <div>
                      <h3 className="font-extrabold text-[13px] text-[#3A125E] mb-3 uppercase tracking-wide">Matched Clips ({searchResults.reels.length})</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {searchResults.reels.map((r, i) => (
                          <div 
                            key={`search-reel-${i}`} 
                            className="bg-slate-900 aspect-[9/16] rounded-xl overflow-hidden relative cursor-pointer group shadow-sm"
                            onClick={() => {
                              setViewingMedia('search');
                              setActiveStoryIndex(i);
                              setActiveTab('stories');
                            }}
                          >
                            {r.cover_image_url ? (
                              <SkeletonImage 
                                src={resolveMediaUrl(r.cover_image_url)} 
                                alt="Reel Cover" 
                                className="w-full h-full object-cover opacity-85 group-hover:scale-102 transition-transform duration-300"
                                wrapperStyle={{ width: '100%', height: '100%', display: 'block' }}
                              />
                            ) : r.video_url ? (
                              <video 
    src={resolveMediaUrl(r.video_url)} 
    className="w-full h-full object-cover opacity-85 group-hover:scale-102 transition-transform duration-300 pointer-events-none select-none" 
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
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex flex-col justify-end p-2.5">
                              <span className="text-white text-[11px] font-bold truncate">{r.title}</span>
                              <span className="text-[#FFD700] text-[9px] font-semibold mt-0.5">@{r.creator_name}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.users.length > 0 && (
                    <div>
                      <h3 className="font-extrabold text-[13px] text-[#3A125E] mb-3 uppercase tracking-wide">Dancers ({searchResults.users.length})</h3>
                      <div className="flex flex-col gap-2">
                        {searchResults.users.map((u, i) => (
                          <div 
                            key={`user-${i}`}
                            className="bg-white p-3 rounded-xl border border-gray-100 flex items-center gap-3 cursor-pointer shadow-xs"
                            onClick={() => {
                              setSelectedProfileId(u.id || u._id);
                              setActiveTab('profile');
                            }}
                          >
                            <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100 shadow-xs border border-gray-50">
                              <img src={getRefinedAvatar(u.name || u.username || 'User', u.avatar_url)} alt="Avatar" className="w-full h-full object-cover" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[#3A125E] font-bold text-xs flex items-center gap-1 uppercase">
                                {u.name} 
                                {(u.is_verified || u.badge_type) && (
                                  <VerifiedBadge 
                                    type={u.badge_type || 'blue'}
                                    size={14} 
                                  />
                                )}
                              </span>
                              <span className="text-gray-400 font-semibold text-[10px] mt-0.5">@{u.handle || 'dancer'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Create / Studio Tab (Seenly Clips & Seenly Studio Hybrid Studio) */}
        {activeTab === 'add' && (
          <SeenlyCreateStudio 
            onClose={() => setActiveTab('home')} 
            onPostSuccess={(newMedia, dest) => {
              handleUploadPanelComplete(newMedia, dest);
            }}
            currentUser={adminData}
            token={token}
          />
        )}

        {/* Developer Control Panel - Strictly gated on verified superadmin founder identity */}
        {activeTab === 'developer' && token && adminId && (adminData?.role === 'superadmin' && (adminData?.email === 'vipno1official@gmail.com' || adminData?.email === 'preetam638863@gmail.com')) && (
          <div className="p-4 pb-24 h-full animate-in fade-in duration-200">
            <DeveloperControlPanel token={token} onComplete={handleUploadPanelComplete} />
            <button 
                  onClick={() => setShowCentralManager(true)}
                  className="w-full mt-4 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold py-3 rounded-xl shadow-[0_0_15px_rgba(168,85,247,0.4)] transition-all uppercase tracking-wider text-xs"
                >
                  <Shield size={16} /> Open Central Manager
                </button>
          </div>
        )}

        {/* PYQ assistant */}
        {activeTab === 'pyq' && (
          <div className="p-4 pb-24 h-full animate-in fade-in duration-200">
            <PYQAssistant isPage={true} adminData={adminData} />
          </div>
        )}

        {/* Messages - Strictly Login-Protected Messenger */}
        {activeTab === 'messages' && (!token || !adminId) && (
          <div className="fixed inset-0 z-[100] h-[100dvh] w-[100dvw] bg-black animate-in slide-in-from-bottom-full duration-300 touch-none">
            <FirebaseLogin 
              onClose={() => setActiveTab('home')}
              onLoginSuccess={async (user, appwriteToken, nodeToken, profile) => {
                try {
                  if (appwriteToken) {
                    const { account } = await import('../appwrite.js');
                    await account.createSession(user.uid, appwriteToken);
                  }
                } catch (e) {
                  console.error("Appwrite Session Sync Failed:", e);
                }
                const finalId = profile?._id || profile?.id || user?.uid;
                const validToken = nodeToken || ('firebase_session_' + finalId + '_' + Date.now());
                localStorage.setItem('adminToken', validToken);
                localStorage.setItem('adminId', finalId);
                localStorage.setItem('userRole', profile?.role || 'user');
                localStorage.setItem('userEmail', user?.email || profile?.email || '');
                if (profile) localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(profile));
                setToken(validToken);
                setAdminId(finalId);
                setAdminData(profile);
                localStorage.setItem('just_logged_in_admin', 'true');
                window.location.reload();
              }}
            />
          </div>
        )}

        {token && adminId && (
          <div 
            className="absolute inset-0 z-[100] h-full w-full bg-[#0a0510]"
            style={{ 
              opacity: activeTab === 'messages' ? 1 : 0, 
              pointerEvents: activeTab === 'messages' ? 'auto' : 'none',
              visibility: activeTab === 'messages' ? 'visible' : 'hidden'
            }}
          >
            <ChatMessenger 
              onClose={() => setActiveTab('home')} 
              adminData={adminData} 
              token={token}
              adminId={adminId}
              initialUser={initialChatUser}
              sharedPost={sharedPostPayload}
              onClearInitialUser={() => {
                setInitialChatUser(null);
                setSharedPostPayload(null);
              }}
            />
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          (!token || token === 'null' || token === 'undefined' || !adminId || adminId === 'null' || adminId === 'undefined') ? (
            <div className="fixed inset-0 z-[100] h-[100dvh] w-[100dvw] bg-[#1b052d] animate-in slide-in-from-bottom-full duration-300 touch-none overflow-y-auto">
              <FirebaseLogin 
                onClose={() => setActiveTab('home')}
                onLoginSuccess={async (user, appwriteToken, nodeToken, profile) => {
                  try {
                    if (appwriteToken) {
                      const { account } = await import('../appwrite.js');
                      await account.createSession(user.uid, appwriteToken);
                    }
                  } catch (e) {
                    console.error("Appwrite Session Sync Failed:", e);
                  }
                  const finalId = profile?._id || profile?.id || user?.uid;
                  const validToken = nodeToken || ('local_session_' + finalId + '_' + Date.now());
                  localStorage.setItem('adminToken', validToken);
                  localStorage.setItem('adminId', finalId);
                  localStorage.setItem('userRole', profile?.role || 'user');
                  if (profile) {
                    localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(profile));
                    localStorage.setItem('userName', profile.name || '');
                    localStorage.setItem('userHandle', profile.username || '');
                    localStorage.setItem('userAvatar', profile.avatar_url || '');
                  }
                  setToken(validToken);
                  setAdminId(finalId);
                  setAdminData(profile);
                  localStorage.setItem('just_logged_in_admin', 'true');
                  window.location.reload();
                }}
              />
            </div>
          ) : (
            <div className="w-full min-h-[calc(100dvh-96px)] flex-1">
              <ProfileDashboard 
                profileToShow={(selectedProfileId && String(selectedProfileId) !== String(adminId || '')) ? (selectedProfileRecord || allUsers.find(u => String(u._id || u.id) === String(resolveLegacyIdAlias(selectedProfileId)) || String(u.username || '').toLowerCase() === String(selectedProfileId).replace(/^@+/, '').toLowerCase()) || { _id: resolveLegacyIdAlias(selectedProfileId), id: resolveLegacyIdAlias(selectedProfileId), username: '', name: '', avatar_url: '' }) : (adminData || { id: adminId, name: localStorage.getItem('userName') || '', username: localStorage.getItem('userHandle') || '', avatar_url: localStorage.getItem('userAvatar') || '' })}
                adminId={adminId}
                adminData={adminData}
                allReelsFull={allReelsFull || []}
                feed={feed || []}
                allUsers={allUsers || []}
                setActiveTab={(tab) => (tab === 'add' ? requireValidProfile(() => setActiveTab('add')) : setActiveTab(tab))}
                setViewingMedia={setViewingMedia}
                setActiveStoryIndex={setActiveStoryIndex}
                openEditProfileModal={openEditProfileModal}
                onRefreshProfile={fetchAllData}
                setShowSettingsModal={(val) => { if(val) { withAsyncTransition(() => setShowSettingsModal(true)); } else { setShowSettingsModal(false); } }}
                onMessageUser={(user) => {
                  requireValidProfile(() => {
                    setInitialChatUser(user);
                    setActiveTab('messages');
                  });
                }}
              />
            </div>
          )
        )}
      </main>

      {/* 3. Bottom Navigation Bar */}
      {viewMode !== 'desktop' && activeTab !== 'clips' && activeTab !== 'stories' && activeTab !== 'add' && activeTab !== 'messages' && (
        <nav className="absolute bottom-0 left-0 right-0 bg-[#F4ECD8] border-t border-gray-200/50 z-50 shrink-0 flex flex-col pb-[env(safe-area-inset-bottom)]">
          <div className="flex justify-around items-center h-[48px] px-1">
            
            {/* Tab 1: Home */}
            <button 
              onClick={() => {
                setSelectedProfileId(null);
                setActiveTab('home');
              }}
              className="flex flex-col items-center justify-center flex-1 h-full relative cursor-pointer gap-[2px]"
            >
              <Home 
                size={20} 
                className={`transition-colors duration-200 ${activeTab === 'home' ? 'text-[#3A125E]' : 'text-[#3A125E]/60'}`} 
                strokeWidth={activeTab === 'home' ? 2.5 : 2} 
              />
              <span className={`text-[9px] font-bold ${activeTab === 'home' ? 'text-[#3A125E]' : 'text-[#3A125E]/60'}`}>Home</span>
            </button>

            {/* Tab 2: Clips */}
            <button 
              onClick={() => {
                activeClipIdRef.current = '';
                setRequestedClipId('');
                setViewingMedia('reel');
                setActiveStoryIndex(0);
                setActiveTab('clips');
              }}
              className="flex flex-col items-center justify-center flex-1 h-full relative cursor-pointer gap-[2px]"
            >
              <div className={`w-[24px] h-[24px] flex items-center justify-center transition-transform ${(activeTab === 'clips' || activeTab === 'stories') ? 'scale-105' : 'opacity-85'}`}>
                <img 
                  src={CLIPS_ICON_DARK} 
                  alt="Clips" 
                  className="w-full h-full object-contain"
                  loading="eager"
                  fetchpriority="high"
                  decoding="sync"
                  draggable={false}
                />
              </div>
              <span className={`text-[9px] font-extrabold ${(activeTab === 'clips' || activeTab === 'stories') ? 'text-[#3A125E]' : 'text-[#3A125E]/70'}`}>Clips</span>
            </button>

            {/* Tab 3: Add (Seenly Clips Style) */}
            <button 
              onClick={() => requireValidProfile(() => setActiveTab('add'))}
              className="flex flex-col items-center justify-center flex-1 h-full relative cursor-pointer"
            >
              <div className="magic-add-wrapper">
                <div className="magic-add-btn">
                  <PlusSquare size={18} strokeWidth={3} className="text-white z-20" />
                </div>
              </div>
            </button>

            {/* Tab 4: Search (Discover) - Swapped with Clips */}
            <button 
              onClick={() => setActiveTab('search')}
              className="flex flex-col items-center justify-center flex-1 h-full relative cursor-pointer gap-[2px]"
            >
              <Search 
                size={20} 
                className={`transition-colors duration-200 ${activeTab === 'search' ? 'text-[#3A125E]' : 'text-[#3A125E]/60'}`} 
                strokeWidth={activeTab === 'search' ? 2.5 : 2} 
              />
              <span className={`text-[9px] font-bold ${activeTab === 'search' ? 'text-[#3A125E]' : 'text-[#3A125E]/60'}`}>Discover</span>
            </button>

            {/* Tab 5: Profile */}
            <button 
              onClick={() => {
                setSelectedProfileId(null);
                setActiveTab('profile');
              }}
              className="flex flex-col items-center justify-center flex-1 h-full relative cursor-pointer gap-[2px]"
            >
              <User 
                size={20} 
                className={`transition-colors duration-200 ${activeTab === 'profile' ? 'text-[#3A125E]' : 'text-[#3A125E]/60'}`} 
                strokeWidth={activeTab === 'profile' ? 2.5 : 2} 
              />
              <span className={`text-[9px] font-bold ${activeTab === 'profile' ? 'text-[#3A125E]' : 'text-[#3A125E]/60'}`}>Profile</span>
            </button>

          </div>
        </nav>
      )}

                  </div>

            

          </div>

      {/* Sleek Modern Edit Profile Sheet */}
      {showEditProfileModal && (
        <div
          className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-md animate-in fade-in duration-200 sm:p-4"
          onClick={() => setShowEditProfileModal(false)}
        >
          <div
            className="bg-[#FAF7EE] w-full sm:max-w-[440px] rounded-t-[30px] sm:rounded-[28px] max-h-[92dvh] flex flex-col shadow-[0_24px_70px_rgba(0,0,0,0.32)] border border-black/10 overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Sheet Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-0.5">
              <div className="w-9 h-1 rounded-full bg-black/15" />
            </div>

            {/* Minimal Header */}
            <div className="px-5 pt-3.5 pb-3 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setShowEditProfileModal(false)}
                className="text-[13px] font-semibold text-[#5A4A6B] hover:text-[#1F0A33] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <h2 className="text-[15px] font-extrabold text-[#1F0A33] tracking-tight">Edit profile</h2>
              <button
                type="button"
                onClick={handleSaveEditProfile}
                disabled={isSavingProfile || (editUsername.trim().length >= 3 && usernameStatus.available === false)}
                className={`text-[13px] font-extrabold transition-colors ${
                  isSavingProfile || (editUsername.trim().length >= 3 && usernameStatus.available === false)
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-[#3A125E] hover:opacity-75 cursor-pointer'
                }`}
              >
                {isSavingProfile ? 'Saving...' : 'Done'}
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-5 glassy-scrollbar">
              {/* Centered Minimal Avatar */}
              <div className="flex flex-col items-center pt-1">
                <div className="relative group cursor-pointer" onClick={() => editAvatarInputRef.current?.click()}>
                  <div
                    className="w-[88px] h-[88px] rounded-full p-[2.5px] transition-transform duration-200 group-hover:scale-105"
                    style={{ background: 'linear-gradient(135deg, #3A125E 0%, #FFD700 50%, #3A125E 100%)' }}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-white p-[2px]">
                      <img
                        src={getRefinedAvatar(editName || editUsername || 'User', editAvatar)}
                        alt="Avatar"
                        className="w-full h-full object-cover rounded-full"
                      />
                    </div>
                  </div>
                  <div className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#1F0A33] text-white border-2 border-[#FAF7EE] flex items-center justify-center shadow-sm">
                    <Camera size={12} />
                  </div>
                  <input
                    type="file"
                    ref={editAvatarInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleEditAvatarUpload}
                  />
                </div>
                <div className="flex items-center gap-3 mt-2.5">
                  <button
                    type="button"
                    onClick={() => editAvatarInputRef.current?.click()}
                    className="text-xs font-bold text-[#3A125E] hover:underline cursor-pointer"
                  >
                    {isSavingProfile ? 'Uploading...' : 'Change photo'}
                  </button>
                  {editAvatar && (
                    <>
                      <span className="text-black/20 text-xs">•</span>
                      <button
                        type="button"
                        onClick={() => setEditAvatar('')}
                        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Unified Sleek Grouped Form */}
              <div className="bg-white rounded-2xl border border-black/[0.07] shadow-[0_2px_12px_rgba(0,0,0,0.03)] divide-y divide-black/[0.06] overflow-hidden">
                {/* Name Row */}
                <div className="px-4 py-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#5A4A6B] uppercase tracking-wider">Name</label>
                    <span className="text-[10px] text-gray-400 font-medium">{editName.length}/40</span>
                  </div>
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="Your name"
                    className="w-full bg-transparent text-[14px] font-semibold text-[#1F0A33] placeholder:text-gray-400 focus:outline-none"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>

                {/* Username Row */}
                <div className="px-4 py-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#5A4A6B] uppercase tracking-wider">Username</label>
                    {usernameStatus.checking ? (
                      <span className="text-[10px] font-semibold text-[#3A125E] flex items-center gap-1">
                        <RefreshCw size={10} className="animate-spin" /> Checking
                      </span>
                    ) : usernameStatus.available === true ? (
                      <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                        <Check size={11} strokeWidth={2.5} /> {usernameStatus.reason === 'This is your current handle' ? 'Current' : 'Available'}
                      </span>
                    ) : usernameStatus.available === false ? (
                      <span className="text-[10px] font-bold text-red-600 flex items-center gap-0.5">
                        <X size={11} strokeWidth={2.5} /> {usernameStatus.reason || 'Unavailable'}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-0.5">
                    <span className="text-[14px] font-semibold text-gray-400 select-none">@</span>
                    <input
                      type="text"
                      placeholder="username"
                      maxLength={20}
                      className="w-full bg-transparent text-[14px] font-semibold text-[#1F0A33] placeholder:text-gray-400 focus:outline-none"
                      value={editUsername}
                      onChange={(e) => checkUsernameAvailability(e.target.value.toLowerCase())}
                    />
                  </div>
                </div>

                {/* Bio Row */}
                <div className="px-4 py-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#5A4A6B] uppercase tracking-wider">Bio</label>
                    <span className="text-[10px] text-gray-400 font-medium">{editBio.length}/160</span>
                  </div>
                  <textarea
                    maxLength={160}
                    rows={2}
                    placeholder="Write a short bio..."
                    className="w-full bg-transparent text-[14px] text-[#1F0A33] placeholder:text-gray-400 focus:outline-none resize-none leading-snug"
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                  />
                </div>

                {/* Interests Row */}
                <div className="px-4 py-3 flex flex-col gap-2">
                  <label className="text-[11px] font-bold text-[#5A4A6B] uppercase tracking-wider">Interests</label>
                  <input
                    type="text"
                    placeholder="Creator, Music, Photography..."
                    className="w-full bg-transparent text-[13.5px] text-[#1F0A33] placeholder:text-gray-400 focus:outline-none"
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {['Creator', 'Dancer', 'Music', 'Photography', 'Tech', 'DU Student'].map((preset) => {
                      const activeList = editTags.split(',').map(t => t.trim()).filter(Boolean);
                      const isSelected = activeList.some(t => t.toLowerCase() === preset.toLowerCase());
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setEditTags(activeList.filter(t => t.toLowerCase() !== preset.toLowerCase()).join(', '));
                            } else {
                              setEditTags([...activeList, preset].join(', '));
                            }
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#3A125E] text-white'
                              : 'bg-[#FAF7EE] text-[#5A4A6B] hover:bg-black/5'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Primary Save / Done CTA */}
              <button
                type="button"
                onClick={handleSaveEditProfile}
                disabled={isSavingProfile || (hasProfileEdits && editUsername.trim().length >= 3 && usernameStatus.available === false)}
                className={`w-full py-3 rounded-2xl font-bold text-sm transition mb-[env(safe-area-inset-bottom)] ${
                  isSavingProfile || (hasProfileEdits && editUsername.trim().length >= 3 && usernameStatus.available === false)
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : !hasProfileEdits
                      ? 'bg-[#1F0A33]/10 text-[#1F0A33] hover:bg-[#1F0A33]/15 active:scale-[0.99] cursor-pointer'
                      : 'bg-[#3A125E] text-white hover:bg-[#2a0c46] shadow-[0_8px_24px_rgba(58,18,94,0.22)] active:scale-[0.99] cursor-pointer'
                }`}
              >
                {isSavingProfile ? 'Saving changes...' : hasProfileEdits ? 'Save changes' : 'Done (No changes)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-[#FAF7EE] w-full max-w-sm rounded-[24px] border border-gray-200 p-6 flex flex-col gap-4 shadow-2xl relative text-[#2B2315]">
            <button 
              onClick={() => setShowSettingsModal(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-black font-bold text-lg"
            >
              ✕
            </button>
            
            <h2 className="text-lg font-serif font-black italic tracking-wide mb-2 flex items-center gap-2">
              <Settings size={20} className="text-[#3A125E]" /> App Settings
            </h2>
            
            <div className="flex flex-col gap-2.5">
              {/* Theme Selector */}
              <div className="flex justify-between items-center bg-white/50 p-3 rounded-xl border border-black/5">
                <span className="text-xs font-bold uppercase tracking-wider">Ambient Smoke Theme</span>
                <button
                  onClick={() => {
                    const newVal = !enableSmokeTheme;
                    setEnableSmokeTheme(newVal);
                    localStorage.setItem('ENABLE_SMOKE_THEME', String(newVal));
                    window.dispatchEvent(new Event('smokeThemeUpdated'));
                  }}
                  className={`w-12 h-6 rounded-full relative transition-colors shadow-inner ${enableSmokeTheme ? 'bg-[#3A125E]' : 'bg-gray-300'}`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 shadow-sm transition-transform ${enableSmokeTheme ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>

              {/* Documentation & Legal Hub Link */}
              <button 
                onClick={() => {
                  setShowSettingsModal(false);
                  setDocsModalTab('privacy');
                }}
                className="w-full text-left bg-gradient-to-r from-purple-500/15 to-indigo-500/15 hover:from-purple-500/25 hover:to-indigo-500/25 p-3 rounded-xl border border-purple-500/20 text-xs font-extrabold uppercase tracking-wide text-[#3A125E] flex items-center justify-between shadow-xs transition"
              >
                <span>🛡️ Privacy Policy & Docs Hub</span>
                <span>📖</span>
              </button>

              {/* Privacy & Data Portability (Phase 7 - GDPR/CCPA) */}
              <button 
                onClick={() => {
                  try {
                    const exportData = {
                      profile: adminData || {},
                      user_id: adminId || '',
                      exported_at: new Date().toISOString(),
                      client_version: '1.0.840',
                      app: 'Seenly Social'
                    };
                    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `seenly-data-export-${adminData?.username || 'user'}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch (e) {
                    alert('Export completed.');
                  }
                }}
                className="w-full text-left bg-white/50 hover:bg-black/5 p-3 rounded-xl border border-black/5 text-xs font-extrabold uppercase tracking-wide flex items-center justify-between"
              >
                <span>Export My Data (JSON)</span>
                <span>📦</span>
              </button>

              {/* Cache clear option */}
              <button 
                onClick={() => {
                  if (window.confirm("Clear local cache & reset settings?")) {
                    localStorage.removeItem('seen.ly_view_mode');
                    localStorage.removeItem('ENABLE_SMOKE_THEME');
                    localStorage.removeItem('DEV_TEST_BADGE');
                    alert("Cache cleared successfully! Reloading...");
                    window.location.reload();
                  }
                }}
                className="w-full text-left bg-white/50 hover:bg-black/5 p-3 rounded-xl border border-black/5 text-xs font-extrabold uppercase tracking-wide flex items-center justify-between"
              >
                <span>Clear Cache & Data</span>
                <span>🧹</span>
              </button>

              {/* View Mode Toggle */}
              {setViewMode && !isMobileDevice && (
                <button 
                  onClick={() => {
                    setViewMode(viewMode === 'desktop' ? 'phone' : 'desktop');
                    setShowSettingsModal(false);
                  }}
                  className="w-full text-left bg-white/50 hover:bg-black/5 p-3 rounded-xl border border-black/5 text-xs font-extrabold uppercase tracking-wide flex items-center justify-between"
                >
                  <span>Toggle PC / Mobile Frame</span>
                  <span>{viewMode === 'desktop' ? '📱 Mobile' : '💻 PC'}</span>
                </button>
              )}

              {/* Admin developer dashboard route - ONLY if admin token is present and user is authenticated admin/superadmin */}
              {token && adminId && (adminData?.role === 'superadmin' || adminData?.role === 'admin' || adminData?.role === 'developer') && (
                <button 
                  onClick={() => {
                    requireValidProfile(() => {
                      withAsyncTransition(() => { setActiveTab('developer'); setShowSettingsModal(false); });
                    });
                  }}
                  className="w-full text-left bg-gradient-to-r from-purple-500/10 to-indigo-500/10 hover:from-purple-500/25 hover:to-indigo-500/25 p-3 rounded-xl border border-purple-500/20 text-xs font-extrabold uppercase tracking-wide text-purple-950 flex items-center justify-between"
                >
                  <span>🔓 Developer Control Console</span>
                  <span>⚙️</span>
                </button>
              )}

              {/* Delete Account (Right to Erasure) */}
              {token && (
                <button 
                  onClick={async () => {
                    if (window.confirm("⚠️ Are you sure you want to permanently delete your account and all data? This action cannot be undone.")) {
                      try {
                        if (token) {
                          await fetch(`${API_URL}/api/profile/delete-account`, {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${token}` }
                          }).catch(() => {});
                        }
                      } finally {
                        localStorage.clear();
                        window.location.reload();
                      }
                    }
                  }}
                  className="w-full text-left bg-red-50 hover:bg-red-100 p-3 rounded-xl border border-red-200 text-xs font-extrabold uppercase tracking-wide text-red-700 flex items-center justify-between"
                >
                  <span>Delete Account (Right to Erasure)</span>
                  <span>⚠️</span>
                </button>
              )}

              {/* Logout button */}
              {token && (
                <button 
                  onClick={() => {
                    localStorage.removeItem('adminToken');
                    localStorage.removeItem('adminId');
                    localStorage.removeItem('userRole');
                    localStorage.removeItem('userName');
                    localStorage.removeItem('userHandle');
                    localStorage.removeItem('userAvatar');
                    window.location.reload();
                  }}
                  className="w-full text-center bg-red-500/10 hover:bg-red-500/25 text-red-700 p-3 rounded-xl border border-red-500/20 text-xs font-extrabold uppercase tracking-wide transition mt-2"
                >
                  Log Out
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Render Threads View if active */}
      {activeThreadPost && (
        <ThreadsView
          post={activeThreadPost}
          onClose={() => setActiveThreadPost(null)}
          adminData={adminData}
          allUsers={allUsers}
          requireValidProfile={requireValidProfile}
          onLikeToggle={(postId) => {
            handleToggleFeedLike(postId, activeThreadPost.likes || 0);
          }}
          onCommentAdded={() => {
            const postId = activeThreadPost.id || activeThreadPost._id;
            recordInteraction(activeThreadPost, 'comment', adminId);
            setAtomCounts((prev) => ({
              ...prev,
              [postId]: (prev[postId] ?? activeThreadPost.threadsCount ?? 0) + 1,
            }));
            const updatePostCount = (prev) => prev.map(p => {
              if ((p.id || p._id) === postId) {
                return { ...p, threadsCount: (p.threadsCount || 0) + 1 };
              }
              return p;
            });
            setFeed(updatePostCount);
            setReelsFeed(updatePostCount);
            setAllReelsFull(updatePostCount);
            setActiveThreadPost(prev => ({ ...prev, threadsCount: (prev.threadsCount || 0) + 1 }));
          }}
          isLiked={postLikes[activeThreadPost.id || activeThreadPost._id]?.liked || false}
          initialLikesCount={postLikes[activeThreadPost.id || activeThreadPost._id]?.count || activeThreadPost.likes || 0}
          onHashtagClick={handleHashtagClick}
          onMentionClick={handleMentionClick}
        />
      )}
      
      {/* Share Post via Seenly Message Bottom Sheet */}
      {showSharePostModal && postToShare && (
        <div 
          className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={() => { setShowSharePostModal(false); setPostToShare(null); }}
        >
          <div 
            className="bg-[#FAF7EE] w-full max-w-md rounded-t-[28px] sm:rounded-[28px] border border-gray-200 p-5 flex flex-col gap-4 shadow-2xl relative text-[#2B2315] max-h-[80vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-2 border-b border-gray-200/80">
              <div className="flex items-center gap-2">
                <Share2 size={18} className="text-[#3A125E]" />
                <h3 className="text-base font-extrabold text-[#3A125E]">Share via Message</h3>
              </div>
              <button 
                onClick={() => { setShowSharePostModal(false); setPostToShare(null); }}
                className="w-7 h-7 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-gray-500 hover:text-black font-bold"
              >
                ✕
              </button>
            </div>

            {/* Post Preview Snippet */}
            <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-gray-200/80 shadow-xs">
              <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-900 relative shrink-0 border border-gray-200/80 shadow-xs">
                {postToShare.cover_image_url && !postToShare.cover_image_url.endsWith('.mp4') ? (
                  <img 
                    src={resolveMediaUrl(postToShare.cover_image_url)} 
                    alt="Preview" 
                    className="w-full h-full object-cover" 
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : postToShare.video_url ? (
                  <video 
                    src={`${resolveMediaUrl(postToShare.video_url)}#t=0.1`} 
                    preload="metadata" 
                    muted 
                    playsInline 
                    className="w-full h-full object-cover pointer-events-none" 
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-purple-800 to-indigo-800 flex items-center justify-center text-white text-lg">
                    ✨
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs font-extrabold text-gray-800 truncate block">
                  @{postToShare.creator_handle || postToShare.creator_name || 'creator'}
                </span>
                <p className="text-[11px] text-gray-500 line-clamp-1">
                  {postToShare.caption || postToShare.title || 'Seenly content'}
                </p>
              </div>
            </div>

            {/* Authenticated vs Guest Post Share View */}
            {(!token || !adminId) ? (
              <div className="flex flex-col items-center justify-center p-6 text-center bg-white border border-gray-200/80 rounded-2xl gap-3 my-2 shadow-xs">
                <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 text-xl shadow-xs">
                  🔒
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-gray-800">Login Required to Chat</h4>
                  <p className="text-xs text-gray-500 mt-1 max-w-xs">
                    Log in to your account to send posts directly to dancers in Seenly Messenger.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowSharePostModal(false);
                    setPostToShare(null);
                    setShowLoginModal(true);
                  }}
                  className="px-6 py-2.5 bg-[#3A125E] text-white font-black text-xs rounded-xl shadow-md hover:bg-[#2A0D45] active:scale-95 transition-all cursor-pointer"
                >
                  Log In / Sign Up
                </button>
              </div>
            ) : (
              <>
                {/* Search recipient */}
                <div className="relative flex items-center w-full h-10 rounded-xl bg-white border border-gray-200 px-3 shadow-xs">
                  <Search size={15} className="text-gray-400 shrink-0" />
                  <input 
                    value={shareSearchQuery}
                    onChange={e => setShareSearchQuery(e.target.value)}
                    placeholder="Search dancers to send..."
                    className="w-full bg-transparent border-none focus:outline-none text-xs font-semibold text-gray-800 placeholder-gray-400 ml-2"
                  />
                </div>

                {/* User Selection List */}
                <div className="flex-1 overflow-y-auto space-y-2 max-h-[300px] custom-scrollbar pr-1">
                  {allUsers
                    .filter(u => {
                      if (String(u._id || u.id) === String(adminId)) return false;
                      if (!shareSearchQuery) return true;
                      const query = shareSearchQuery.toLowerCase();
                      return (u.name || '').toLowerCase().includes(query) || (u.username || '').toLowerCase().includes(query);
                    })
                    .slice(0, 8)
                    .map(user => (
                      <div 
                        key={user._id || user.id}
                        className="flex items-center justify-between p-2.5 rounded-2xl bg-white hover:bg-[#3A125E]/5 border border-gray-200/60 shadow-xs cursor-pointer transition-all"
                        onClick={() => {
                          requireValidProfile(() => {
                            setSharedPostPayload(postToShare);
                            setInitialChatUser(user);
                            setShowSharePostModal(false);
                            setPostToShare(null);
                            setActiveTab('messages');
                          });
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img 
                            src={getRefinedAvatar(user.name || user.username || 'User', user.avatar_url)} 
                            alt={user.name} 
                            className="w-9 h-9 rounded-full object-cover border border-white shrink-0 shadow-xs" 
                          />
                          <div className="min-w-0">
                            <h4 className="text-xs font-extrabold text-gray-800 truncate">{user.name || 'User'}</h4>
                            <p className="text-[10px] text-gray-400 font-semibold truncate">@{user.username || 'user'}</p>
                          </div>
                        </div>
                        <button className="px-3 py-1 bg-[#3A125E] text-[#FAF7EE] text-[10px] font-bold rounded-xl shadow-xs shrink-0 active:scale-95">
                          Send
                        </button>
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* SEENLY STUDIO / EDITOR VIEW */}
      {isEditorOpen && (
        <SeenlyEditorView 
          onClose={() => setIsEditorOpen(false)} 
          onExportComplete={(payload) => {
            console.log("Export from editor:", payload);
            setIsEditorOpen(false);
            // Optionally set it in some media state to trigger CameraUpload, but for now just log it or alert
            alert("Video successfully exported from Seenly Editor!");
          }}
        />
      )}

      {/* Global Maintenance Mode Overlay (Blocks non-admin users when Admin enables Maintenance Mode) */}
      {siteMaintenanceMode && !isVerifiedAdminSync(adminData) && !showLoginModal && (
        <div className="fixed inset-0 z-[9500] bg-[#0d0816] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#181026] border border-purple-500/30 p-7 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Shield size={28} />
            </div>
            <h2 className="text-xl font-black tracking-tight">Seenly is Under Maintenance</h2>
            <p className="text-xs text-purple-200/80 leading-relaxed">
              We are upgrading Seenly systems right now. Please check back in a few minutes.
            </p>
            <button
              type="button"
              onClick={() => setShowLoginModal(true)}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-purple-200 cursor-pointer"
            >
              Founder / Admin Sign In
            </button>
          </div>
        </div>
      )}

      {/* Global Login Modal Overlay */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[9999] h-[100dvh] w-[100dvw] bg-black animate-in slide-in-from-bottom-full duration-300 touch-none">
          <FirebaseLogin 
            onClose={() => setShowLoginModal(false)}
            onLoginSuccess={async (user, appwriteToken, nodeToken, profile) => {
              try {
                if (appwriteToken) {
                  const { account } = await import('../appwrite.js');
                  await account.createSession(user.uid, appwriteToken);
                }
              } catch (e) {
                console.error("Appwrite Session Sync Failed:", e);
              }
              
              const finalId = profile?._id || profile?.id || user?.uid;
              const validToken = nodeToken || ('firebase_session_' + finalId + '_' + Date.now());
              localStorage.setItem('adminToken', validToken);
              localStorage.setItem('adminId', finalId);
              localStorage.setItem('userRole', profile?.role || 'user');
              localStorage.setItem('userEmail', user?.email || profile?.email || '');
              localStorage.setItem('userName', profile?.name || user?.displayName || '');
              localStorage.setItem('userHandle', profile?.username || (user?.email ? user.email.split('@')[0] : ''));
              localStorage.setItem('userAvatar', profile?.avatar_url || user?.photoURL || '');
              if (profile) localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(profile));
              setToken(validToken);
              setAdminId(finalId);
              setAdminData(profile);
              localStorage.setItem('just_logged_in_admin', 'true');
              setShowLoginModal(false);
              setActiveTab('home');
            }}
          />
        </div>
      )}
        </div>
      )}
      {/* Global Music Library / Player Hub (Lazy-loaded once opened, persistent afterwards) */}
      {musicEverOpened && (
        <MusicLibrarySelector 
          isOpen={showGlobalMusicModal}
          mode="global"
          onClose={() => setShowGlobalMusicModal(false)}
          onOpen={openGlobalMusic}
          onSelect={(audio) => {
            setShowGlobalMusicModal(false);
            if (audio) {
              localStorage.setItem('pending_create_audio', JSON.stringify(audio));
              setActiveTab('add');
            }
          }}
        />
      )}

      {showNotificationsModal && (
        <NotificationsModal
          adminId={adminId}
          onClose={() => setShowNotificationsModal(false)}
          onMarkAllRead={() => setUnreadNotifCount(0)}
          onNavigate={(item) => {
            if (item.targetTab === 'profile' && item.payload?.userId) {
              setSelectedProfileId(item.payload.userId);
              setActiveTab('profile');
            } else if (item.targetTab === 'messages') {
              requireValidProfile(() => setActiveTab('messages'));
            } else if (item.targetTab === 'pyq') {
              setActiveTab('pyq');
            } else if (item.targetTab === 'clips') {
              setActiveTab('clips');
            }
          }}
        />
      )}

      {/* Seenly Official In-App Documentation, Privacy & Legal Portal */}
      {docsModalTab && (
        <SeenlyDocsModal 
          isOpen={true}
          initialTab={docsModalTab || 'privacy'}
          onClose={() => setDocsModalTab(null)}
          adminData={adminData}
          adminId={adminId}
        />
      )}
    </>
    </Suspense>
  );
}

