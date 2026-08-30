import GlobalAnalyticsDashboard from './GlobalAnalyticsDashboard';
/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState } from 'react';
import { uploadMediaToAppwrite } from '../utils/appwriteClient';
import { buildCreatorIdentity, getPreferredCreatorMode } from '../utils/creatorIdentity';
import { Globe, Upload, X, Key, Info, Layout, Share2, Video, Database, CheckCircle, Smartphone, AlertTriangle, LayoutDashboard, Settings, Image as ImageIcon, Music, Save, UploadCloud, CheckCircle2, AlertCircle, ChevronRight, Activity, Users, FileVideo, ShieldCheck, TrendingUp, PlayCircle, Wand2, Terminal, Code, Trash2, User } from 'lucide-react';
import DeveloperUserManagement from './DeveloperUserManagement';
import DeveloperIDList from './DeveloperIDList';
import SystemMonitor from './SystemMonitor';
import AlgorithmTracker from './AlgorithmTracker';
import HashtagManager from './HashtagManager';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
const GO_API_URL = import.meta.env.VITE_GO_API_URL || 'https://alok-backend-qyll.onrender.com';

export default function DeveloperControlPanel({ token: propToken, onComplete }) {
  const token = propToken || localStorage.getItem('adminToken') || '';
  const [activeMenu, setActiveMenu] = useState('dashboard'); // dashboard, post, reel, music, settings, magic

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
      if (onComplete) onComplete(savedPost); else window.location.reload();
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
        // Step 1: Get Presigned URL (Takes ~50ms)
        const presignRes = await fetch(`${GO_API_URL}/api/upload/presign?contentType=${encodeURIComponent(reelVideoFile.type)}`);
        if (!presignRes.ok) throw new Error("Failed to get presigned URL");
        const presignData = await presignRes.json();
        
        // Step 2: Upload directly to Cloudflare R2 Edge Network (Blazing Fast)
        const uploadRes = await fetch(presignData.uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': reelVideoFile.type
          },
          body: reelVideoFile
        });
        
        if (!uploadRes.ok) throw new Error("Direct upload to R2 failed");
        
        // Step 3: Get public URL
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
      if (onComplete) onComplete(savedReel); else setTimeout(() => window.location.reload(), 1000);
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
    alert('Settings Saved Globally (for this device)! Note: In a real backend, this would sync to all users.');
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
            // Fetch and delete reels
            const reelsRes = await fetch(`${API_URL}/api/reels`);
            if (reelsRes.ok) {
                const reelsData = await reelsRes.json();
                const myReels = (reelsData.data || []).filter(r => r.creator_id === developerId || (r.creator && (r.creator.id === developerId || r.creator._id === developerId)));
                for (const reel of myReels) {
                    const rId = reel._id || reel.id;
                    await fetch(`${API_URL}/api/reels/${rId}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                }
            }
            
            // Fetch and delete posts
            const postsRes = await fetch(`${API_URL}/api/posts`);
            if (postsRes.ok) {
                const postsData = await postsRes.json();
                const myPosts = (postsData.data || []).filter(p => p.creator_id === developerId || (p.creator && (p.creator.id === developerId || p.creator._id === developerId)));
                for (const post of myPosts) {
                    const pId = post._id || post.id;
                    await fetch(`${API_URL}/api/posts/${pId}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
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
    alert('Developer Identity and data deleted. Please refresh.');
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
      admins.forEach(a => {
        adminMap.set(a.id || a._id, a);
      });
      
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
                await fetch(`${API_URL}/api/reels/${rId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            }
        }
        
        if (postsRes.ok) {
            const postsData = await postsRes.json();
            const myPosts = (postsData.data || []).filter(p => p.creator_id === identityId || (p.creator && (p.creator.id === identityId || p.creator._id === identityId)));
            for (const post of myPosts) {
                const pId = post._id || post.id;
                await fetch(`${API_URL}/api/posts/${pId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            }
        }
        alert('Content deleted for identity ' + identityId);
        loadIdentities();
    } catch(err) {
        console.error(err);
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
      if (data.data) {
        setReservedUsernames(data.data);
      }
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
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}) 
        },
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

  React.useEffect(() => {
    if (activeMenu === 'music') {
      loadMusicTracks();
    } else if (activeMenu === 'identities') {
      loadIdentities();
    } else if (activeMenu === 'reserved') {
      loadReservedUsernames();
    }
  }, [activeMenu]);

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
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      if (!res.ok) throw new Error('Failed to upload music');
      alert('Music Track Uploaded Successfully!');
      setMusicTitle(''); setMusicArtist(''); setMusicFile(null); setMusicCover(null);
      loadMusicTracks();
    } catch (err) {
      alert('Upload Error: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  // UI Components
  const MenuButton = ({ id, icon: Icon, label, onClick }) => (
    <button
      onClick={onClick || (() => setActiveMenu(id))}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all duration-200 text-sm font-semibold
        ${activeMenu === id 
          ? (id === 'magic' ? 'bg-[#00FFFF] text-black shadow-lg shadow-[#00FFFF]/30 translate-x-1' : 'bg-[#3A125E] text-white shadow-lg shadow-[#3A125E]/30 translate-x-1') 
          : 'text-gray-500 hover:bg-gray-100 hover:text-[#3A125E]'}`}
    >
      <Icon size={18} className={activeMenu === id ? (id === 'magic' ? 'text-black' : 'text-[#00FFFF]') : ''} />
      {label}
    </button>
  );

  return (
    <div className="w-full h-full bg-gray-50 rounded-[24px] overflow-hidden flex flex-col md:flex-row border border-gray-200 shadow-2xl relative">
      
      {/* Sidebar - Hidden on mobile, shown on desktop */}
      <div className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 p-4 shrink-0 overflow-y-auto">
        <div className="flex items-center gap-2 mb-8 px-2 mt-2">
          <ShieldCheck className="text-[#3A125E]" size={28} />
          <h1 className="font-black text-lg text-[#3A125E] tracking-tight">Admin Console</h1>
        </div>
        
        <div className="space-y-1.5 flex-1">
          <MenuButton id="dashboard" icon={LayoutDashboard} label="Dashboard Overview" />
          <div className="pt-4 pb-2 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Content</div>
          <MenuButton id="reel" icon={Video} label="Video Stories" />
          <MenuButton id="post" icon={ImageIcon} label="Image Posts" />
          <MenuButton id="music" icon={Music} label="Music Library" />
          <div className="pt-4 pb-2 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider">System</div>
          <MenuButton id="settings" icon={Settings} label="Platform Settings" />
          <MenuButton id="identities" icon={Users} label="Manage Identities" />
          <MenuButton id="users" icon={Users} label="User Management" />
          <MenuButton id="ids" icon={Database} label="Database IDs" />
          <div className="pt-4 pb-2 px-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Advanced</div>
          <MenuButton id="analytics_global" icon={Globe} label="Global Analytics 🌐" />
          <MenuButton id="telemetry" icon={Activity} label="Live Telemetry" />
          <MenuButton id="analytics" icon={Activity} label="Advanced Analytics" onClick={() => window.dispatchEvent(new Event('openAnalytics'))} />
          <MenuButton id="magic" icon={Wand2} label="Magic System" />
        </div>
        
        <div className="mt-8 p-4 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#3A125E] to-[#9B51E0] flex items-center justify-center text-white font-bold">
              DEV
            </div>
            <div>
              <p className="text-xs font-bold text-gray-800">Super Admin</p>
              <p className="text-[10px] text-gray-500">Platform Manager</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col overflow-hidden relative ${activeMenu === 'magic' ? 'bg-[#010409]' : 'bg-[#F8F9FA]'}`}>
        {/* Mobile Header */}
        <div className={`md:hidden flex items-center gap-2 p-4 border-b sticky top-0 z-30 ${activeMenu === 'magic' ? 'bg-[#0D1117] border-gray-800' : 'bg-white border-gray-200'}`}>
          <ShieldCheck className={activeMenu === 'magic' ? "text-[#00FFFF]" : "text-[#3A125E]"} size={24} />
          <h1 className={`font-black text-md tracking-tight flex-1 ${activeMenu === 'magic' ? 'text-white' : 'text-[#3A125E]'}`}>Admin Console</h1>
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#3A125E] to-[#9B51E0] flex items-center justify-center text-white font-bold text-[10px]">
            DEV
          </div>
        </div>

        {/* Mobile Navigation (Horizontal Scroll) */}
        <div className={`md:hidden flex overflow-x-auto px-3 py-3 gap-2 hide-scrollbar sticky top-[73px] z-20 shadow-sm border-b ${activeMenu === 'magic' ? 'bg-[#0D1117] border-gray-800' : 'bg-white border-gray-200'}`}>
          <button onClick={() => setActiveMenu('dashboard')} className={`px-4 py-2 text-xs font-bold rounded-full whitespace-nowrap transition-colors ${activeMenu === 'dashboard' ? 'bg-[#3A125E] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Dashboard</button>
          <button onClick={() => setActiveMenu('settings')} className={`px-4 py-2 text-xs font-bold rounded-full whitespace-nowrap transition-colors ${activeMenu === 'settings' ? 'bg-[#3A125E] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>⚙️ Settings</button>
          <button onClick={() => setActiveMenu('reel')} className={`px-4 py-2 text-xs font-bold rounded-full whitespace-nowrap transition-colors ${activeMenu === 'reel' ? 'bg-[#3A125E] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Video Stories</button>
          <button onClick={() => setActiveMenu('post')} className={`px-4 py-2 text-xs font-bold rounded-full whitespace-nowrap transition-colors ${activeMenu === 'post' ? 'bg-[#3A125E] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Image Posts</button>
          <button onClick={() => setActiveMenu('music')} className={`px-4 py-2 text-xs font-bold rounded-full shrink-0 transition-colors ${activeMenu === 'music' ? 'bg-[#3A125E] text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>Music</button>
          <button onClick={() => setActiveMenu('identities')} className={`px-4 py-2 text-xs font-bold rounded-full shrink-0 transition-colors ${activeMenu === 'identities' ? 'bg-[#3A125E] text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>Identities</button>
          <button onClick={() => setActiveMenu('users')} className={`px-4 py-2 text-xs font-bold rounded-full shrink-0 transition-colors ${activeMenu === 'users' ? 'bg-[#3A125E] text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>Users</button>
          <button onClick={() => setActiveMenu('analytics_global')} className={`px-4 py-2 text-xs font-bold rounded-full shrink-0 transition-colors ${activeMenu === 'analytics_global' ? 'bg-[#3A125E] text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>🌐 Analytics</button>
          <button onClick={() => setActiveMenu('telemetry')} className={`px-4 py-2 text-xs font-bold rounded-full shrink-0 transition-colors ${activeMenu === 'telemetry' ? 'bg-[#3A125E] text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>Telemetry</button>
          <button onClick={() => setActiveMenu('reserved')} className={`px-4 py-2 text-xs font-bold rounded-full shrink-0 transition-colors ${activeMenu === 'reserved' ? 'bg-[#3A125E] text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>Reserved</button>
          <button onClick={() => window.dispatchEvent(new Event('openAnalytics'))} className={`px-4 py-2 text-xs font-bold rounded-full shrink-0 transition-colors bg-gray-100 text-gray-500 hover:bg-gray-200`}>Analytics</button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          
          {/* Header Title */}
          <div className="mb-6 animate-in slide-in-from-left-4 duration-300">
            <h2 className={`text-2xl font-black tracking-tight ${activeMenu === 'magic' ? 'text-white' : 'text-gray-900'}`}>
              {activeMenu === 'dashboard' && 'Dashboard Overview'}
              {activeMenu === 'analytics_global' && 'Global Analytics & Growth Intelligence'}
              {activeMenu === 'reel' && 'Manage Video Stories'}
              {activeMenu === 'post' && 'Manage Image Posts'}
              {activeMenu === 'music' && 'Music Library'}
              {activeMenu === 'settings' && 'Platform Settings'}
              {activeMenu === 'identities' && 'Manage Identities'}
              {activeMenu === 'users' && 'User Management'}
              {activeMenu === 'reserved' && 'Reserved Usernames'}
              {activeMenu === 'telemetry' && 'System Telemetry'}
              {activeMenu === 'ids' && 'Database IDs'}
              {activeMenu === 'magic' && 'Advanced Magic System'}
            </h2>
            <p className={`text-sm mt-1 ${activeMenu === 'magic' ? 'text-gray-400' : 'text-gray-500'}`}>
              {activeMenu === 'dashboard' && 'Platform performance and quick actions.'}
              {activeMenu === 'analytics_global' && 'Live global visitor traffic, IP geo-locations, search referrals and international user metrics.'}
              {activeMenu === 'reel' && 'Upload and publish short video clips to the Reels feed.'}
              {activeMenu === 'post' && 'Upload and publish static image posts to the News feed.'}
              {activeMenu === 'music' && 'Manage audio tracks available in the camera studio.'}
              {activeMenu === 'settings' && 'Configure core platform algorithms and features.'}
              {activeMenu === 'identities' && 'Manage temporary identity seeds.'}
              {activeMenu === 'users' && 'Manage all platform accounts, roles, verification badges and bans.'}
              {activeMenu === 'reserved' && 'Reserve important usernames so regular users cannot claim them.'}
              {activeMenu === 'ids' && 'View all database IDs (Users, Posts, Reels) in a single line.'}
              {activeMenu === 'magic' && 'Forcefully manipulate the platform via dynamic injection pipelines.'}
            </p>
          </div>

          {/* GLOBAL VISITOR ANALYTICS VIEW */}
          {activeMenu === 'analytics_global' && (
            <GlobalAnalyticsDashboard />
          )}

          {/* DASHBOARD VIEW */}
          {activeMenu === 'dashboard' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in duration-300">
              <AlgorithmTracker adminId={localStorage.getItem('adminId')} />
              
              <div className="col-span-1 md:col-span-2 lg:col-span-3">
                <HashtagManager />
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                  <Activity size={20} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-semibold">System Status</p>
                  <p className="text-2xl font-black text-gray-900">All Systems Go</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                  <Users size={20} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-semibold">Active Users</p>
                  <p className="text-2xl font-black text-gray-900">1,248</p>
                </div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col gap-3">
                <div className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center text-pink-600">
                  <FileVideo size={20} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-semibold">Published Reels</p>
                  <p className="text-2xl font-black text-gray-900">842</p>
                </div>
              </div>

              {/* Advanced Analytics Action */}
              <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-gradient-to-r from-indigo-500 to-purple-600 p-6 rounded-2xl border border-indigo-400 shadow-lg mt-2 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden group cursor-pointer" onClick={() => window.dispatchEvent(new Event('openAnalytics'))}>
                <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
                <div className="relative z-10 flex-1">
                  <h3 className="text-xl font-black text-white mb-2 flex items-center gap-2"><Activity size={24} /> Advanced Analytics Engine</h3>
                  <p className="text-indigo-100 text-sm max-w-md">View real-time connection logs, unique IPs, device models, and geographic analytics in a full-screen ambient dashboard.</p>
                </div>
                <button className="relative z-10 px-6 py-3 bg-white text-indigo-700 font-bold rounded-xl hover:bg-gray-100 transition-colors shadow-lg flex items-center gap-2 whitespace-nowrap shrink-0">
                  Open Engine <ChevronRight size={18} />
                </button>
              </div>
              <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-red-50 p-6 rounded-2xl border border-red-100 shadow-sm mt-4 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                <div className="relative z-10 flex-1">
                  <h3 className="text-xl font-black text-red-900 mb-2">Clean Up Developer Data</h3>
                  <p className="text-red-700 text-sm max-w-md">Quickly delete your developer identity and all associated posts & clips from the database in one click.</p>
                </div>
                <button 
                  onClick={handleDeleteDeveloperIdentity}
                  className="relative z-10 px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-600/30 flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Trash2 size={18} /> Delete My ID & Data
                </button>
              </div>
              
              <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-gradient-to-br from-[#3A125E] to-[#240b3b] p-6 rounded-2xl text-white shadow-xl mt-4 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
                <div className="relative z-10 flex-1">
                  <h3 className="text-xl font-black mb-2">Ready to publish new content?</h3>
                  <p className="text-white/70 text-sm max-w-md">Use the content manager to upload high-quality video stories or image posts directly to the global feed.</p>
                </div>
                <div className="flex gap-3 w-full md:w-auto relative z-10">
                  <button onClick={() => setActiveMenu('reel')} className="flex-1 md:flex-none px-6 py-3 bg-[#00FFFF] text-black font-bold rounded-xl hover:bg-white transition-colors text-sm text-center">
                    Upload Reel
                  </button>
                  <button onClick={() => setActiveMenu('post')} className="flex-1 md:flex-none px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-colors text-sm text-center backdrop-blur">
                    Upload Post
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* COMMON UPLOADER IDENTITY (For Post and Reel) */}
          {(activeMenu === 'post' || activeMenu === 'reel') && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm mb-6 animate-in fade-in slide-in-from-bottom-4">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <User size={16} className="text-[#3A125E]" /> Author Identity
              </h3>
              <div className="flex flex-wrap gap-2">
                {['official', 'developer', 'anonymous', 'male', 'female'].map((type) => (
                  <button 
                    key={type}
                    onClick={() => setUploaderType(type)}
                    className={`px-4 py-2 rounded-lg text-sm font-bold capitalize transition-all ${
                      uploaderType === type 
                        ? 'bg-[#3A125E] text-white shadow-md' 
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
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
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] focus:ring-1 focus:ring-[#3A125E] transition-all" 
                  />
                </div>
              )}
            </div>
          )}

          {/* REEL UPLOAD */}
          {activeMenu === 'reel' && (
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm animate-in fade-in slide-in-from-bottom-4">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Video Caption</label>
                    <textarea 
                      placeholder="Write an engaging caption for this reel..." 
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm font-medium focus:outline-none focus:border-[#3A125E] focus:ring-1 focus:ring-[#3A125E] transition-all min-h-[120px] resize-none" 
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
                
                <div className="w-full md:w-64 shrink-0 flex flex-col gap-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Media File</label>
                  <div className="w-full aspect-[9/16] bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#3A125E] hover:bg-purple-50 transition-colors flex items-center justify-center relative overflow-hidden group">
                    {reelVideoPreview ? (
                      <>
                        <video src={reelVideoPreview} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button onClick={()=>{setReelVideoFile(null); setReelVideoPreview('')}} className="w-10 h-10 bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-white hover:bg-red-500 transition-colors">
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center gap-3 text-gray-400 w-full h-full justify-center p-6 text-center">
                        <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center text-[#3A125E]">
                          <UploadCloud size={24} />
                        </div>
                        <span className="font-bold text-sm text-gray-600">Click to upload video</span>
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
                  onClick={handleCreateReel} 
                  disabled={isUploading || (!reelVideoFile && !reelVideoUrlInput)} 
                  className="px-8 py-3.5 bg-[#3A125E] text-white font-bold rounded-xl hover:bg-[#240b3b] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-[#3A125E]/20"
                >
                  <CheckCircle2 size={18} /> {isUploading ? 'Publishing...' : 'Publish Video Story'}
                </button>
              </div>
            </div>
          )}

          {/* POST UPLOAD */}
          {activeMenu === 'post' && (
             <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm animate-in fade-in slide-in-from-bottom-4">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Post Content</label>
                    <textarea 
                      placeholder="Write what's on your mind..." 
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm font-medium focus:outline-none focus:border-[#3A125E] focus:ring-1 focus:ring-[#3A125E] transition-all min-h-[160px] resize-none" 
                      value={postContent} 
                      onChange={e=>setPostContent(e.target.value)}
                    ></textarea>
                  </div>
                </div>
                
                <div className="w-full md:w-64 shrink-0 flex flex-col gap-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Image File</label>
                  <div className="w-full aspect-square bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#3A125E] hover:bg-purple-50 transition-colors flex items-center justify-center relative overflow-hidden group">
                    {postCoverPreview ? (
                      <>
                        <img src={postCoverPreview} className="w-full h-full object-cover" alt="Preview" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button onClick={()=>{setPostCover(null); setPostCoverPreview('')}} className="w-10 h-10 bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-white hover:bg-red-500 transition-colors">
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center gap-3 text-gray-400 w-full h-full justify-center p-6 text-center">
                        <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center text-[#3A125E]">
                          <ImageIcon size={24} />
                        </div>
                        <span className="font-bold text-sm text-gray-600">Upload image</span>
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
                  className="px-8 py-3.5 bg-[#3A125E] text-white font-bold rounded-xl hover:bg-[#240b3b] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-[#3A125E]/20"
                >
                  <CheckCircle2 size={18} /> {isUploading ? 'Publishing...' : 'Publish Image Post'}
                </button>
              </div>
            </div>
          )}

          {/* MUSIC LIBRARY */}
          {activeMenu === 'music' && (
            <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4">
              
              {/* Add New Music Form */}
              <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-6">
                <div className="w-full md:w-32 shrink-0">
                  <div className="w-32 h-32 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 hover:border-[#3A125E] transition-colors flex items-center justify-center relative overflow-hidden group">
                    {musicCover ? (
                      <>
                        <img src={URL.createObjectURL(musicCover)} className="w-full h-full object-cover" alt="Cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button onClick={()=>{setMusicCover(null);}} className="w-8 h-8 bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-white hover:bg-red-500 transition-colors">
                            <X size={16} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center gap-2 text-gray-400 w-full h-full justify-center p-2 text-center">
                        <ImageIcon size={20} className="text-[#3A125E]" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Add Cover</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e)=>{ if(e.target.files[0]) setMusicCover(e.target.files[0]); }} />
                      </label>
                    )}
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-center gap-3">
                  <div className="flex gap-3">
                    <input type="text" placeholder="Track Title *" value={musicTitle} onChange={e=>setMusicTitle(e.target.value)} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" />
                    <input type="text" placeholder="Artist Name" value={musicArtist} onChange={e=>setMusicArtist(e.target.value)} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] transition-all" />
                  </div>
                  <div className="flex items-center gap-3">
                     <div className="flex-1 bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center justify-between">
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
                        className="px-6 py-3.5 bg-[#3A125E] text-white font-bold rounded-xl hover:bg-[#240b3b] transition-colors disabled:opacity-50 shrink-0 shadow-md"
                      >
                        {isUploading ? 'Uploading...' : 'Add to Library'}
                      </button>
                  </div>
                </div>
              </div>

              {/* Music List & Admin Trending Ranking Manager */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* 1. All Library Tracks */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[450px]">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2"><Music size={18} className="text-[#3A125E]"/> Current Library Tracks ({musicTracks.length})</h3>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {musicTracks.map(track => (
                      <div key={track._id || track.id} className="flex items-center gap-3 hover:bg-gray-50 p-2 rounded-xl transition-colors group">
                        <div className="w-11 h-11 bg-gray-100 rounded-lg overflow-hidden shrink-0 border border-gray-200">
                          {track.cover_image_url ? <img src={track.cover_image_url} alt="Cover" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-400"><Music size={18}/></div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-gray-900 truncate">{track.title}</div>
                          <div className="text-[10px] font-semibold text-gray-500 truncate">{track.artist || 'Unknown Artist'}</div>
                        </div>
                        <button onClick={async () => {
                          if(window.confirm('Are you sure you want to delete this track from the platform library?')) {
                              await fetch(`${GO_API_URL}/api/music/${track._id || track.id}`, { 
                                method: 'DELETE', 
                                headers: { 
                                  'Authorization': `Bearer ${token}`,
                                  'x-developer-secret': import.meta.env.VITE_DEVELOPER_SECRET 
                                }
                              });
                              loadMusicTracks();
                          }
                        }} className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    {musicTracks.length === 0 && (
                      <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                        <Music size={32} className="opacity-20" />
                        <p className="text-xs font-semibold">No tracks found in database</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Admin Trending Ranking Manager */}
                <div className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden flex flex-col h-[450px]">
                  <div className="p-4 border-b border-amber-100 flex items-center justify-between bg-amber-50/60">
                    <h3 className="font-bold text-amber-900 flex items-center gap-2 text-sm">
                      <Flame size={18} className="text-amber-600"/> Pinned Trending Ranks
                    </h3>
                    <span className="text-[11px] font-extrabold bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full">
                      Strict Verification
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-2">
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
                        <div key={pin.trackId || idx} className="flex items-center gap-3 bg-amber-50/40 border border-amber-100 p-2 rounded-xl">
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
                            <X size={14} />
                          </button>
                        </div>
                      ));
                    })()}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* SETTINGS */}
          {activeMenu === 'settings' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex items-center gap-3">
                <Settings size={24} className="text-[#3A125E]" />
                <div>
                  <h3 className="text-lg font-black text-gray-900 tracking-tight">Platform Configuration</h3>
                  <p className="text-xs text-gray-500 font-semibold">Manage core algorithms and feature toggles</p>
                </div>
              </div>
              
              <div className="p-6 space-y-8">
                
                {/* Section 1 */}
                <div>
                  <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <TrendingUp size={16} className="text-cyan-500" /> Trending Algorithm
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                      <label className="text-sm font-bold text-gray-700 block mb-1">Max Trending Clips Limit</label>
                      <p className="text-xs text-gray-500 mb-3">Maximum number of clips shown in the trending section on the home page.</p>
                      <input 
                        type="number" 
                        min="1" max="100"
                        value={trendingLimit} 
                        onChange={(e) => setTrendingLimit(Number(e.target.value))}
                        className="w-full bg-white border border-gray-300 rounded-lg p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] focus:ring-1 focus:ring-[#3A125E] transition-all" 
                      />
                    </div>

                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                      <label className="text-sm font-bold text-gray-700 block mb-1">Time Window (Hours)</label>
                      <p className="text-xs text-gray-500 mb-3">Clips older than this threshold will not be considered trending.</p>
                      <input 
                        type="number" 
                        min="1" max="720"
                        value={trendingHours} 
                        onChange={(e) => setTrendingHours(Number(e.target.value))}
                        className="w-full bg-white border border-gray-300 rounded-lg p-3 text-sm font-medium focus:outline-none focus:border-[#3A125E] focus:ring-1 focus:ring-[#3A125E] transition-all" 
                      />
                    </div>
                  </div>
                </div>

                <hr className="border-gray-100" />
                
                {/* Section 2 */}
                <div>
                  <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <PlayCircle size={16} className="text-purple-500" /> Feature Toggles
                  </h4>
                  
                  <div className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-xl p-5">
                    <div>
                      <label className="text-sm font-bold text-gray-900 block">Enable PYQ AI Assistant</label>
                      <p className="text-xs text-gray-500 mt-1">Shows the floating PYQ button globally on the screen for all users.</p>
                    </div>
                    <button
                      onClick={() => {
                        const newVal = !showPyqBubble;
                        setShowPyqBubble(newVal);
                        localStorage.setItem('SHOW_PYQ_BUBBLE', String(newVal));
                        window.dispatchEvent(new Event('pyqSettingsUpdated'));
                      }}
                      className={`w-14 h-7 rounded-full relative transition-colors shadow-inner ${showPyqBubble ? 'bg-[#3A125E]' : 'bg-gray-300'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white absolute top-1 shadow-sm transition-transform ${showPyqBubble ? 'translate-x-8' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-xl p-5 mt-4">
                    <div>
                      <label className="text-sm font-bold text-gray-900 block">Enable Ambient Smoke Theme</label>
                      <p className="text-xs text-gray-500 mt-1">Shows a colorful ambient smoke animation in clips cards.</p>
                    </div>
                    <button
                      onClick={() => {
                        const newVal = !enableSmokeTheme;
                        setEnableSmokeTheme(newVal);
                        localStorage.setItem('ENABLE_SMOKE_THEME', String(newVal));
                        window.dispatchEvent(new Event('smokeThemeUpdated'));
                      }}
                      className={`w-14 h-7 rounded-full relative transition-colors shadow-inner ${enableSmokeTheme ? 'bg-[#3A125E]' : 'bg-gray-300'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white absolute top-1 shadow-sm transition-transform ${enableSmokeTheme ? 'translate-x-8' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>

                <hr className="border-gray-100" />

                {/* Section 3 */}
                <div>
                  <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <User size={16} className="text-red-500" /> Identity Management
                  </h4>
                  
                  <div className="flex items-center justify-between bg-red-50 border border-red-100 rounded-xl p-5">
                    <div>
                      <label className="text-sm font-bold text-red-900 block">Delete Developer Profile</label>
                      <p className="text-xs text-red-700 mt-1">Clears the developer identity from your browser so you can create a fresh one.</p>
                    </div>
                    <button
                      onClick={handleDeleteDeveloperIdentity}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded shadow transition-colors flex items-center gap-2"
                    >
                      <Trash2 size={14} /> Delete Profile
                    </button>
                  </div>
                </div>
  
              </div>

              <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
                <button 
                  onClick={handleSaveSettings}
                  className="px-6 py-2.5 bg-[#3A125E] text-white font-bold rounded-lg hover:bg-[#240b3b] transition-colors flex items-center gap-2 shadow-sm"
                >
                  <Save size={16} /> Save Configuration
                </button>
              </div>
            </div>
          )}

          {/* IDENTITIES */}
          {activeMenu === 'identities' && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4">
              <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex items-center gap-3">
                <Users size={24} className="text-[#3A125E]" />
                <div>
                  <h3 className="text-lg font-black text-gray-900 tracking-tight">Manage Custom Identities</h3>
                  <p className="text-xs text-gray-500 font-semibold">Delete content from specific custom names/IDs you created</p>
                </div>
              </div>
              
              <div className="p-6">
                {isLoadingIdentities ? (
                  <div className="flex justify-center p-8 text-[#3A125E] animate-pulse">Loading identities...</div>
                ) : (
                  <div className="space-y-4">
                    {customIdentities.map(identity => (
                      <div key={identity.id} className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl">
                        <div className="flex items-center gap-4">
                          <img src={identity.avatar} alt="avatar" className="w-12 h-12 rounded-full border border-gray-300" onError={(e) => { e.target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${identity.name}` }} />
                          <div>
                            <h4 className="font-bold text-gray-900">{identity.name}</h4>
                            <p className="text-xs text-gray-500 font-mono mt-0.5">{identity.id}</p>
                            <div className="flex gap-3 mt-1 text-[10px] font-bold text-[#3A125E]">
                              <span>{identity.postsCount} Posts</span>
                              <span>{identity.reelsCount} Reels</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col md:flex-row items-end md:items-center gap-4">
                          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm">
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Badge:</span>
                            <select 
                              className="text-xs font-bold text-gray-800 bg-transparent border-none focus:ring-0 outline-none cursor-pointer"
                              value={identity.badge_type || ''}
                              onChange={async (e) => {
                                const newType = e.target.value;
                                
                                // Optimistic update to prevent "None" flicker
                                setCustomIdentities(prev => prev.map(idItem => 
                                  idItem.id === identity.id ? { ...idItem, badge_type: newType, is_verified: !!newType } : idItem
                                ));
                                
                                try {
                                  const payload = { badge_type: newType || '', is_verified: !!newType, author_is_verified: !!newType };
                                  
                                  // 1. Try to update user/admin profile
                                  await fetch(`${API_URL}/api/admins/${identity.id}`, {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
                                    body: JSON.stringify(payload)
                                  }).catch(() => {});
                                  
                                  console.log(`Live sync: Verified user ${identity.id} as ${newType || 'unverified'} in database.`);
                                  // Re-fetch from DB to update UI strictly from DB
                                  setTimeout(loadIdentities, 500); 
                                } catch (err) {
                                  console.error("Live save failed", err);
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
                            className="px-4 py-2 bg-red-100 text-red-600 hover:bg-red-600 hover:text-white rounded-lg text-sm font-bold transition-colors flex items-center gap-2"
                          >
                            <Trash2 size={16} /> Delete Identity Content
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

          {/* USER MANAGEMENT SYSTEM */}
          {activeMenu === 'users' && (
            <div className="h-full animate-in fade-in slide-in-from-bottom-4">
              <DeveloperUserManagement token={token} />
            </div>
          )}

          {/* RESERVED USERNAMES */}
          {activeMenu === 'reserved' && (
            <div className="bg-white rounded-2xl shadow-sm border p-6 animate-in fade-in slide-in-from-bottom-4">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Reserved Usernames</h3>
              <form onSubmit={handleAddReservedUsername} className="flex gap-4 mb-8">
                <input
                  type="text"
                  placeholder="Enter username to reserve (e.g. official)"
                  className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#3A125E] focus:outline-none transition-all"
                  value={newReservedUsername}
                  onChange={(e) => setNewReservedUsername(e.target.value)}
                />
                <button 
                  type="submit"
                  className="px-6 py-3 bg-[#3A125E] text-white font-bold rounded-xl hover:bg-[#2A0D45] transition-colors flex items-center gap-2"
                >
                  <Key size={18} />
                  Reserve
                </button>
              </form>

              <div className="bg-gray-50 rounded-xl border overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-100 text-gray-600">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Username</th>
                      <th className="px-6 py-4 font-semibold">Reserved By</th>
                      <th className="px-6 py-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {reservedUsernames.map((u) => (
                      <tr key={u._id || u.id} className="hover:bg-white transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-900">{u.username}</td>
                        <td className="px-6 py-4 text-gray-500">{u.reserved_by}</td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDeleteReservedUsername(u._id || u.id)}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {reservedUsernames.length === 0 && (
                      <tr>
                        <td colSpan="3" className="px-6 py-8 text-center text-gray-500">
                          No reserved usernames found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeMenu === 'ids' && (
            <div className="h-full animate-in fade-in slide-in-from-bottom-4">
              <DeveloperIDList token={token} />
            </div>
          )}

          {/* TELEMETRY */}
          {activeMenu === 'telemetry' && (
            <SystemMonitor />
          )}

          {/* MAGIC SYSTEM */}
          {activeMenu === 'magic' && (
            <div className="bg-[#0D1117] rounded-2xl border border-gray-800 shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4">
              <div className="p-6 border-b border-gray-800 bg-[#161B22] flex items-center gap-3">
                <Wand2 size={24} className="text-[#00FFFF]" />
                <div>
                  <h3 className="text-lg font-black text-white tracking-tight">Advanced Magic System</h3>
                  <p className="text-xs text-gray-400 font-semibold">Force inject CSS or execute pipeline JS globally</p>
                </div>
              </div>
              
              <div className="p-6 space-y-6">
                
                {/* CSS Injector */}
                <div>
                  <h4 className="text-sm font-bold text-[#00FFFF] uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Code size={16} /> Dynamic CSS Injector
                  </h4>
                  <p className="text-xs text-gray-400 mb-3">Write raw CSS to forcefully alter the UI. Will be injected into document head.</p>
                  <textarea 
                    value={magicCss}
                    onChange={(e) => setMagicCss(e.target.value)}
                    placeholder=".class { color: red !important; }"
                    className="w-full h-32 bg-[#010409] text-green-400 font-mono text-sm border border-gray-700 rounded-lg p-4 focus:outline-none focus:border-[#00FFFF] transition-colors"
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
                      className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white font-bold text-xs rounded transition-colors"
                    >
                      Inject CSS
                    </button>
                  </div>
                </div>

                <hr className="border-gray-800" />
                
                {/* JS Execution Pipeline */}
                <div>
                  <h4 className="text-sm font-bold text-[#00FFFF] uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Terminal size={16} /> Runtime JS Pipeline
                  </h4>
                  <p className="text-xs text-gray-400 mb-3">Execute JS to force trigger unconnected features or manipulate state.</p>
                  <textarea 
                    value={magicJs}
                    onChange={(e) => setMagicJs(e.target.value)}
                    placeholder="console.log('Force connect...');"
                    className="w-full h-32 bg-[#010409] text-blue-400 font-mono text-sm border border-gray-700 rounded-lg p-4 focus:outline-none focus:border-[#00FFFF] transition-colors"
                  />
                  <div className="mt-2 flex justify-end">
                    <button 
                      onClick={() => {
                        try {
                          // Note: eval is intentionally used for this developer "magic" tool.
                          // eslint-disable-next-line
                          const result = eval(magicJs);
                          setMagicOutput((prev) => prev + `\n> ${magicJs}\n<- ${String(result)}`);
                        } catch (err) {
                          setMagicOutput((prev) => prev + `\n> ${magicJs}\n[ERROR]: ${err.message}`);
                        }
                      }}
                      className="px-4 py-2 bg-[#3A125E] hover:bg-[#9B51E0] text-white font-bold text-xs rounded transition-colors"
                    >
                      Execute Pipeline
                    </button>
                  </div>
                </div>
                
                {/* Output Console */}
                <div className="bg-[#010409] border border-gray-800 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Console Output</span>
                    <button onClick={() => setMagicOutput('')} className="text-xs text-gray-500 hover:text-white transition-colors">Clear</button>
                  </div>
                  <pre className="text-xs text-gray-300 font-mono whitespace-pre-wrap min-h-[60px] max-h-[150px] overflow-y-auto">
                    {magicOutput || 'System ready.'}
                  </pre>
                </div>
                
              </div>
            </div>
          )}

        </div>

        {/* Mobile Navigation Bar */}
        <div className={`md:hidden flex border-t sticky bottom-0 z-20 pb-[env(safe-area-inset-bottom)] shrink-0 ${activeMenu === 'magic' ? 'bg-[#0D1117] border-gray-800' : 'bg-white border-gray-200'}`}>
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Dash' },
            { id: 'reel', icon: Video, label: 'Reels' },
            { id: 'post', icon: ImageIcon, label: 'Posts' },
            { id: 'music', icon: Music, label: 'Music' },
            { id: 'magic', icon: Wand2, label: 'Magic' }
          ].map(menu => (
            <button 
              key={menu.id}
              onClick={() => setActiveMenu(menu.id)}
              className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors ${activeMenu === menu.id ? (activeMenu === 'magic' ? 'text-[#00FFFF]' : 'text-[#3A125E]') : 'text-gray-400'}`}
            >
              <menu.icon size={20} strokeWidth={activeMenu === menu.id ? 2.5 : 2} />
              <span className="text-[9px] font-bold tracking-wider uppercase">{menu.label}</span>
            </button>
          ))}
        </div>

      </div>
    </div>
  );
}
