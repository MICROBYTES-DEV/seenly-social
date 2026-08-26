/**
 * @project Seenly Social (Dencewance)
 * @component MusicLibrarySelector
 * @description Authentic Seenly Social Music Library with Category Tabs, Auto-DB Sync, iTunes & Supabase Integration
 * @license GPL-3.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, Search, Music, X, Globe, Database, Volume2, Check, Flame, Radio, Sparkles, Disc3 } from 'lucide-react';
import { supabase } from '../supabase';

const API_URL = import.meta.env.VITE_API_URL || 'https://seenly-go-engine.onrender.com';

const CATEGORIES = [
  { id: 'trending', label: '🔥 Trending', query: 'trending' },
  { id: 'bollywood', label: '🇮🇳 Bollywood', query: 'bollywood' },
  { id: 'punjabi', label: '💃 Punjabi Pop', query: 'punjabi' },
  { id: 'hiphop', label: '🎧 Hip Hop', query: 'hip hop' },
  { id: 'edm', label: '⚡ EDM / Dance', query: 'edm dance' },
  { id: 'lofi', label: '🌙 Chill / Lo-Fi', query: 'lofi chill' },
  { id: 'viral', label: '🚀 Viral Hits', query: 'viral reels hits' },
  { id: 'saved', label: '💾 Saved DB', query: '' }
];

export default function MusicLibrarySelector({ isOpen, onClose, onSelect }) {
  const [tracks, setTracks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('trending');
  const [playingId, setPlayingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const audioRef = useRef(new Audio());
  const debounceTimerRef = useRef(null);

  // Auto-Save track to Supabase/DB so site's own library automatically grows
  const saveTrackToDatabase = async (track) => {
    if (!track || !track.audio_url || track.source === 'database') return;
    try {
      // Check if already in Supabase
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
            category: selectedCategory || 'trending',
            source: 'database'
          }
        ]);
        console.log('✅ Track automatically synced to Seenly DB:', track.title);
      }
    } catch (e) {
      console.warn('Auto DB sync note:', e);
    }
  };

  // Load tracks from DB and APIs
  const fetchAllMusic = useCallback(async (query = '', categoryId = 'trending') => {
    setIsLoading(true);
    let allTracks = [];

    // 1. Fetch from Supabase Table
    try {
      let sbQuery = supabase.from('music_library').select('*').limit(50);
      if (query) {
        sbQuery = sbQuery.ilike('title', `%${query}%`);
      } else if (categoryId && categoryId !== 'saved' && categoryId !== 'trending') {
        sbQuery = sbQuery.eq('category', categoryId);
      }
      const { data: dbData } = await sbQuery;
      if (dbData && Array.isArray(dbData)) {
        const sbTracks = dbData.map(t => ({
          ...t,
          _id: `sb_${t.id || t._id}`,
          title: t.title,
          artist: t.artist,
          audio_url: t.audio_url,
          cover_image_url: t.cover_image_url,
          source: 'database'
        }));
        allTracks = [...allTracks, ...sbTracks];
      }
    } catch (e) {
      console.warn('Supabase music fetch note:', e);
    }

    // 2. Fetch from Go/Node Backend API (/api/music)
    try {
      const res = await fetch(`${API_URL}/api/music`);
      if (res.ok) {
        const json = await res.json();
        if (json && json.success && Array.isArray(json.data)) {
          const apiTracks = json.data.map(t => ({
            ...t,
            _id: `api_${t.id || t._id || Math.random()}`,
            title: t.title || 'Track',
            artist: t.artist || 'Artist',
            audio_url: t.audio_url || t.url,
            cover_image_url: t.cover_image_url || t.cover_url || '',
            source: 'database'
          }));
          allTracks = [...allTracks, ...apiTracks];
        }
      }
    } catch (e) {
      console.warn('API music fetch note:', e);
    }

    // 3. If not only "Saved DB", fetch from live iTunes API for rich fresh tracks
    if (categoryId !== 'saved') {
      try {
        const activeCat = CATEGORIES.find(c => c.id === categoryId);
        const term = query || (activeCat ? activeCat.query : 'trending');
        const itunesRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=40`);
        if (itunesRes.ok) {
          const itunesData = await itunesRes.json();
          if (itunesData && Array.isArray(itunesData.results)) {
            const itTracks = itunesData.results.map(t => ({
              _id: `itunes_${t.trackId}`,
              title: t.trackName,
              artist: t.artistName,
              audio_url: t.previewUrl,
              cover_image_url: t.artworkUrl100?.replace('100x100', '300x300') || t.artworkUrl60 || '',
              source: 'itunes'
            }));
            allTracks = [...allTracks, ...itTracks];
          }
        }
      } catch (e) {
        console.warn('iTunes music fetch note:', e);
      }
    }

    // Deduplicate by title + artist
    const seen = new Set();
    const uniqueTracks = [];
    for (const t of allTracks) {
      const key = `${(t.title || '').toLowerCase()}_${(t.artist || '').toLowerCase()}`;
      if (!seen.has(key) && t.audio_url) {
        seen.add(key);
        uniqueTracks.push(t);
      }
    }

    setTracks(uniqueTracks);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchAllMusic('', selectedCategory);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setPlayingId(null);
    }
  }, [isOpen, selectedCategory, fetchAllMusic]);

  // Audio Playback Toggle
  const togglePlay = (track) => {
    const trackId = track._id || track.id;
    const audio = audioRef.current;

    if (playingId === trackId) {
      audio.pause();
      setPlayingId(null);
    } else {
      audio.src = track.audio_url;
      audio.currentTime = 0;
      audio.play().then(() => {
        setPlayingId(trackId);
        // Auto-sync playing track to DB in background
        saveTrackToDatabase(track);
      }).catch(e => {
        console.warn('Audio play error:', e);
        setPlayingId(null);
      });
    }
  };

  // Category Tab Click
  const handleCategoryClick = (cat) => {
    setSelectedCategory(cat.id);
    setSearchQuery('');
    fetchAllMusic('', cat.id);
  };

  // Search input change handler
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
    setPlayingId(null);
    // Auto-save selected track to database
    saveTrackToDatabase(track);
    onSelect(track);
    onClose();
  };

  const filteredTracks = tracks.filter(t => 
    (t.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
    (t.artist || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/70 backdrop-blur-sm z-[300] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={onClose}
      />
      
      {/* Bottom Sheet Modal with Authentic Seenly Social Palette */}
      <div className={`fixed bottom-0 left-0 right-0 max-w-[440px] mx-auto bg-[#FAF7EE] rounded-t-[32px] shadow-[0_-10px_40px_rgba(0,0,0,0.35)] z-[301] transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`} style={{ height: '82vh' }}>
        
        {/* Header */}
        <div className="flex flex-col px-6 pt-4 pb-3 border-b border-gray-200/80 bg-white/70 backdrop-blur rounded-t-[32px] sticky top-0 z-10 gap-3">
          <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto" />
          
          <div className="flex justify-between items-center">
            <h2 className="text-[22px] font-black italic font-serif text-[#2B2315] flex items-center gap-2">
              <Music size={22} className="text-[#3A125E]" /> Music Library
            </h2>
            <button 
              onClick={onClose} 
              className="w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-600 flex items-center justify-center transition-all active:scale-95"
            >
              <X size={18} />
            </button>
          </div>
          
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search trending songs, Bollywood, artists..."
              className="w-full bg-white border border-gray-200 rounded-2xl py-3 pl-10 pr-4 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#3A125E] shadow-sm"
              value={searchQuery}
              onChange={handleSearch}
            />
          </div>

          {/* Category Filter Pills */}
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
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {isLoading ? (
            <div className="flex flex-col justify-center items-center h-48 gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3A125E]" />
              <span className="text-xs text-gray-500 font-semibold">Loading Seenly Music...</span>
            </div>
          ) : filteredTracks.length === 0 ? (
            <div className="text-center text-gray-500 mt-12 font-medium flex flex-col items-center gap-2">
              <Music size={48} className="text-gray-300" />
              <p className="text-sm font-bold text-gray-700">No tracks found</p>
              <p className="text-xs text-gray-400">Try searching for a different song name or category</p>
            </div>
          ) : (
            filteredTracks.map(track => {
              const trackId = track._id || track.id;
              const isPlaying = playingId === trackId;
              return (
                <div 
                  key={trackId} 
                  className={`flex items-center gap-3.5 bg-white p-3 rounded-2xl shadow-sm border transition-all ${isPlaying ? 'border-[#3A125E] shadow-md ring-2 ring-purple-100' : 'border-gray-100 hover:shadow-md hover:border-purple-200'}`}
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
                    
                    <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                      {isPlaying ? (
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
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-gray-900 text-sm truncate hover:text-[#3A125E] transition-colors">{track.title}</h3>
                      {track.source === 'itunes' && (
                        <span className="flex items-center gap-1 bg-pink-50 text-pink-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-pink-200">
                          <Globe size={10} /> iTunes
                        </span>
                      )}
                      {track.source === 'database' && (
                        <span className="flex items-center gap-1 bg-purple-50 text-[#3A125E] text-[10px] font-bold px-2 py-0.5 rounded-full border border-purple-200">
                          <Database size={10} /> Seenly DB
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-gray-500 truncate mt-0.5">{track.artist}</p>
                  </div>
                  
                  {/* Select Button */}
                  <button 
                    onClick={() => handleSelect(track)}
                    className="px-4 py-2 bg-[#3A125E] hover:bg-[#4d197c] text-white font-bold text-xs rounded-full shadow-sm hover:shadow transition-all active:scale-95 shrink-0"
                  >
                    Use
                  </button>
                </div>
              );
            })
          )}
        </div>
        
      </div>
    </>
  );
}
