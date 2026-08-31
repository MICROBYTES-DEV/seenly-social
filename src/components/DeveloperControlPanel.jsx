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
import { Globe, Flame, Upload, X, Key, Info, Layout, Share2, Video, Database, CheckCircle, Smartphone, AlertTriangle, LayoutDashboard, Settings, Image as ImageIcon, Music, Save, UploadCloud, CheckCircle2, AlertCircle, ChevronRight, Activity, Users, FileVideo, ShieldCheck, TrendingUp, PlayCircle, Wand2, Terminal, Code, Trash2, User, Menu, ArrowLeft } from 'lucide-react';
import DeveloperUserManagement from './DeveloperUserManagement';
import DeveloperIDList from './DeveloperIDList';
import SystemMonitor from './SystemMonitor';
import AlgorithmTracker from './AlgorithmTracker';
import HashtagManager from './HashtagManager';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
const GO_API_URL = import.meta.env.VITE_GO_API_URL || 'https://alok-backend-qyll.onrender.com';

export default function DeveloperControlPanel({ token: propToken, onComplete }) {
  const token = propToken || localStorage.getItem('adminToken') || '';
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // dashboard, post, reel, music, settings, magic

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

  const handleRunMagic = () => {
    try {
      if (magicCss) {
        let style = document.getElementById('seenly-magic-css');
        if (!style) {
          style = document.createElement('style');
          style.id = 'seenly-magic-css';
          document.head.appendChild(style);
        }
        style.innerHTML = magicCss;
      }
      if (magicJs) {
        const result = eval(magicJs);
        setMagicOutput(result !== undefined ? String(result) : 'Code executed successfully.');
      }
    } catch (err) {
      setMagicOutput('Execution Error: ' + err.message);
    }
  };

return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans text-slate-800 w-full overflow-x-hidden">
      
      {/* Mobile Top Navigation */}
      <div className="md:hidden flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => onComplete ? onComplete() : (window.location.href = '/')}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            title="Back to Feed"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
            <ShieldCheck size={20} />
          </div>
          <span className="font-bold text-lg text-slate-900 tracking-tight">Seenly Admin</span>
        </div>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
          {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar Drawer */}
      {isSidebarOpen && (
        <div className="md:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40" onClick={() => setIsSidebarOpen(false)} />
      )}

      <div className={`fixed md:sticky top-0 left-0 h-[100dvh] w-64 bg-white border-r border-slate-200 z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="hidden md:flex items-center gap-3 px-6 py-6 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm">
            <ShieldCheck size={20} />
          </div>
          <span className="font-bold text-xl text-slate-900 tracking-tight">Seenly Admin</span>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {['Main', 'Management', 'Publishing', 'Advanced'].map(cat => (
            <div key={cat}>
              <h3 className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">{cat}</h3>
              <div className="space-y-0.5">
                {[
                  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, category: 'Main' },
                  { id: 'analytics_global', label: 'Global Traffic', icon: Globe, category: 'Main' },
                  { id: 'telemetry', label: 'Live Telemetry', icon: Activity, category: 'Main' },
                  
                  { id: 'users', label: 'Users & Access', icon: Users, category: 'Management' },
                  { id: 'identities', label: 'Creator Profiles', icon: ShieldCheck, category: 'Management' },
                  { id: 'ids', label: 'Database Logs', icon: Database, category: 'Management' },
                  
                  { id: 'reel', label: 'Publish Reel', icon: Video, category: 'Publishing' },
                  { id: 'post', label: 'Publish Post', icon: ImageIcon, category: 'Publishing' },
                  { id: 'music', label: 'Audio Library', icon: Music, category: 'Publishing' },
                  
                  { id: 'settings', label: 'System Settings', icon: Settings, category: 'Advanced' },
                  { id: 'magic', label: 'Developer Console', icon: Terminal, category: 'Advanced' }
                ].filter(t => t.category === cat).map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => { setActiveMenu(tab.id); setIsSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${activeMenu === tab.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                  >
                    <tab.icon size={18} className={activeMenu === tab.id ? 'text-indigo-600' : 'text-slate-400'} />
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-slate-100 bg-slate-50/50">
          <button
            onClick={() => onComplete ? onComplete() : (window.location.href = '/')}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to Seenly Feed</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-[100dvh] w-full p-4 md:p-8">
        
        {/* DASHBOARD */}
        {activeMenu === 'dashboard' && (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
               <div>
                 <h2 className="text-xl font-bold text-slate-900">Admin Dashboard</h2>
                 <p className="text-sm text-slate-500 mt-1">Select an option from the sidebar to manage the platform.</p>
               </div>
               <ShieldCheck className="text-indigo-100" size={64} />
            </div>
          </div>
        )}

        {/* EXTERNAL TABS */}
        {activeMenu === 'users' && <div className="animate-in fade-in duration-500"><DeveloperUserManagement token={token} /></div>}
        {activeMenu === 'ids' && <div className="animate-in fade-in duration-500"><DeveloperIDList /></div>}
        {activeMenu === 'analytics_global' && <div className="animate-in fade-in duration-500"><GlobalAnalyticsDashboard /></div>}
        {activeMenu === 'telemetry' && <div className="animate-in fade-in duration-500"><SystemMonitor /></div>}
        {activeMenu === 'analytics' && <div className="animate-in fade-in duration-500"><AlgorithmTracker /></div>}

        {/* POST UPLOAD */}
        {activeMenu === 'post' && (
          <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
                <ImageIcon className="text-indigo-600" size={24} />
                <h3 className="font-bold text-lg text-slate-900">Publish Image Post</h3>
              </div>
              <div className="p-6 space-y-6">
                
                {/* Uploader Identity */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Identity Mode</label>
                  <select 
                    value={uploaderType} 
                    onChange={e => setUploaderType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="official">Official Seenly Account</option>
                    <option value="custom">Custom Creator Identity</option>
                  </select>
                </div>
                {uploaderType === 'custom' && (
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Creator Name</label>
                    <input 
                      type="text" 
                      value={uploaderName}
                      onChange={e => setUploaderName(e.target.value)}
                      placeholder="e.g. Alok Sharma"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Post Image</label>
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center bg-slate-50 relative group cursor-pointer hover:bg-slate-100 transition-colors">
                    <input type="file" accept="image/*" onChange={(e) => {
                      if(e.target.files[0]) {
                        setPostCover(e.target.files[0]);
                        setPostCoverPreview(URL.createObjectURL(e.target.files[0]));
                      }
                    }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    {postCoverPreview ? (
                      <img src={postCoverPreview} alt="Preview" className="h-48 object-contain rounded-lg shadow-sm" />
                    ) : (
                      <div className="flex flex-col items-center">
                        <UploadCloud className="text-slate-400 mb-3" size={32} />
                        <span className="text-sm font-medium text-slate-600">Click or drag image to upload</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Caption (Optional)</label>
                  <textarea 
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Write a caption..."
                    rows={4}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
                <button 
                  onClick={handleCreatePost}
                  disabled={isUploading || !postCover}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isUploading ? <><Activity size={18} className="animate-spin" /> Uploading {uploadStatusText}...</> : <><UploadCloud size={18} /> Publish Post</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* REEL UPLOAD */}
        {activeMenu === 'reel' && (
          <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
                <Video className="text-indigo-600" size={24} />
                <h3 className="font-bold text-lg text-slate-900">Publish Reel</h3>
              </div>
              <div className="p-6 space-y-6">

                {/* Uploader Identity */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Identity Mode</label>
                  <select 
                    value={uploaderType} 
                    onChange={e => setUploaderType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="official">Official Seenly Account</option>
                    <option value="custom">Custom Creator Identity</option>
                  </select>
                </div>
                {uploaderType === 'custom' && (
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Creator Name</label>
                    <input 
                      type="text" 
                      value={uploaderName}
                      onChange={e => setUploaderName(e.target.value)}
                      placeholder="e.g. Alok Sharma"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Video File</label>
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center bg-slate-50 relative group cursor-pointer hover:bg-slate-100 transition-colors">
                    <input type="file" accept="video/*" onChange={(e) => {
                      if(e.target.files[0]) {
                        setReelVideoFile(e.target.files[0]);
                        setReelVideoPreview(URL.createObjectURL(e.target.files[0]));
                      }
                    }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    {reelVideoPreview ? (
                      <video src={reelVideoPreview} className="h-48 rounded-lg shadow-sm" controls />
                    ) : (
                      <div className="flex flex-col items-center">
                        <FileVideo className="text-slate-400 mb-3" size={32} />
                        <span className="text-sm font-medium text-slate-600">Click or drag video to upload</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">External Video URL (Fallback)</label>
                  <input 
                    type="text" 
                    value={reelVideoUrlInput}
                    onChange={e => setReelVideoUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Caption</label>
                  <textarea 
                    value={reelCaption}
                    onChange={(e) => setReelCaption(e.target.value)}
                    placeholder="Write a caption with hashtags..."
                    rows={4}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
                <button 
                  onClick={handleCreateReel}
                  disabled={isUploading || (!reelVideoFile && !reelVideoUrlInput)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isUploading ? <><Activity size={18} className="animate-spin" /> Uploading {uploadStatusText}...</> : <><UploadCloud size={18} /> Publish Reel</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MUSIC UPLOAD */}
        {activeMenu === 'music' && (
          <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
                <Music className="text-indigo-600" size={24} />
                <h3 className="font-bold text-lg text-slate-900">Upload Music Track</h3>
              </div>
              <div className="p-6 space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Track Title</label>
                    <input 
                      type="text" 
                      value={musicTitle}
                      onChange={e => setMusicTitle(e.target.value)}
                      placeholder="e.g. Chill Vibes"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Artist Name</label>
                    <input 
                      type="text" 
                      value={musicArtist}
                      onChange={e => setMusicArtist(e.target.value)}
                      placeholder="e.g. LoFi Beats"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Audio File (MP3/WAV)</label>
                  <input 
                    type="file" 
                    accept="audio/*" 
                    onChange={e => setMusicFile(e.target.files[0])}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Cover Art (Optional)</label>
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={e => setMusicCover(e.target.files[0])}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <button 
                  onClick={handleCreateMusic}
                  disabled={isUploading || !musicTitle || !musicArtist || !musicFile}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isUploading ? <><Activity size={18} className="animate-spin" /> Uploading {uploadStatusText}...</> : <><UploadCloud size={18} /> Upload Track</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* IDENTITIES */}
        {activeMenu === 'identities' && (
          <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
                <ShieldCheck className="text-indigo-600" size={24} />
                <h3 className="font-bold text-lg text-slate-900">Manage Creator Profiles</h3>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Reserve New Username</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={newReservedUsername}
                      onChange={e => setNewReservedUsername(e.target.value)}
                      placeholder="username"
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button 
                      onClick={handleAddReservedUsername}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-lg transition-colors"
                    >
                      Reserve
                    </button>
                  </div>
                </div>
                
                <div className="mt-8 border-t border-slate-100 pt-6">
                  <h4 className="font-semibold text-slate-800 mb-4">Reserved Usernames List</h4>
                  <div className="flex flex-wrap gap-2">
                    {reservedUsernames.map((u, idx) => (
                      <span key={idx} className="bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-2">
                        @{u}
                        <button onClick={() => handleDeleteReservedUsername(u)} className="text-red-500 hover:text-red-700"><X size={12} /></button>
                      </span>
                    ))}
                    {reservedUsernames.length === 0 && <span className="text-sm text-slate-400">No reserved usernames</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {activeMenu === 'settings' && (
          <div className="max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
                <Settings className="text-indigo-600" size={24} />
                <h3 className="font-bold text-lg text-slate-900">Platform Settings</h3>
              </div>
              <div className="p-6 space-y-6">
                
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">Dark Smoke Theme</h4>
                    <p className="text-xs text-slate-500">Enable advanced UI styling in client app</p>
                  </div>
                  <button 
                    onClick={() => {
                      setEnableSmokeTheme(!enableSmokeTheme);
                      localStorage.setItem('ENABLE_SMOKE_THEME', !enableSmokeTheme);
                    }}
                    className={`w-12 h-6 rounded-full transition-colors relative ${enableSmokeTheme ? 'bg-indigo-500' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${enableSmokeTheme ? 'translate-x-6' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm">PYQ Bubbles</h4>
                    <p className="text-xs text-slate-500">Show floating PYQ indicator</p>
                  </div>
                  <button 
                    onClick={() => {
                      setShowPyqBubble(!showPyqBubble);
                      localStorage.setItem('SHOW_PYQ_BUBBLE', !showPyqBubble);
                    }}
                    className={`w-12 h-6 rounded-full transition-colors relative ${showPyqBubble ? 'bg-indigo-500' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${showPyqBubble ? 'translate-x-6' : ''}`} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
                    <label className="text-xs font-semibold text-slate-700">Trending Reel Limit</label>
                    <input 
                      type="number" 
                      value={trendingLimit}
                      onChange={e => {
                        setTrendingLimit(e.target.value);
                        localStorage.setItem('TRENDING_REELS_LIMIT', e.target.value);
                      }}
                      className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-sm focus:outline-none"
                    />
                  </div>
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
                    <label className="text-xs font-semibold text-slate-700">Trending Reel Hours</label>
                    <input 
                      type="number" 
                      value={trendingHours}
                      onChange={e => {
                        setTrendingHours(e.target.value);
                        localStorage.setItem('TRENDING_REELS_HOURS', e.target.value);
                      }}
                      className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-sm focus:outline-none"
                    />
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* MAGIC SYSTEM */}
        {activeMenu === 'magic' && (
          <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <Terminal className="text-indigo-600" size={24} />
                  <h3 className="font-bold text-lg text-slate-900">Developer Sandbox</h3>
                </div>
                <button 
                  onClick={handleRunMagic}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-lg transition-colors text-sm flex items-center gap-2"
                >
                  <PlayCircle size={16} /> Execute Code
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">CSS Injection</label>
                  <textarea 
                    value={magicCss}
                    onChange={e => setMagicCss(e.target.value)}
                    placeholder="/* Write CSS here to inject globally */"
                    className="w-full h-48 bg-slate-900 text-green-400 p-4 rounded-lg font-mono text-sm focus:outline-none border border-slate-800"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">JS Evaluation</label>
                  <textarea 
                    value={magicJs}
                    onChange={e => setMagicJs(e.target.value)}
                    placeholder="// Write JavaScript to evaluate"
                    className="w-full h-48 bg-slate-900 text-blue-400 p-4 rounded-lg font-mono text-sm focus:outline-none border border-slate-800"
                  />
                </div>
              </div>
              {magicOutput && (
                <div className="p-4 border-t border-slate-100 bg-slate-50">
                  <div className="bg-slate-900 rounded-lg p-4 font-mono text-xs text-white max-h-48 overflow-y-auto whitespace-pre-wrap">
                    {magicOutput}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}