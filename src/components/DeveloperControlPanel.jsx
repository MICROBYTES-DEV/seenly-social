import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { uploadMediaToAppwrite } from '../utils/appwriteClient';
import { buildCreatorIdentity, getPreferredCreatorMode } from '../utils/creatorIdentity';
import { 
  Globe, Flame, Upload, X, Key, Info, Layout, Share2, Video, Database, 
  CheckCircle, Smartphone, AlertTriangle, LayoutDashboard, Settings, 
  Image as ImageIcon, Music, Save, UploadCloud, CheckCircle2, AlertCircle, 
  ChevronRight, Activity, Users, FileVideo, ShieldCheck, TrendingUp, 
  PlayCircle, Wand2, Terminal, Code, Trash2, User, Menu, ArrowLeft, Radio, RefreshCw
} from 'lucide-react';
import DeveloperUserManagement from './DeveloperUserManagement';
import DeveloperIDList from './DeveloperIDList';
import SystemMonitor from './SystemMonitor';
import AlgorithmTracker from './AlgorithmTracker';
import HashtagManager from './HashtagManager';
import GlobalAnalyticsDashboard from './GlobalAnalyticsDashboard';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
const GO_API_URL = import.meta.env.VITE_GO_API_URL || 'https://alok-backend-qyll.onrender.com';

