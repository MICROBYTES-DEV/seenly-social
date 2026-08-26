/**
 * @project Seenly Social (Dencewance)
 * @component MusicLibrarySelector
 * @description Multi-Engine Public Music Aggregator (JioSaavn HD 80M+, Apple iTunes 100M+, Audius Viral 2.5M+, Seenly DB) with Interleaved Round-Robin Pipeline
 * @license GPL-3.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, Pause, Search, Music, X, Globe, Database, Heart, Volume2, 
  Check, Flame, Sparkles, Disc3, ShieldCheck, Pin, PinOff, Sliders, ChevronRight, Radio, Zap, Layers
} from 'lucide-react';
import { supabase } from '../supabase';
import { 
  getUserMusicVector, recordMusicActivity, getAdminTrendingPins, 
  saveAdminTrendingPins, rankTracksHybrid 
} from '../utils/musicAlgorithmVector';

const API_URL = import.meta.env.VITE_API_URL || 'https://seenly-go-engine.onrender.com';

const CATEGORIES = [
  { id: 'all', label: '🌟 All', query: 'trending hits' },
  { id: 'trending', label: '🔥 Trending', query: 'trending viral' },
  { id: 'bollywood', label: '🇮🇳 Bollywood', query: 'bollywood' },
  { id: 'punjabi', label: '💃 Punjabi Pop', query: 'punjabi' },
  { id: 'hiphop', label: '🎧 Hip Hop', query: 'hip hop' },
  { id: 'edm', label: '⚡ EDM / Dance', query: 'edm dance' },
  { id: 'lofi', label: '🌙 Lo-Fi / Chill', query: 'lofi chill' },
  { id: 'remix', label: '🚀 Viral Remixes', query: 'remix' },
  { id: 'favorites', label: '❤️ My Favorites', query: '' },
  { id: 'saved', label: '💾 Seenly DB', query: '' }
];

function decodeHtml(html) {
  if (!html) return '';
  const txt = document.createElement('textarea');
  txt.innerHTML = html;
  return txt.value;
}

// Interleave multiple arrays in Round-Robin pattern (1 from A, 1 from B, 1 from C...)
function interleaveArrays(arrays) {
  const result = [];
  const validArrays = arrays.filter(a => Array.isArray(a) && a.length > 0);
  if (validArrays.length === 0) return result;

  const maxLen = Math.max(...validArrays.map(a => a.length));
  for (let i = 0; i < maxLen; i++) {
    for (const arr of validArrays) {
      if (i < arr.length) {
        result.push(arr[i]);
      }
    }
  }
  return result;
}

export default function MusicLibrarySelector({ isOpen, onClose, onSelect }) {
  const [tracks, setTracks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [playingTrack, setPlayingTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Admin and Favorites State
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPins, setAdminPins] = useState([]);
  const [editingPinTrack, setEditingPinTrack] = useState(null);
  const [pinRankInput, setPinRankInput] = useState(1);

  const [favoriteTrackIds, setFavoriteTrackIds] = useState(() => {
    try {
      const saved = localStorage.getItem('seenly_favorite_tracks');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const audioRef = useRef(new Audio());
  const debounceTimerRef = useRef(null);

  // Check Admin Status & Load Admin Pins
  useEffect(() => {
    const adminToken = localStorage.getItem('adminToken');
    const devSecret = localStorage.getItem('developerToken') || localStorage.getItem('adminToken');
    setIsAdmin(!!(adminToken || devSecret));
    setAdminPins(getAdminTrendingPins());
  }, [isOpen]);

  // Track Audio Time Updates
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  // Auto-Save track to Supabase/DB with deduplication
  const saveTrackToDatabase = async (track) => {
    if (!track || !track.audio_url || track.source === 'database') return;
    try {
      const { data: existing } = await supabase
        .from('music_library')
        .select('id')
        .eq('audio_url', track.audio_url)
        .limit(1);

      if (!existing || existing.length === 0) {
        await supabase.from('music_library').insert([
          {
            title: track.title || 'Untitled Track',
            artist: track.artist || 'Artist',
            audio_url: track.audio_url,
            cover_image_url: track.cover_image_url || '',
            category: selectedCategory || 'all',
            duration: track.duration || 180,
            source: 'database'
          }
        ]);
      }
    } catch (e) {
      console.warn('Auto DB sync note:', e);
    }
  };

  // Toggle Favorite
  const toggleFavorite = async (e, track) => {
    e.stopPropagation();
    const trackId = track._id || track.id || track.audio_url;
    let updated;
    if (favoriteTrackIds.includes(trackId)) {
      updated = favoriteTrackIds.filter(id => id !== trackId);
    } else {
      updated = [...favoriteTrackIds, trackId];
      recordMusicActivity(track, 'favorite');
      await saveTrackToDatabase(track);

      try {
        const storedFavorites = JSON.parse(localStorage.getItem('seenly_favorite_objects') || '[]');
        if (!storedFavorites.some(t => (t._id || t.id) === trackId)) {
          storedFavorites.push(track);
          localStorage.setItem('seenly_favorite_objects', JSON.stringify(storedFavorites));
        }
      } catch (err) {}
    }
    setFavoriteTrackIds(updated);
    localStorage.setItem('seenly_favorite_tracks', JSON.stringify(updated));
  };

  // Admin Pin / Unpin to Trending
  const handleAdminTogglePin = async (e, track) => {
    e.stopPropagation();
    const trackId = track._id || track.id || track.audio_url;
    const existingIndex = adminPins.findIndex(p => p.trackId === trackId || p.audio_url === track.audio_url);

    let updatedPins;
    if (existingIndex >= 0) {
      updatedPins = adminPins.filter((_, idx) => idx !== existingIndex);
    } else {
      setEditingPinTrack(track);
      setPinRankInput(adminPins.length + 1);
      return;
    }

    setAdminPins(updatedPins);
    await saveAdminTrendingPins(updatedPins);
    setTracks(prev => rankTracksHybrid(prev, updatedPins));
  };

  const confirmAdminPinRank = async () => {
    if (!editingPinTrack) return;
    const trackId = editingPinTrack._id || editingPinTrack.id || editingPinTrack.audio_url;
    
    const filtered = adminPins.filter(p => p.trackId !== trackId && p.audio_url !== editingPinTrack.audio_url);
    const newPin = {
      trackId: trackId,
      title: editingPinTrack.title,
      artist: editingPinTrack.artist,
      audio_url: editingPinTrack.audio_url,
      cover_image_url: editingPinTrack.cover_image_url,
      duration: editingPinTrack.duration || 180,
      rank: Number(pinRankInput) || 1,
      pinned_at: new Date().toISOString()
    };

    const updated = [...filtered, newPin].sort((a, b) => a.rank - b.rank);
    setAdminPins(updated);
    await saveAdminTrendingPins(updated);
    setEditingPinTrack(null);
    setTracks(prev => rankTracksHybrid(prev, updated));
  };

  // Multi-Engine Public API Fetch with Round-Robin Interleaving
  const fetchAllMusic = useCallback(async (query = '', categoryId = 'all') => {
    setIsLoading(true);

    if (categoryId === 'favorites') {
      try {
        const storedFavorites = JSON.parse(localStorage.getItem('seenly_favorite_objects') || '[]');
        setTracks(rankTracksHybrid(storedFavorites, adminPins));
        setIsLoading(false);
        return;
      } catch (e) {}
    }

    const activeCat = CATEGORIES.find(c => c.id === categoryId);
    const searchTerm = query || (activeCat ? activeCat.query : 'trending hits');

    let saavnTracks = [];
    let itunesTracks = [];
    let audiusTracks = [];
    let dbTracks = [];

    // 1. Fetch from Supabase DB
    try {
      let sbQuery = supabase.from('music_library').select('*').limit(30);
      if (query) {
        sbQuery = sbQuery.ilike('title', `%${query}%`);
      } else if (categoryId && categoryId !== 'saved' && categoryId !== 'all') {
        sbQuery = sbQuery.eq('category', categoryId);
      }
      const { data: dbData } = await sbQuery;
      if (dbData && Array.isArray(dbData)) {
        dbTracks = dbData.map(t => ({
          ...t,
          _id: `sb_${t.id || t._id}`,
          title: t.title,
          artist: t.artist,
          audio_url: t.audio_url,
          cover_image_url: t.cover_image_url,
          duration: t.duration || 180,
          source: 'database'
        }));
      }
    } catch (e) {}

    // 2. Fetch from Go Backend API
    try {
      const res = await fetch(`${API_URL}/api/music`);
      if (res.ok) {
        const json = await res.json();
        if (json && json.success && Array.isArray(json.data)) {
          const apiT = json.data.map(t => ({
            ...t,
            _id: `api_${t.id || t._id || Math.random()}`,
            title: t.title || 'Track',
            artist: t.artist || 'Artist',
            audio_url: t.audio_url || t.url,
            cover_image_url: t.cover_image_url || t.cover_url || '',
            duration: t.duration || 180,
            source: 'database'
          }));
          dbTracks = [...dbTracks, ...apiT];
        }
      }
    } catch (e) {}

    if (categoryId !== 'saved') {
      // 3. Engine A: JioSaavn Full-Length HD (80M+ Songs)
      try {
        const saavnRes = await fetch(`https://saavn-api-eight.vercel.app/api/search/songs?query=${encodeURIComponent(searchTerm)}&limit=35`);
        if (saavnRes.ok) {
          const saavnJson = await saavnRes.json();
          const results = saavnJson.data?.results || saavnJson.results || [];
          saavnTracks = results.map(s => {
            const dlArr = s.downloadUrl || [];
            const audio = dlArr[dlArr.length - 1]?.url || dlArr[dlArr.length - 2]?.url || s.url;
            const imgArr = s.image || [];
            const img = imgArr[imgArr.length - 1]?.url || imgArr[0]?.url || '';
            const artistStr = s.artists?.primary?.map(a => a.name).join(', ') || (typeof s.artist === 'string' ? s.artist : 'Artist');

            return {
              _id: `saavn_${s.id}`,
              title: decodeHtml(s.name || s.title || 'Song'),
              artist: decodeHtml(artistStr),
              audio_url: audio,
              cover_image_url: img,
              duration: Number(s.duration) || 180,
              source: 'saavn',
              source_label: 'JioSaavn HD',
              is_full_length: true
            };
          }).filter(t => !!t.audio_url);
        }
      } catch (e) {
        console.warn('Saavn engine note:', e);
      }

      // 4. Engine B: Apple iTunes Global (100M+ Songs)
      try {
        const [itIn, itUs] = await Promise.allSettled([
          fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&country=in&entity=song&limit=35`),
          fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&entity=song&limit=25`)
        ]);

        let rawItunes = [];
        if (itIn.status === 'fulfilled' && itIn.value.ok) {
          const jin = await itIn.value.json();
          if (jin.results) rawItunes.push(...jin.results);
        }
        if (itUs.status === 'fulfilled' && itUs.value.ok) {
          const jus = await itUs.value.json();
          if (jus.results) rawItunes.push(...jus.results);
        }

        itunesTracks = rawItunes.map(t => ({
          _id: `itunes_${t.trackId}`,
          title: t.trackName || 'Song',
          artist: t.artistName || 'Artist',
          audio_url: t.previewUrl,
          cover_image_url: t.artworkUrl100?.replace('100x100', '400x400') || t.artworkUrl60 || '',
          duration: 30,
          source: 'itunes',
          source_label: 'iTunes'
        })).filter(t => !!t.audio_url);
      } catch (e) {
        console.warn('iTunes engine note:', e);
      }

      // 5. Engine C: Audius Open Music Network (2.5M+ EDM/Viral/Remix)
      try {
        const audiusRes = await fetch(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(searchTerm)}&app_name=SEENLY_SOCIAL&limit=25`);
        if (audiusRes.ok) {
          const audiusJson = await audiusRes.json();
          if (Array.isArray(audiusJson.data)) {
            audiusTracks = audiusJson.data.map(t => ({
              _id: `audius_${t.id}`,
              title: t.title || 'Track',
              artist: t.user?.name || 'Audius Creator',
              audio_url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=SEENLY_SOCIAL`,
              cover_image_url: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '',
              duration: Number(t.duration) || 180,
              source: 'audius',
              source_label: 'Audius Viral',
              is_full_length: true
            })).filter(t => !!t.audio_url);
          }
        }
      } catch (e) {
        console.warn('Audius engine note:', e);
      }
    }

    // 🔄 Interleaved Round-Robin Mixing (1 from Saavn, 1 from iTunes, 1 from Audius, 1 from DB...)
    const interleaved = interleaveArrays([saavnTracks, itunesTracks, audiusTracks, dbTracks]);

    // Deduplicate by audio_url & title+artist
    const seen = new Set();
    const uniqueTracks = [];
    for (const t of interleaved) {
      const key = `${(t.title || '').toLowerCase()}_${(t.artist || '').toLowerCase()}`;
      if (!seen.has(key) && !seen.has(t.audio_url) && t.audio_url) {
        seen.add(key);
        seen.add(t.audio_url);
        uniqueTracks.push(t);
      }
    }

    // Apply Vector Preference & Admin Ranking Algorithm
    const rankedTracks = rankTracksHybrid(uniqueTracks, adminPins);
    setTracks(rankedTracks);
    setIsLoading(false);
  }, [adminPins]);

  useEffect(() => {
    if (isOpen) {
      fetchAllMusic('', selectedCategory);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      setPlayingTrack(null);
    }
  }, [isOpen, selectedCategory, fetchAllMusic]);

  // Audio Playback Toggle
  const togglePlay = (track) => {
    const trackId = track._id || track.id || track.audio_url;
    const currentPlayingId = playingTrack ? (playingTrack._id || playingTrack.id || playingTrack.audio_url) : null;
    const audio = audioRef.current;

    if (currentPlayingId === trackId && isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.src = track.audio_url;
      audio.currentTime = 0;
      audio.play().then(() => {
        setPlayingTrack(track);
        setIsPlaying(true);
        recordMusicActivity(track, 'play');
        saveTrackToDatabase(track);
      }).catch(e => {
        console.warn('Audio play error:', e);
        setIsPlaying(false);
      });
    }
  };

  // Seek Scrubber
  const handleSeek = (e) => {
    const time = Number(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleCategoryClick = (cat) => {
    setSelectedCategory(cat.id);
    setSearchQuery('');
    fetchAllMusic('', cat.id);
  };

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      fetchAllMusic(val.trim(), selectedCategory);
    }, 350);
  };

  const handleSelect = (track) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    recordMusicActivity(track, 'use_in_clips');
    saveTrackToDatabase(track);
    onSelect(track);
    onClose();
  };

  const formatTime = (secs) => {
    if (!secs || isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const filteredTracks = tracks.filter(t => 
    (t.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
    (t.artist || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/75 backdrop-blur-sm z-[300] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={onClose}
      />
      
      {/* Bottom Sheet Modal with Authentic Seenly Social Palette */}
      <div className={`fixed bottom-0 left-0 right-0 max-w-[460px] mx-auto bg-[#FAF7EE] rounded-t-[32px] shadow-[0_-10px_40px_rgba(0,0,0,0.35)] z-[301] transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`} style={{ height: '86vh' }}>
        
        {/* Header */}
        <div className="flex flex-col px-6 pt-4 pb-3 border-b border-gray-200/80 bg-white/70 backdrop-blur rounded-t-[32px] sticky top-0 z-10 gap-3">
          <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto" />
          
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-[22px] font-black italic font-serif text-[#2B2315] flex items-center gap-2">
                <Music size={22} className="text-[#3A125E]" /> Music Library
              </h2>
              <span className="text-[10px] font-bold text-gray-500 flex items-center gap-1">
                <Layers size={10} className="text-purple-600" /> Multi-Source (180M+ Songs • Saavn • iTunes • Audius)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <span className="flex items-center gap-1 bg-[#3A125E]/10 text-[#3A125E] text-[11px] font-extrabold px-2.5 py-1 rounded-full border border-[#3A125E]/20">
                  <ShieldCheck size={13} /> Admin Controls
                </span>
              )}
              <button 
                onClick={onClose} 
                className="w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-600 flex items-center justify-center transition-all active:scale-95"
              >
                <X size={18} />
              </button>
            </div>
          </div>
          
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search 180M+ Songs: Bhojpuri, Bollywood, Punjabi, EDM, Pop..."
              className="w-full bg-white border border-gray-200 rounded-2xl py-3 pl-10 pr-4 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#3A125E] shadow-sm"
              value={searchQuery}
              onChange={handleSearch}
            />
          </div>

          {/* Clean Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${selectedCategory === cat.id ? 'bg-[#3A125E] text-white shadow-sm scale-105' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Track List */}
        <div className={`flex-1 overflow-y-auto p-4 flex flex-col gap-3 ${playingTrack ? 'pb-28' : ''}`}>
          {isLoading ? (
            <div className="flex flex-col justify-center items-center h-48 gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3A125E]" />
              <span className="text-xs text-gray-500 font-semibold">Aggregating 180M+ songs from Saavn, iTunes & Audius...</span>
            </div>
          ) : filteredTracks.length === 0 ? (
            <div className="text-center text-gray-500 mt-12 font-medium flex flex-col items-center gap-2">
              <Music size={48} className="text-gray-300" />
              <p className="text-sm font-bold text-gray-700">No tracks found</p>
              <p className="text-xs text-gray-400">Try searching for any song name, singer, or language</p>
            </div>
          ) : (
            filteredTracks.map(track => {
              const trackId = track._id || track.id || track.audio_url;
              const isCurrentPlaying = playingTrack && (playingTrack._id || playingTrack.id || playingTrack.audio_url) === trackId && isPlaying;
              const isFav = favoriteTrackIds.includes(trackId);
              const pinnedInfo = adminPins.find(p => p.trackId === trackId || p.audio_url === track.audio_url);

              return (
                <div 
                  key={trackId} 
                  className={`flex items-center gap-3 bg-white p-3 rounded-2xl shadow-sm border transition-all ${isCurrentPlaying ? 'border-[#3A125E] shadow-md ring-2 ring-purple-100' : 'border-gray-100 hover:shadow-md hover:border-purple-200'}`}
                >
                  {/* Cover & Play button */}
                  <div 
                    className="relative w-14 h-14 rounded-xl overflow-hidden cursor-pointer shrink-0 bg-gray-100 shadow-inner group"
                    onClick={() => togglePlay(track)}
                  >
                    {track.cover_image_url ? (
                      <img src={track.cover_image_url} alt={track.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex justify-center items-center bg-gradient-to-br from-purple-100 to-pink-100">
                        <Music size={22} className="text-[#3A125E]" />
                      </div>
                    )}
                    
                    <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${isCurrentPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                      {isCurrentPlaying ? (
                        <div className="flex items-end gap-0.5 h-4">
                          <span className="w-1 bg-white animate-bounce h-3 rounded-full" />
                          <span className="w-1 bg-pink-300 animate-bounce h-4 rounded-full" style={{ animationDelay: '0.15s' }} />
                          <span className="w-1 bg-white animate-bounce h-2 rounded-full" style={{ animationDelay: '0.3s' }} />
                        </div>
                      ) : (
                        <Play size={22} fill="white" className="text-white ml-0.5" />
                      )}
                    </div>
                  </div>
                  
                  {/* Info */}
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleSelect(track)}>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-bold text-gray-900 text-sm truncate hover:text-[#3A125E] transition-colors">{track.title}</h3>
                      {pinnedInfo && (
                        <span className="flex items-center gap-0.5 bg-amber-50 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-200">
                          🔥 #{pinnedInfo.rank} Trending
                        </span>
                      )}
                      {track.source === 'saavn' && (
                        <span className="flex items-center gap-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-emerald-200">
                          <Radio size={9} /> Saavn HD ({formatTime(track.duration)})
                        </span>
                      )}
                      {track.source === 'audius' && (
                        <span className="flex items-center gap-0.5 bg-purple-50 text-purple-700 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-purple-200">
                          <Zap size={9} /> Audius ({formatTime(track.duration)})
                        </span>
                      )}
                      {track.source === 'itunes' && (
                        <span className="flex items-center gap-0.5 bg-pink-50 text-pink-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-pink-200">
                          <Globe size={9} /> iTunes
                        </span>
                      )}
                      {track.source === 'database' && (
                        <span className="flex items-center gap-0.5 bg-indigo-50 text-[#3A125E] text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-indigo-200">
                          <Database size={9} /> Seenly DB
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-gray-500 truncate mt-0.5">{track.artist}</p>
                  </div>

                  {/* Actions: Admin Pin, Favorite Heart & Use Button */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isAdmin && (
                      <button
                        onClick={(e) => handleAdminTogglePin(e, track)}
                        title={pinnedInfo ? `Pinned at Rank #${pinnedInfo.rank}. Click to edit.` : "Pin to Trending"}
                        className={`p-2 rounded-full transition-all active:scale-90 ${pinnedInfo ? 'bg-amber-100 text-amber-700' : 'bg-gray-50 hover:bg-amber-50 text-gray-400 hover:text-amber-600'}`}
                      >
                        <Pin size={15} fill={pinnedInfo ? "currentColor" : "none"} />
                      </button>
                    )}

                    <button 
                      onClick={(e) => toggleFavorite(e, track)}
                      title={isFav ? "Saved to Favorites" : "Save to Favorites"}
                      className={`p-2 rounded-full transition-all active:scale-90 ${isFav ? 'bg-red-50 text-red-500' : 'bg-gray-50 hover:bg-gray-100 text-gray-400 hover:text-red-400'}`}
                    >
                      <Heart size={16} fill={isFav ? "currentColor" : "none"} />
                    </button>
                    
                    <button 
                      onClick={() => handleSelect(track)}
                      className="px-4 py-2 bg-[#3A125E] hover:bg-[#4d197c] text-white font-bold text-xs rounded-full shadow-sm hover:shadow transition-all active:scale-95 shrink-0"
                    >
                      Use
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ========================================================= */}
        {/* FULL AUDIO PLAYER BAR (DOCK AT BOTTOM WHEN PLAYING) */}
        {/* ========================================================= */}
        {playingTrack && (
          <div className="absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-purple-100 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.15)] flex flex-col gap-2 rounded-t-2xl z-20">
            {/* Scrubber Range */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-gray-500 w-8 text-right">{formatTime(currentTime)}</span>
              <input 
                type="range"
                min={0}
                max={duration || playingTrack.duration || 180}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#3A125E]"
              />
              <span className="text-[10px] font-bold text-gray-500 w-8">{formatTime(duration || playingTrack.duration || 180)}</span>
            </div>

            {/* Controls Bar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {playingTrack.cover_image_url ? (
                  <img src={playingTrack.cover_image_url} alt="Cover" className="w-10 h-10 rounded-lg object-cover border border-purple-200 shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center shrink-0">
                    <Music size={18} className="text-[#3A125E]" />
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="font-bold text-xs text-gray-900 truncate">{playingTrack.title}</h4>
                  <p className="text-[10px] font-semibold text-gray-500 truncate">{playingTrack.artist}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button 
                  onClick={() => togglePlay(playingTrack)}
                  className="w-10 h-10 rounded-full bg-[#3A125E] text-white flex items-center justify-center shadow-md active:scale-95"
                >
                  {isPlaying ? <Pause size={18} fill="white" /> : <Play size={18} fill="white" className="ml-0.5" />}
                </button>
                <button 
                  onClick={() => handleSelect(playingTrack)}
                  className="px-4 py-2 bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold text-xs rounded-full shadow-md active:scale-95"
                >
                  Apply Song
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ADMIN PIN RANK POPUP MODAL */}
        {/* ========================================================= */}
        {editingPinTrack && (
          <div className="fixed inset-0 z-[350] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl border border-amber-200 flex flex-col gap-4 animate-in fade-in zoom-in-95">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-gray-900 text-base flex items-center gap-1.5 text-amber-800">
                  <Pin size={18} className="text-amber-600" /> Set Trending Rank
                </h3>
                <button onClick={() => setEditingPinTrack(null)} className="p-1 text-gray-400 hover:text-gray-600">
                  <X size={18} />
                </button>
              </div>

              <div className="flex items-center gap-3 bg-amber-50 p-2.5 rounded-xl border border-amber-100">
                {editingPinTrack.cover_image_url && (
                  <img src={editingPinTrack.cover_image_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-bold text-xs text-gray-900 truncate">{editingPinTrack.title}</div>
                  <div className="text-[10px] text-gray-500 truncate">{editingPinTrack.artist}</div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-700">Display Rank Position (1 to 20):</label>
                <input 
                  type="number"
                  min={1}
                  max={20}
                  value={pinRankInput}
                  onChange={(e) => setPinRankInput(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3 text-center text-lg font-black text-[#3A125E] focus:outline-none focus:ring-2 focus:ring-[#3A125E]"
                />
                <span className="text-[10px] text-gray-400 text-center">Rank #1 appears at the very top of Trending.</span>
              </div>

              <button 
                onClick={confirmAdminPinRank}
                className="w-full py-3 bg-[#3A125E] hover:bg-[#2e0e4c] text-white font-bold text-sm rounded-xl shadow-lg transition-all active:scale-95"
              >
                Pin as #{pinRankInput} Trending
              </button>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