export default function DeveloperControlPanel({ token: propToken, onComplete }) {
  const token = propToken || localStorage.getItem('adminToken') || '';
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Real Live Overview Stats
  const [realStats, setRealStats] = useState({
    usersCount: 0,
    postsCount: 0,
    reelsCount: 0,
    musicCount: 0,
    onlineCount: 1,
    dbLatency: '12ms',
    isLoading: true
  });

  // Settings State
  const [trendingLimit, setTrendingLimit] = useState(Number(localStorage.getItem('TRENDING_REELS_LIMIT')) || 12);
  const [trendingHours, setTrendingHours] = useState(Number(localStorage.getItem('TRENDING_REELS_HOURS')) || 24);
  const [showPyqBubble, setShowPyqBubble] = useState(localStorage.getItem('SHOW_PYQ_BUBBLE') === 'true');
  const [enableSmokeTheme, setEnableSmokeTheme] = useState(localStorage.getItem('ENABLE_SMOKE_THEME') !== 'false');

  // Post State
  const [postContent, setPostContent] = useState('');
  const [postCover, setPostCover] = useState(null);
  const [postCoverPreview, setPostCoverPreview] = useState('');

  // Reel State
  const [reelCaption, setReelCaption] = useState('');
  const [reelVideoFile, setReelVideoFile] = useState(null);
  const [reelVideoPreview, setReelVideoPreview] = useState('');
  const [reelVideoUrlInput, setReelVideoUrlInput] = useState('');
  
  // Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState('0%');

  // Music State
  const [musicTitle, setMusicTitle] = useState('');
  const [musicArtist, setMusicArtist] = useState('');
  const [musicFile, setMusicFile] = useState(null);
  const [musicCover, setMusicCover] = useState(null);
  const [musicTracks, setMusicTracks] = useState([]);

  // Identities State
  const [customIdentities, setCustomIdentities] = useState([]);
  const [isLoadingIdentities, setIsLoadingIdentities] = useState(false);

  // Reserved Usernames State
  const [reservedUsernames, setReservedUsernames] = useState([]);
  const [newReservedUsername, setNewReservedUsername] = useState('');

  // Uploader Identity
  const [uploaderType, setUploaderType] = useState('official');
  const [uploaderName, setUploaderName] = useState('');

  // Magic System State
  const [magicCss, setMagicCss] = useState('');
  const [magicJs, setMagicJs] = useState('');
  const [magicOutput, setMagicOutput] = useState('');

  // Load Real Overview Counts from Supabase and APIs
  const loadOverviewRealStats = async () => {
    try {
      const startTime = performance.now();
      
      // 1. Fetch Real Users from Supabase profiles / API
      let usersCount = 0;
      try {
        const { count, error } = await supabase.from('profiles').select('id', { count: 'exact', head: true });
        if (!error && count !== null) {
          usersCount = count;
        } else {
          const uRes = await fetch(`${API_URL}/api/admin/users`, { headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
          if (uRes.ok) {
            const uData = await uRes.json();
            usersCount = Array.isArray(uData) ? uData.length : (uData.data ? uData.data.length : 0);
          }
        }
      } catch (e) {}

      // 2. Fetch Real Posts count
      let postsCount = 0;
      try {
        const pRes = await fetch(`${API_URL}/api/posts`);
        if (pRes.ok) {
          const pData = await pRes.json();
          postsCount = pData.data ? pData.data.length : (Array.isArray(pData) ? pData.length : 0);
        }
      } catch (e) {}

      // 3. Fetch Real Reels count
      let reelsCount = 0;
      try {
        const rRes = await fetch(`${API_URL}/api/reels`);
        if (rRes.ok) {
          const rData = await rRes.json();
          reelsCount = rData.data ? rData.data.length : (Array.isArray(rData) ? rData.length : 0);
        }
      } catch (e) {}

      // 4. Fetch Real Music count
      let musicCount = 0;
      try {
        const mRes = await fetch(`${GO_API_URL}/api/music`);
        if (mRes.ok) {
          const mData = await mRes.json();
          musicCount = mData.data ? mData.data.length : (Array.isArray(mData) ? mData.length : 0);
        }
      } catch (e) {}

      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      setRealStats(prev => ({
        ...prev,
        usersCount,
        postsCount,
        reelsCount,
        musicCount,
        dbLatency: `${latency}ms`,
        isLoading: false
      }));
    } catch (err) {
      console.warn('Overview stats error:', err);
      setRealStats(prev => ({ ...prev, isLoading: false }));
    }
  };

  useEffect(() => {
    loadOverviewRealStats();

    // Listen for live presence sockets
    const handlePresence = (e) => {
      if (e.detail) {
        const keys = Object.keys(e.detail);
        setRealStats(prev => ({ ...prev, onlineCount: Math.max(1, keys.length) }));
      }
    };
    window.addEventListener('seenly_presence_updated', handlePresence);
    return () => window.removeEventListener('seenly_presence_updated', handlePresence);
  }, []);

  const uploadToAppwrite = async (file, bucketId) => {
    return await uploadMediaToAppwrite(file, bucketId, (progress) => {
      setUploadProgress(Math.round(progress.progress));
      setUploadStatusText(`${Math.round(progress.progress)}%`);
    });
  };

  const handleCreatePost = async (e) => {
    if (e) e.preventDefault();
    if (!postCover) return alert("Please select an image");
    setIsUploading(true);
    const creatorIdentity = buildCreatorIdentity({
      mode: uploaderType,
      seed: postContent || postCover?.name || `post-${Date.now()}`,
      name: uploaderName,
    });
    try {
      const bucketId = import.meta.env.VITE_APPWRITE_BUCKET_ID || 'media';
      const imageUrl = await uploadToAppwrite(postCover, bucketId);
      const res = await fetch(`${API_URL}/api/news`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          title: postContent ? postContent.slice(0, 30) : 'New Photo Post',
          caption: postContent,
          excerpt: postContent ? postContent.slice(0, 100) : 'Photo.',
          content: postContent || 'Photo post without caption.',
          image_url: imageUrl,
          cover_image_url: imageUrl,
          category: 'social',
          status: 'published',
          creator_mode: uploaderType,
          custom_author_name: uploaderName,
          ...creatorIdentity
        })
      });
      if (!res.ok) throw new Error('Failed to create post');
      alert('Post Created Successfully!');
      setPostContent(''); setPostCover(null); setPostCoverPreview('');
      const savedPost = await res.json();
      loadOverviewRealStats();
      if (onComplete) onComplete(savedPost); else setActiveMenu('dashboard');
    } catch (err) {
      alert('Upload Error: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateReel = async (e) => {
    if (e) e.preventDefault();
    if (!reelVideoFile && !reelVideoUrlInput) return alert("Please select a video file or enter URL!");
    setIsUploading(true);
    const creatorIdentity = buildCreatorIdentity({
      mode: uploaderType || getPreferredCreatorMode(),
      seed: reelCaption || reelVideoUrlInput || reelVideoFile?.name || `reel-${Date.now()}`,
      name: uploaderName,
    });
    try {
      let videoUrl = reelVideoUrlInput;
      if (reelVideoFile && !reelVideoUrlInput) {
        const presignRes = await fetch(`${GO_API_URL}/api/upload/presign?contentType=${encodeURIComponent(reelVideoFile.type)}`);
        if (!presignRes.ok) throw new Error("Failed to get presigned URL");
        const presignData = await presignRes.json();
        
        const uploadRes = await fetch(presignData.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': reelVideoFile.type },
          body: reelVideoFile
        });
        
        if (!uploadRes.ok) throw new Error("Direct upload to R2 failed");
        videoUrl = presignData.publicUrl;
      }
      const res = await fetch(`${GO_API_URL}/api/reels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          title: reelCaption.slice(0, 20) || 'Viral Reel',
          caption: reelCaption,
          video_url: videoUrl,
          status: 'published',
          creator_mode: uploaderType,
          custom_author_name: uploaderName,
          ...creatorIdentity,
          is_active: true
        })
      });
      if (!res.ok) throw new Error('Failed to create Reel');
      const savedReel = await res.json();
      alert('Video Story (Reel) Uploaded Successfully!');
      setReelCaption(''); setReelVideoFile(null); setReelVideoPreview(''); setReelVideoUrlInput('');
      loadOverviewRealStats();
      if (onComplete) onComplete(savedReel); else setActiveMenu('dashboard');
    } catch (err) {
      alert('Upload Error: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveSettings = () => {
    localStorage.setItem('TRENDING_REELS_LIMIT', trendingLimit);
    localStorage.setItem('TRENDING_REELS_HOURS', trendingHours);
    localStorage.setItem('SHOW_PYQ_BUBBLE', showPyqBubble);
    localStorage.setItem('ENABLE_SMOKE_THEME', enableSmokeTheme);
    alert('Settings Saved Globally (for this device)!');
    window.dispatchEvent(new Event('trendingSettingsUpdated'));
    window.dispatchEvent(new Event('pyqSettingsUpdated'));
    window.dispatchEvent(new Event('smokeThemeUpdated'));
  };

  const handleDeleteDeveloperIdentity = async () => {
    if (!window.confirm('Are you sure you want to delete your Developer Identity and ALL associated posts and clips?')) return;
    
    const developerId = localStorage.getItem('activeUploader') || localStorage.getItem('dwDeveloperCreatorId');
    if (developerId) {
      setIsUploading(true);
      try {
        const reelsRes = await fetch(`${API_URL}/api/reels`);
        if (reelsRes.ok) {
          const reelsData = await reelsRes.json();
          const myReels = (reelsData.data || []).filter(r => r.creator_id === developerId || (r.creator && (r.creator.id === developerId || r.creator._id === developerId)));
          for (const reel of myReels) {
            const rId = reel._id || reel.id;
            await fetch(`${API_URL}/api/reels/${rId}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
          }
        }
        
        const postsRes = await fetch(`${API_URL}/api/posts`);
        if (postsRes.ok) {
          const postsData = await postsRes.json();
          const myPosts = (postsData.data || []).filter(p => p.creator_id === developerId || (p.creator && (p.creator.id === developerId || p.creator._id === developerId)));
          for (const post of myPosts) {
            const pId = post._id || post.id;
            await fetch(`${API_URL}/api/posts/${pId}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
          }
        }
      } catch (error) {
        console.error('Error deleting data:', error);
      } finally {
        setIsUploading(false);
      }
    }
    
    localStorage.removeItem('dwDeveloperCreatorId');
    localStorage.removeItem('activeUploader');
    alert('Developer Identity and data deleted.');
    window.location.reload();
  };

  const loadIdentities = async () => {
    setIsLoadingIdentities(true);
    try {
      const [reelsRes, postsRes, adminsRes] = await Promise.all([
        fetch(`${API_URL}/api/reels`),
        fetch(`${API_URL}/api/posts`),
        fetch(`${API_URL}/api/admins`)
      ]);
      const reels = reelsRes.ok ? (await reelsRes.json()).data || [] : [];
      const posts = postsRes.ok ? (await postsRes.json()).data || [] : [];
      const admins = adminsRes.ok ? (await adminsRes.json()).data || [] : [];
      
      const adminMap = new Map();
      admins.forEach(a => adminMap.set(a.id || a._id, a));
      
      const idMap = new Map();
      const processItems = (items) => {
        items.forEach(item => {
          const id = item.creator_id || item.author_id || (item.creator && (item.creator.id || item.creator._id));
          if (!id) return;
          if (!idMap.has(id)) {
            const liveUser = adminMap.get(id) || {};
            idMap.set(id, {
              id,
              name: liveUser.name || item.creator_name || item.author_name || (item.creator && item.creator.name) || 'Unknown',
              avatar: liveUser.avatar_url || item.creator_avatar || item.author_avatar || item.source || (item.creator && item.creator.avatar_url) || '',
              reelsCount: 0,
              postsCount: 0,
              is_verified: liveUser.is_verified || false,
              badge_type: liveUser.badge_type || ''
            });
          }
        });
      };
      processItems(reels);
      processItems(posts);
      
      reels.forEach(r => {
        const id = r.creator_id || r.author_id || (r.creator && (r.creator.id || r.creator._id));
        if (id && idMap.has(id)) idMap.get(id).reelsCount++;
      });
      posts.forEach(p => {
        const id = p.creator_id || p.author_id || (p.creator && (p.creator.id || p.creator._id));
        if (id && idMap.has(id)) idMap.get(id).postsCount++;
      });
      
      setCustomIdentities(Array.from(idMap.values()));
    } catch(err) {
      console.error(err);
    } finally {
      setIsLoadingIdentities(false);
    }
  };

  const handleDeleteSpecificIdentity = async (identityId) => {
    if (!window.confirm('Are you sure you want to delete ALL posts and reels for this specific identity?')) return;
    setIsUploading(true);
    try {
      const [reelsRes, postsRes] = await Promise.all([
        fetch(`${API_URL}/api/reels`),
        fetch(`${API_URL}/api/posts`)
      ]);
      if (reelsRes.ok) {
        const reelsData = await reelsRes.json();
        const myReels = (reelsData.data || []).filter(r => r.creator_id === identityId || (r.creator && (r.creator.id === identityId || r.creator._id === identityId)));
        for (const reel of myReels) {
          const rId = reel._id || reel.id;
          await fetch(`${API_URL}/api/reels/${rId}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
        }
      }
      if (postsRes.ok) {
        const postsData = await postsRes.json();
        const myPosts = (postsData.data || []).filter(p => p.creator_id === identityId || (p.creator && (p.creator.id === identityId || p.creator._id === identityId)));
        for (const post of myPosts) {
          const pId = post._id || post.id;
          await fetch(`${API_URL}/api/posts/${pId}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
        }
      }
      alert('Content deleted for identity ' + identityId);
      loadIdentities();
    } catch(err) {
      alert('Error deleting: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const loadMusicTracks = async () => {
    try {
      const res = await fetch(`${GO_API_URL}/api/music`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) setMusicTracks(data.data);
      }
    } catch (err) {
      console.error('Failed to load music tracks', err);
    }
  };

  const loadReservedUsernames = async () => {
    try {
      const res = await fetch(`${API_URL}/api/reserved-usernames`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      const data = await res.json();
      if (data.data) setReservedUsernames(data.data);
    } catch (err) {
      console.error('Failed to load reserved usernames', err);
    }
  };

  const handleAddReservedUsername = async (e) => {
    e.preventDefault();
    if (!newReservedUsername) return;
    try {
      const res = await fetch(`${API_URL}/api/reserved-usernames`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ username: newReservedUsername })
      });
      if (res.ok) {
        setNewReservedUsername('');
        loadReservedUsernames();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to add reserved username');
      }
    } catch (err) {
      alert('Error adding reserved username');
    }
  };

  const handleDeleteReservedUsername = async (id) => {
    try {
      await fetch(`${API_URL}/api/reserved-usernames/${id}`, {
        method: 'DELETE',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      loadReservedUsernames();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateMusic = async (e) => {
    e.preventDefault();
    if (!musicTitle || !musicFile) return alert("Title and Audio file are required!");
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', musicTitle);
      formData.append('artist', musicArtist);
      formData.append('audio', musicFile);
      if (musicCover) formData.append('cover', musicCover);
      formData.append('developer_secret', import.meta.env.VITE_DEVELOPER_SECRET);

      const res = await fetch(`${GO_API_URL}/api/music`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      if (!res.ok) throw new Error('Failed to upload music');
      alert('Music Track Uploaded Successfully!');
      setMusicTitle(''); setMusicArtist(''); setMusicFile(null); setMusicCover(null);
      loadMusicTracks();
      loadOverviewRealStats();
    } catch (err) {
      alert('Upload Error: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (activeMenu === 'music') loadMusicTracks();
    else if (activeMenu === 'identities') loadIdentities();
    else if (activeMenu === 'reserved') loadReservedUsernames();
    else if (activeMenu === 'dashboard') loadOverviewRealStats();
  }, [activeMenu]);

  // Sidebar Menu Button Component
  const MenuButton = ({ id, icon: Icon, label }) => {
    const isActive = activeMenu === id;
    return (
      <button
        onClick={() => {
          setActiveMenu(id);
          setIsMobileMenuOpen(false);
        }}
        className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200 text-sm font-semibold cursor-pointer text-left
          ${isActive 
            ? 'bg-[#3A125E] text-white shadow-md shadow-purple-900/20 translate-x-1' 
            : 'text-gray-600 hover:bg-purple-50/60 hover:text-[#3A125E]'}`}
      >
        <Icon size={18} className={isActive ? 'text-[#00FFFF]' : 'text-gray-400 group-hover:text-[#3A125E]'} />
        <span className="truncate">{label}</span>
      </button>
    );
  };

  return (
    <div className="w-full h-screen bg-gray-50 flex flex-col md:flex-row overflow-hidden font-sans text-gray-800">
      
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between bg-white border-b border-gray-200 px-4 py-3 shrink-0 z-40">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
            className="p-2 -ml-1 text-gray-700 hover:bg-gray-100 rounded-lg"
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="text-[#3A125E]" size={22} />
            <h1 className="font-black text-base text-[#3A125E] tracking-tight">Seenly DevPanel</h1>
          </div>
        </div>
        <button 
          onClick={() => { window.location.href = '/'; }}
          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg flex items-center gap-1"
        >
          <ArrowLeft size={14} /> Feed
        </button>
      </div>

      {/* Mobile Horizontal Quick Navigation */}
      <div className="md:hidden flex overflow-x-auto px-3 py-2.5 gap-2 hide-scrollbar bg-white border-b border-gray-200 shrink-0 z-30">
        {[
          { id: 'dashboard', label: 'Overview' },
          { id: 'analytics_global', label: '🌐 Real Traffic' },
          { id: 'reel', label: '🎬 Reels' },
          { id: 'post', label: '📸 Posts' },
          { id: 'music', label: '🎵 Music' },
          { id: 'users', label: '👥 Users' },
          { id: 'settings', label: '⚙️ Settings' },
          { id: 'identities', label: 'Identities' },
          { id: 'telemetry', label: 'Telemetry' },
          { id: 'reserved', label: 'Reserved' },
          { id: 'ids', label: 'IDs' },
          { id: 'magic', label: '✨ Magic' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveMenu(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-full whitespace-nowrap transition-all ${
              activeMenu === tab.id 
                ? 'bg-[#3A125E] text-white shadow-xs' 
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Desktop Left Sidebar (STATIONARY / FIXED & NEVER SCROLLS WITH PAGE) */}
      <aside className={`fixed md:static inset-y-0 left-0 w-72 bg-white border-r border-gray-200 h-screen shrink-0 z-50 md:z-30 flex flex-col justify-between transform transition-transform duration-300 ease-in-out ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        
        {/* Sidebar Header */}
        <div>
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#3A125E] to-[#9B51E0] flex items-center justify-center text-[#00FFFF] shadow-md shadow-purple-900/20">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h1 className="font-black text-lg text-gray-900 tracking-tight">Seenly DevPanel</h1>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Root Developer Console</p>
              </div>
            </div>
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>

          {/* Sidebar Menu Items */}
          <div className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-160px)] custom-scrollbar">
            <MenuButton id="dashboard" icon={LayoutDashboard} label="Overview & Live Stats" />
            <MenuButton id="analytics_global" icon={Globe} label="Global Traffic (100% Real)" />
            
            <div className="pt-4 pb-1.5 px-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Publishing Studio</div>
            <MenuButton id="reel" icon={Video} label="Video Stories (Reels)" />
            <MenuButton id="post" icon={ImageIcon} label="Image Posts" />
            <MenuButton id="music" icon={Music} label="Music Library & Pins" />

            <div className="pt-4 pb-1.5 px-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Platform Core</div>
            <MenuButton id="users" icon={Users} label="User Management" />
            <MenuButton id="identities" icon={ShieldCheck} label="Manage Identities" />
            <MenuButton id="reserved" icon={Key} label="Reserved Usernames" />
            <MenuButton id="settings" icon={Settings} label="Platform Settings" />
            <MenuButton id="ids" icon={Database} label="Database IDs" />

            <div className="pt-4 pb-1.5 px-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Telemetry & Sandbox</div>
            <MenuButton id="telemetry" icon={Activity} label="Live Telemetry Stream" />
            <MenuButton id="magic" icon={Wand2} label="Magic Injector (CSS/JS)" />
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/70">
          <button 
            onClick={() => { window.location.href = '/'; }}
            className="w-full py-2.5 px-4 bg-white hover:bg-gray-100 text-[#3A125E] font-bold text-xs rounded-xl border border-gray-200 transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <ArrowLeft size={16} /> Back to Seenly Feed
          </button>
        </div>
      </aside>

      {/* Mobile Backdrop Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-xs"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Right Content Area (INDEPENDENT SMOOTH SCROLLING) */}
      <main className="flex-1 h-screen overflow-y-auto bg-gray-50/70 p-4 md:p-8 custom-scrollbar">
        
        {/* ============================================================ */}
        {/* 1. OVERVIEW & LIVE DASHBOARD TAB (100% REAL DATA)            */}
        {/* ============================================================ */}
        {activeMenu === 'dashboard' && (
          <div className="space-y-6 animate-in fade-in duration-300 max-w-6xl mx-auto">
            
            {/* Top Banner */}
            <div className="bg-gradient-to-r from-[#3A125E] via-[#2d0e49] to-[#1a072b] p-6 rounded-3xl text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 bg-emerald-500 text-black text-[10px] font-black uppercase rounded-full">Live Production</span>
                  <span className="text-xs text-purple-200 font-semibold">Database Latency: {realStats.dbLatency}</span>
                </div>
                <h2 className="text-2xl font-black tracking-tight">Seenly Platform Overview</h2>
                <p className="text-sm text-purple-200 mt-1 max-w-xl">100% Real Synchronized platform statistics, content counts, active realtime sockets, and core developer tools.</p>
              </div>

              <div className="flex items-center gap-2.5 relative z-10">
                <button 
                  onClick={loadOverviewRealStats}
                  className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl backdrop-blur-xs transition-all active:scale-95 cursor-pointer"
                  title="Refresh Live Data"
                >
                  <RefreshCw size={18} className={realStats.isLoading ? "animate-spin" : ""} />
                </button>
                <button 
                  onClick={() => setActiveMenu('reel')}
                  className="px-4 py-2.5 bg-[#00FFFF] hover:bg-white text-black font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  + Upload Reel
                </button>
                <button 
                  onClick={() => setActiveMenu('post')}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl backdrop-blur-xs transition-all active:scale-95 cursor-pointer"
                >
                  + Upload Post
                </button>
              </div>
            </div>

            {/* 100% Real Live Stats Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Real Users */}
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Total Real Users</p>
                  <h3 className="text-3xl font-black text-gray-900 mt-1">
                    {realStats.isLoading ? '...' : realStats.usersCount.toLocaleString()}
                  </h3>
                  <p className="text-[11px] text-emerald-600 font-semibold mt-1">✓ Supabase Database</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Users size={24} />
                </div>
              </div>

              {/* Published Reels */}
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Published Reels</p>
                  <h3 className="text-3xl font-black text-gray-900 mt-1">
                    {realStats.isLoading ? '...' : realStats.reelsCount.toLocaleString()}
                  </h3>
                  <p className="text-[11px] text-pink-600 font-semibold mt-1">✓ Video Stories</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                  <Video size={24} />
                </div>
              </div>

              {/* Published Posts */}
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Image Posts</p>
                  <h3 className="text-3xl font-black text-gray-900 mt-1">
                    {realStats.isLoading ? '...' : realStats.postsCount.toLocaleString()}
                  </h3>
                  <p className="text-[11px] text-purple-600 font-semibold mt-1">✓ Feed Articles</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <ImageIcon size={24} />
                </div>
              </div>

              {/* Live Online Sockets */}
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Live Online Sockets</p>
                  <h3 className="text-3xl font-black text-emerald-600 mt-1">
                    {realStats.onlineCount}
                  </h3>
                  <p className="text-[11px] text-emerald-600 font-semibold mt-1">⚡ Realtime WebSockets</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Radio size={24} className="animate-pulse" />
                </div>
              </div>

            </div>

            {/* Algorithm Memory Tracker & Real-Time Engine */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AlgorithmTracker adminId={localStorage.getItem('adminId')} />
              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Activity className="text-[#3A125E]" size={20} />
                    <h3 className="text-base font-black text-gray-900">Music Library & Pin Ranks</h3>
                  </div>
                  <p className="text-xs text-gray-500 mb-4">Manage audio tracks available inside the Camera Studio and configure custom ranking weights.</p>
                  <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4">
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase">Total Tracks</p>
                      <p className="text-2xl font-black text-gray-900">{realStats.musicCount}</p>
                    </div>
                    <div className="h-8 w-px bg-gray-200"></div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase">Audio Engine</p>
                      <p className="text-sm font-bold text-emerald-600">Active High-Bitrate</p>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveMenu('music')}
                  className="w-full py-2.5 bg-[#3A125E] hover:bg-[#270c3f] text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Music size={14} /> Open Music Studio & Ranking Manager
                </button>
              </div>
            </div>

            {/* Central Hashtag Manager */}
            <HashtagManager />

            {/* Delete Developer Data Card */}
            <div className="bg-red-50 p-6 rounded-2xl border border-red-100 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-red-900">Clean Up Developer Data</h3>
                <p className="text-xs text-red-700 mt-1 max-w-lg">Delete all posts, reels, and custom seeds created under your current developer identity in a single click.</p>
              </div>
              <button 
                onClick={handleDeleteDeveloperIdentity}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-2 shrink-0 cursor-pointer shadow-xs"
              >
                <Trash2 size={16} /> Delete My ID & Data
              </button>
            </div>

          </div>
        )}

        {/* ============================================================ */}
        {/* 2. GLOBAL TRAFFIC & GEO INTELLIGENCE (100% REAL DATA)        */}
        {/* ============================================================ */}
        {activeMenu === 'analytics_global' && (
          <div className="max-w-6xl mx-auto">
            <GlobalAnalyticsDashboard />
          </div>
        )}

        {/* ============================================================ */}
        {/* 3. REEL (VIDEO STORY) UPLOAD TAB                             */}
        {/* ============================================================ */}
        {activeMenu === 'reel' && (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
            
            {/* Common Author Identity Selector */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <User size={16} className="text-[#3A125E]" /> Author Identity
              </h3>
              <div className="flex flex-wrap gap-2">
                {['official', 'developer', 'anonymous', 'male', 'female'].map((type) => (
                  <button 
                    key={type}
                    onClick={() => setUploaderType(type)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                      uploaderType === type 
                        ? 'bg-[#3A125E] text-white shadow-xs' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              {uploaderType !== 'official' && (
                <div className="mt-4">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Custom Display Name</label>
                  <input 
                    type="text" 
                    placeholder="E.g., John Doe" 
                    value={uploaderName} 
                    onChange={(e) => setUploaderName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" 
                  />
                </div>
              )}
            </div>

            {/* Reel Form */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Video Caption</label>
                    <textarea 
                      placeholder="Write an engaging caption for this video story..." 
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all min-h-[140px] resize-none" 
                      value={reelCaption} 
                      onChange={e=>setReelCaption(e.target.value)}
                    ></textarea>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">External Video URL (Optional)</label>
                    <input 
                      type="text" 
                      placeholder="https://example.com/video.mp4" 
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" 
                      value={reelVideoUrlInput} 
                      onChange={e=>setReelVideoUrlInput(e.target.value)} 
                    />
                  </div>
                </div>
                
                {/* 9:16 Video Preview Card */}
                <div className="w-full md:w-64 shrink-0 flex flex-col gap-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Media File (9:16)</label>
                  <div className="w-full aspect-[9/16] bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#3A125E] hover:bg-purple-50/40 transition-colors flex items-center justify-center relative overflow-hidden group">
                    {reelVideoPreview ? (
                      <>
                        <video src={reelVideoPreview} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button onClick={()=>{setReelVideoFile(null); setReelVideoPreview('')}} className="w-10 h-10 bg-white/20 backdrop-blur-xs rounded-full flex items-center justify-center text-white hover:bg-red-500 transition-colors">
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center gap-3 text-gray-400 w-full h-full justify-center p-6 text-center">
                        <div className="w-12 h-12 rounded-full bg-white shadow-xs flex items-center justify-center text-[#3A125E]">
                          <UploadCloud size={24} />
                        </div>
                        <span className="font-bold text-sm text-gray-700">Click to upload video</span>
                        <span className="text-xs text-gray-400">MP4, WebM (Max 50MB)</span>
                        <input type="file" accept="video/*" className="hidden" onChange={(e)=>{
                          if(e.target.files[0]) {
                            setReelVideoFile(e.target.files[0]);
                            setReelVideoPreview(URL.createObjectURL(e.target.files[0]));
                          }
                        }} />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {isUploading && (
                <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex justify-between text-xs font-bold text-gray-600 mb-2">
                    <span className="flex items-center gap-2"><UploadCloud size={14} className="animate-pulse text-[#3A125E]" /> Uploading to R2 Edge...</span>
                    <span>{uploadStatusText}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div className="bg-[#3A125E] h-full transition-all duration-300" style={{width: `${uploadProgress}%`}}></div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button 
                  onClick={handleCreateReel} 
                  disabled={isUploading || (!reelVideoFile && !reelVideoUrlInput)} 
                  className="px-8 py-3.5 bg-[#3A125E] hover:bg-[#250b3d] text-white font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-md cursor-pointer active:scale-95"
                >
                  <CheckCircle2 size={18} /> {isUploading ? 'Publishing...' : 'Publish Video Story'}
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ============================================================ */}
        {/* 4. IMAGE POST UPLOAD TAB                                     */}
        {/* ============================================================ */}
        {activeMenu === 'post' && (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
            
            {/* Common Author Identity Selector */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <User size={16} className="text-[#3A125E]" /> Author Identity
              </h3>
              <div className="flex flex-wrap gap-2">
                {['official', 'developer', 'anonymous', 'male', 'female'].map((type) => (
                  <button 
                    key={type}
                    onClick={() => setUploaderType(type)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                      uploaderType === type 
                        ? 'bg-[#3A125E] text-white shadow-xs' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              {uploaderType !== 'official' && (
                <div className="mt-4">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Custom Display Name</label>
                  <input 
                    type="text" 
                    placeholder="E.g., John Doe" 
                    value={uploaderName} 
                    onChange={(e) => setUploaderName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" 
                  />
                </div>
              )}
            </div>

            {/* Post Form */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Post Content & Caption</label>
                    <textarea 
                      placeholder="Write what's on your mind..." 
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all min-h-[160px] resize-none" 
                      value={postContent} 
                      onChange={e=>setPostContent(e.target.value)}
                    ></textarea>
                  </div>
                </div>
                
                {/* 1:1 Image Preview Card */}
                <div className="w-full md:w-64 shrink-0 flex flex-col gap-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Image File</label>
                  <div className="w-full aspect-square bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#3A125E] hover:bg-purple-50/40 transition-colors flex items-center justify-center relative overflow-hidden group">
                    {postCoverPreview ? (
                      <>
                        <img src={postCoverPreview} className="w-full h-full object-cover" alt="Preview" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button onClick={()=>{setPostCover(null); setPostCoverPreview('')}} className="w-10 h-10 bg-white/20 backdrop-blur-xs rounded-full flex items-center justify-center text-white hover:bg-red-500 transition-colors">
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center gap-3 text-gray-400 w-full h-full justify-center p-6 text-center">
                        <div className="w-12 h-12 rounded-full bg-white shadow-xs flex items-center justify-center text-[#3A125E]">
                          <ImageIcon size={24} />
                        </div>
                        <span className="font-bold text-sm text-gray-700">Upload Image</span>
                        <span className="text-xs text-gray-400">JPG, PNG (Max 10MB)</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e)=>{
                          if(e.target.files[0]) {
                            setPostCover(e.target.files[0]);
                            setPostCoverPreview(URL.createObjectURL(e.target.files[0]));
                          }
                        }} />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {isUploading && (
                <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex justify-between text-xs font-bold text-gray-600 mb-2">
                    <span className="flex items-center gap-2"><UploadCloud size={14} className="animate-pulse text-[#3A125E]" /> Uploading Media...</span>
                    <span>{uploadStatusText}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div className="bg-[#3A125E] h-full transition-all duration-300" style={{width: `${uploadProgress}%`}}></div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button 
                  onClick={handleCreatePost} 
                  disabled={isUploading || !postCover} 
                  className="px-8 py-3.5 bg-[#3A125E] hover:bg-[#250b3d] text-white font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-md cursor-pointer active:scale-95"
                >
                  <CheckCircle2 size={18} /> {isUploading ? 'Publishing...' : 'Publish Image Post'}
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ============================================================ */}
        {/* 5. MUSIC LIBRARY & TRENDING PINS TAB                         */}
        {/* ============================================================ */}
        {activeMenu === 'music' && (
          <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-300">
            
            {/* Add Music Form */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row gap-6">
              <div className="w-full md:w-32 shrink-0">
                <div className="w-32 h-32 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#3A125E] transition-colors flex items-center justify-center relative overflow-hidden group">
                  {musicCover ? (
                    <>
                      <img src={URL.createObjectURL(musicCover)} className="w-full h-full object-cover" alt="Cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button onClick={()=>{setMusicCover(null);}} className="w-8 h-8 bg-white/20 backdrop-blur-xs rounded-full flex items-center justify-center text-white hover:bg-red-500 transition-colors">
                          <X size={16} />
                        </button>
                      </div>
                    </>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center gap-2 text-gray-400 w-full h-full justify-center p-2 text-center">
                      <ImageIcon size={20} className="text-[#3A125E]" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Cover Art</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e)=>{ if(e.target.files[0]) setMusicCover(e.target.files[0]); }} />
                    </label>
                  )}
                </div>
              </div>

              <div className="flex-1 flex flex-col justify-center gap-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <input type="text" placeholder="Track Title *" value={musicTitle} onChange={e=>setMusicTitle(e.target.value)} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" />
                  <input type="text" placeholder="Artist Name" value={musicArtist} onChange={e=>setMusicArtist(e.target.value)} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" />
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="flex-1 bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center justify-between w-full">
                    {musicFile ? (
                      <div className="flex items-center gap-2 w-full">
                        <Music size={16} className="text-cyan-500 shrink-0" />
                        <span className="text-sm font-bold text-gray-700 truncate flex-1">{musicFile.name}</span>
                        <button onClick={()=>setMusicFile(null)} className="text-red-500 hover:bg-red-50 p-1 rounded-md transition-colors"><X size={16}/></button>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex items-center gap-2 w-full text-gray-500 hover:text-[#3A125E] transition-colors">
                        <UploadCloud size={16} />
                        <span className="text-sm font-bold flex-1">Select Audio File (.mp3) *</span>
                        <input type="file" accept="audio/*" className="hidden" onChange={(e)=>{ if(e.target.files[0]) setMusicFile(e.target.files[0]); }} />
                      </label>
                    )}
                  </div>
                  <button 
                    onClick={handleCreateMusic} 
                    disabled={isUploading || !musicTitle || !musicFile} 
                    className="w-full sm:w-auto px-6 py-3.5 bg-[#3A125E] hover:bg-[#250b3d] text-white font-bold rounded-xl transition-all disabled:opacity-50 shrink-0 shadow-md cursor-pointer active:scale-95"
                  >
                    {isUploading ? 'Uploading...' : 'Add to Library'}
                  </button>
                </div>
              </div>
            </div>

            {/* Tracks List & Trending Pin Ranking Manager */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Library Tracks */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden flex flex-col h-[480px]">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                  <h3 className="font-bold text-gray-800 flex items-center gap-2 text-sm">
                    <Music size={18} className="text-[#3A125E]"/> Current Library Tracks ({musicTracks.length})
                  </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
                  {musicTracks.map(track => (
                    <div key={track._id || track.id} className="flex items-center gap-3 hover:bg-purple-50/30 p-2.5 rounded-xl transition-colors border border-transparent hover:border-purple-100 group">
                      <div className="w-11 h-11 bg-gray-100 rounded-lg overflow-hidden shrink-0 border border-gray-200">
                        {track.cover_image_url ? <img src={track.cover_image_url} alt="Cover" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-400"><Music size={18}/></div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-gray-900 truncate">{track.title}</div>
                        <div className="text-[10px] font-semibold text-gray-500 truncate">{track.artist || 'Unknown Artist'}</div>
                      </div>
                      <button 
                        onClick={async () => {
                          if(window.confirm('Delete this track from the library?')) {
                            await fetch(`${GO_API_URL}/api/music/${track._id || track.id}`, { 
                              method: 'DELETE', 
                              headers: { 
                                'Authorization': `Bearer ${token}`,
                                'x-developer-secret': import.meta.env.VITE_DEVELOPER_SECRET 
                              }
                            });
                            loadMusicTracks();
                            loadOverviewRealStats();
                          }
                        }} 
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete Track"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  {musicTracks.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                      <Music size={32} className="opacity-30" />
                      <p className="text-xs font-semibold">No tracks found in database</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Trending Ranking Pins */}
              <div className="bg-white rounded-2xl border border-amber-200 shadow-xs overflow-hidden flex flex-col h-[480px]">
                <div className="p-4 border-b border-amber-100 flex items-center justify-between bg-amber-50/60">
                  <h3 className="font-bold text-amber-900 flex items-center gap-2 text-sm">
                    <Flame size={18} className="text-amber-600"/> Pinned Trending Ranks
                  </h3>
                  <span className="text-[10px] font-black bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full">
                    Strict Verification
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                  {(() => {
                    let pins = [];
                    try {
                      pins = JSON.parse(localStorage.getItem('seenly_admin_trending_pins') || '[]');
                    } catch(e) {}
                    if (!pins.length) {
                      return (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 p-6 text-center gap-2">
                          <Flame size={32} className="text-amber-300 opacity-50" />
                          <p className="text-xs font-bold text-gray-600">No Custom Trending Pins</p>
                          <p className="text-[11px] text-gray-400">Open Music Library inside Create Studio and click the Pin icon on any track to set custom ranks.</p>
                        </div>
                      );
                    }
                    return pins.sort((a, b) => a.rank - b.rank).map((pin, idx) => (
                      <div key={pin.trackId || idx} className="flex items-center gap-3 bg-amber-50/40 border border-amber-100 p-2.5 rounded-xl">
                        <span className="w-7 h-7 rounded-lg bg-amber-500 text-white font-black text-xs flex items-center justify-center shrink-0">
                          #{pin.rank || idx + 1}
                        </span>
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0 border border-amber-200">
                          {pin.cover_image_url ? <img src={pin.cover_image_url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Music size={14}/></div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-gray-900 truncate">{pin.title}</div>
                          <div className="text-[10px] text-gray-500 truncate">{pin.artist}</div>
                        </div>
                        <button 
                          onClick={() => {
                            const filtered = pins.filter(p => p.trackId !== pin.trackId);
                            localStorage.setItem('seenly_admin_trending_pins', JSON.stringify(filtered));
                            window.location.reload();
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                          title="Unpin from Trending"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ));
                  })()}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ============================================================ */}
        {/* 6. USER MANAGEMENT TAB                                       */}
        {/* ============================================================ */}
        {activeMenu === 'users' && (
          <div className="max-w-6xl mx-auto">
            <DeveloperUserManagement token={token} />
          </div>
        )}

        {/* ============================================================ */}
        {/* 7. IDENTITIES MANAGEMENT TAB                                 */}
        {/* ============================================================ */}
        {activeMenu === 'identities' && (
          <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden animate-in fade-in duration-300">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex items-center gap-3">
              <Users size={24} className="text-[#3A125E]" />
              <div>
                <h3 className="text-lg font-black text-gray-900 tracking-tight">Manage Custom Identities</h3>
                <p className="text-xs text-gray-500 font-semibold">Delete content or assign official verification badges</p>
              </div>
            </div>
            
            <div className="p-6">
              {isLoadingIdentities ? (
                <div className="flex justify-center p-8 text-[#3A125E] animate-pulse font-bold">Loading identities...</div>
              ) : (
                <div className="space-y-3">
                  {customIdentities.map(identity => (
                    <div key={identity.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-gray-50 border border-gray-200 rounded-2xl">
                      <div className="flex items-center gap-4">
                        <img src={identity.avatar} alt="avatar" className="w-12 h-12 rounded-full border border-gray-300" onError={(e) => { e.target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${identity.name}` }} />
                        <div>
                          <h4 className="font-bold text-gray-900">{identity.name}</h4>
                          <p className="text-xs text-gray-500 font-mono">{identity.id}</p>
                          <div className="flex gap-3 mt-1 text-[10px] font-bold text-[#3A125E]">
                            <span>{identity.postsCount} Posts</span>
                            <span>{identity.reelsCount} Reels</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-xs">
                          <span className="text-[10px] font-bold text-gray-500 uppercase">Badge:</span>
                          <select 
                            className="text-xs font-bold text-gray-800 bg-transparent border-none outline-none cursor-pointer"
                            value={identity.badge_type || ''}
                            onChange={async (e) => {
                              const newType = e.target.value;
                              setCustomIdentities(prev => prev.map(idItem => 
                                idItem.id === identity.id ? { ...idItem, badge_type: newType, is_verified: !!newType } : idItem
                              ));
                              try {
                                await fetch(`${API_URL}/api/admins/${identity.id}`, {
                                  method: 'PUT',
                                  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
                                  body: JSON.stringify({ badge_type: newType || '', is_verified: !!newType, author_is_verified: !!newType })
                                }).catch(() => {});
                                setTimeout(loadIdentities, 500); 
                              } catch (err) {
                                console.error(err);
                              }
                            }}
                          >
                            <option value="">None</option>
                            <option value="blue">Blue (Standard)</option>
                            <option value="gold">Gold (Premium)</option>
                            <option value="gray">Gray (Gov)</option>
                            <option value="green">Green (Eco)</option>
                            <option value="official">Red Ribbon (Official)</option>
                          </select>
                        </div>
                        
                        <button 
                          onClick={() => handleDeleteSpecificIdentity(identity.id)}
                          className="px-4 py-2 bg-red-100 hover:bg-red-600 text-red-600 hover:text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 size={14} /> Delete Identity Content
                        </button>
                      </div>
                    </div>
                  ))}
                  {customIdentities.length === 0 && (
                    <div className="text-center p-8 text-gray-500 font-medium">No identities found.</div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 8. RESERVED USERNAMES TAB                                    */}
        {/* ============================================================ */}
        {activeMenu === 'reserved' && (
          <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-xs p-6 animate-in fade-in duration-300">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Reserved Usernames</h3>
            <form onSubmit={handleAddReservedUsername} className="flex gap-3 mb-8">
              <input
                type="text"
                placeholder="Enter VIP username to reserve (e.g. official, admin, verified)"
                className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#3A125E] focus:outline-none transition-all text-sm font-medium"
                value={newReservedUsername}
                onChange={(e) => setNewReservedUsername(e.target.value)}
              />
              <button 
                type="submit"
                className="px-6 py-3 bg-[#3A125E] hover:bg-[#250b3d] text-white font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Key size={18} /> Reserve
              </button>
            </form>

            <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-100 text-gray-600">
                  <tr>
                    <th className="px-6 py-3.5 font-bold text-xs uppercase">Username</th>
                    <th className="px-6 py-3.5 font-bold text-xs uppercase">Reserved By</th>
                    <th className="px-6 py-3.5 font-bold text-xs uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {reservedUsernames.map((u) => (
                    <tr key={u._id || u.id} className="hover:bg-white transition-colors">
                      <td className="px-6 py-3.5 font-bold text-gray-900">@{u.username}</td>
                      <td className="px-6 py-3.5 text-gray-500 text-xs">{u.reserved_by}</td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          onClick={() => handleDeleteReservedUsername(u._id || u.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {reservedUsernames.length === 0 && (
                    <tr>
                      <td colSpan="3" className="px-6 py-8 text-center text-gray-500 text-xs">
                        No reserved usernames found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 9. PLATFORM CONFIGURATION / SETTINGS TAB                    */}
        {/* ============================================================ */}
        {activeMenu === 'settings' && (
          <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden animate-in fade-in duration-300">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex items-center gap-3">
              <Settings size={24} className="text-[#3A125E]" />
              <div>
                <h3 className="text-lg font-black text-gray-900 tracking-tight">Platform Configuration</h3>
                <p className="text-xs text-gray-500 font-semibold">Manage core algorithms and feature toggles</p>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              
              {/* Trending Algorithm Config */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <TrendingUp size={16} className="text-cyan-500" /> Trending Algorithm
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <label className="text-xs font-bold text-gray-700 block mb-1">Max Trending Clips Limit</label>
                    <p className="text-[11px] text-gray-500 mb-3">Number of clips shown in trending row.</p>
                    <input 
                      type="number" 
                      min="1" max="100"
                      value={trendingLimit} 
                      onChange={(e) => setTrendingLimit(Number(e.target.value))}
                      className="w-full bg-white border border-gray-300 rounded-lg p-2.5 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" 
                    />
                  </div>

                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <label className="text-xs font-bold text-gray-700 block mb-1">Time Window (Hours)</label>
                    <p className="text-[11px] text-gray-500 mb-3">Clips older than this threshold won't trend.</p>
                    <input 
                      type="number" 
                      min="1" max="720"
                      value={trendingHours} 
                      onChange={(e) => setTrendingHours(Number(e.target.value))}
                      className="w-full bg-white border border-gray-300 rounded-lg p-2.5 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" 
                    />
                  </div>
                </div>
              </div>

              <hr className="border-gray-100" />
              
              {/* Feature Toggles */}
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <PlayCircle size={16} className="text-purple-500" /> Feature Toggles
                </h4>
                
                <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-xl p-4 mb-3">
                  <div>
                    <label className="text-sm font-bold text-gray-900 block">Enable PYQ AI Assistant</label>
                    <p className="text-xs text-gray-500 mt-0.5">Shows the floating PYQ button globally on the screen.</p>
                  </div>
                  <button
                    onClick={() => {
                      const newVal = !showPyqBubble;
                      setShowPyqBubble(newVal);
                      localStorage.setItem('SHOW_PYQ_BUBBLE', String(newVal));
                      window.dispatchEvent(new Event('pyqSettingsUpdated'));
                    }}
                    className={`w-12 h-6.5 rounded-full relative transition-colors shadow-inner cursor-pointer ${showPyqBubble ? 'bg-[#3A125E]' : 'bg-gray-300'}`}
                  >
                    <div className={`w-4.5 h-4.5 rounded-full bg-white absolute top-1 shadow-xs transition-transform ${showPyqBubble ? 'translate-x-6.5' : 'translate-x-1'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-xl p-4">
                  <div>
                    <label className="text-sm font-bold text-gray-900 block">Enable Ambient Smoke Theme</label>
                    <p className="text-xs text-gray-500 mt-0.5">Shows colorful ambient smoke animation in clip cards.</p>
                  </div>
                  <button
                    onClick={() => {
                      const newVal = !enableSmokeTheme;
                      setEnableSmokeTheme(newVal);
                      localStorage.setItem('ENABLE_SMOKE_THEME', String(newVal));
                      window.dispatchEvent(new Event('smokeThemeUpdated'));
                    }}
                    className={`w-12 h-6.5 rounded-full relative transition-colors shadow-inner cursor-pointer ${enableSmokeTheme ? 'bg-[#3A125E]' : 'bg-gray-300'}`}
                  >
                    <div className={`w-4.5 h-4.5 rounded-full bg-white absolute top-1 shadow-xs transition-transform ${enableSmokeTheme ? 'translate-x-6.5' : 'translate-x-1'}`} />
                  </button>
                </div>
              </div>

            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button 
                onClick={handleSaveSettings}
                className="px-6 py-2.5 bg-[#3A125E] hover:bg-[#250b3d] text-white font-bold text-xs rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Save size={16} /> Save Configuration
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 10. DATABASE IDS TAB                                         */}
        {/* ============================================================ */}
        {activeMenu === 'ids' && (
          <div className="max-w-4xl mx-auto">
            <DeveloperIDList token={token} />
          </div>
        )}

        {/* ============================================================ */}
        {/* 11. LIVE TELEMETRY TAB                                       */}
        {/* ============================================================ */}
        {activeMenu === 'telemetry' && (
          <div className="max-w-5xl mx-auto">
            <SystemMonitor />
          </div>
        )}

        {/* ============================================================ */}
        {/* 12. ADVANCED MAGIC SYSTEM TAB                                */}
        {/* ============================================================ */}
        {activeMenu === 'magic' && (
          <div className="max-w-4xl mx-auto bg-[#0D1117] rounded-2xl border border-gray-800 shadow-xl overflow-hidden animate-in fade-in duration-300">
            <div className="p-6 border-b border-gray-800 bg-[#161B22] flex items-center gap-3">
              <Wand2 size={24} className="text-[#00FFFF]" />
              <div>
                <h3 className="text-lg font-black text-white tracking-tight">Advanced Magic System</h3>
                <p className="text-xs text-gray-400 font-semibold">Force inject CSS or execute runtime pipeline JS globally</p>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              
              {/* CSS Injector */}
              <div>
                <h4 className="text-xs font-bold text-[#00FFFF] uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Code size={16} /> Dynamic CSS Injector
                </h4>
                <textarea 
                  value={magicCss}
                  onChange={(e) => setMagicCss(e.target.value)}
                  placeholder=".class { color: red !important; }"
                  className="w-full h-28 bg-[#010409] text-green-400 font-mono text-xs border border-gray-700 rounded-xl p-4 focus:outline-none focus:border-[#00FFFF] transition-colors"
                />
                <div className="mt-2 flex justify-end">
                  <button 
                    onClick={() => {
                      let styleEl = document.getElementById('magic-css-injector');
                      if (!styleEl) {
                        styleEl = document.createElement('style');
                        styleEl.id = 'magic-css-injector';
                        document.head.appendChild(styleEl);
                      }
                      styleEl.innerHTML = magicCss;
                      setMagicOutput((prev) => prev + `\n[CSS INJECTED]: Successfully applied ${magicCss.length} bytes of CSS.`);
                    }}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Inject CSS
                  </button>
                </div>
              </div>

              <hr className="border-gray-800" />
              
              {/* JS Pipeline */}
              <div>
                <h4 className="text-xs font-bold text-[#00FFFF] uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Terminal size={16} /> Runtime JS Pipeline
                </h4>
                <textarea 
                  value={magicJs}
                  onChange={(e) => setMagicJs(e.target.value)}
                  placeholder="console.log('Force connect...');"
                  className="w-full h-28 bg-[#010409] text-blue-400 font-mono text-xs border border-gray-700 rounded-xl p-4 focus:outline-none focus:border-[#00FFFF] transition-colors"
                />
                <div className="mt-2 flex justify-end">
                  <button 
                    onClick={() => {
                      try {
                        const runFn = new Function(magicJs);
                        const result = runFn();
                        setMagicOutput((prev) => prev + `\n> ${magicJs}\n<- ${String(result)}`);
                      } catch (err) {
                        setMagicOutput((prev) => prev + `\n> ${magicJs}\n[ERROR]: ${err.message}`);
                      }
                    }}
                    className="px-4 py-2 bg-[#3A125E] hover:bg-[#9B51E0] text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Execute Pipeline
                  </button>
                </div>
              </div>
              
              {/* Console Output */}
              <div className="bg-[#010409] border border-gray-800 rounded-xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Console Output</span>
                  <button onClick={() => setMagicOutput('')} className="text-xs text-gray-500 hover:text-white transition-colors">Clear</button>
                </div>
                <pre className="text-xs text-gray-300 font-mono whitespace-pre-wrap min-h-[50px] max-h-[140px] overflow-y-auto">
                  {magicOutput || 'System ready.'}
                </pre>
              </div>
              
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
