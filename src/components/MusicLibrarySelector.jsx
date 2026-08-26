/**
 * @project Seenly Social (Dencewance)
 * @component MusicLibrarySelector
 * @description Modern TikTok-Style Music & Sound Library with Live Search, iTunes & DB Sync, Audio Trimmer & Segment Picker
 * @license GPL-3.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, Pause, Search, Music, X, Globe, Database, Volume2, 
  Scissors, Check, Upload, Sparkles, Disc3, Radio, Flame
} from 'lucide-react';
import { supabase } from '../supabase';

const GENRE_TAGS = [
  { id: 'trending', label: '🔥 Trending', query: 'trending' },
  { id: 'bollywood', label: '🇮🇳 Bollywood', query: 'bollywood' },
  { id: 'punjabi', label: '💃 Punjabi Pop', query: 'punjabi' },
  { id: 'hiphop', label: '🎧 Hip Hop', query: 'hip hop' },
  { id: 'edm', label: '⚡ EDM / Dance', query: 'edm dance' },
  { id: 'lofi', label: '🌙 Chill / Lo-Fi', query: 'lofi chill' },
  { id: 'viral', label: '🚀 Viral Reels', query: 'viral hits' }
];

export default function MusicLibrarySelector({ isOpen, onClose, onSelect }) {
  const [tracks, setTracks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState('trending');
  const [playingId, setPlayingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(30);

  // Trimmer / Segment Picker State
  const [trimmingTrack, setTrimmingTrack] = useState(null);
  const [trimStartTime, setTrimStartTime] = useState(0);
  const [trimLength, setTrimLength] = useState(15); // 15s or 30s
  
  const audioRef = useRef(new Audio());
  const debounceTimerRef = useRef(null);

  // Fetch tracks from iTunes + Supabase
  const searchMusic = useCallback(async (query = 'trending') => {
    setIsLoading(true);
    try {
      // 1. Supabase Database Tracks
      let dbFormatted = [];
      try {
        let dbQuery = supabase.from('music_library').select('*').limit(20);
        if (query && query !== 'trending') {
          dbQuery = dbQuery.ilike('title', `%${query}%`);
        }
        const { data: dbData } = await dbQuery;
        if (dbData && Array.isArray(dbData)) {
          dbFormatted = dbData.map(t => ({
            ...t,
            _id: `db_${t.id || t._id}`,
            title: t.title || 'Untitled Track',
            artist: t.artist || 'Original Creator',
            audio_url: t.audio_url || t.url,
            cover_image_url: t.cover_image_url || t.cover_url || '',
            source: 'database'
          }));
        }
      } catch (dbErr) {
        console.warn('Supabase music fetch note:', dbErr);
      }

      // 2. iTunes Public API
      let itunesFormatted = [];
      try {
        const searchTerm = encodeURIComponent(query || 'trending');
        const res = await fetch(`https://itunes.apple.com/search?term=${searchTerm}&entity=song&limit=40`);
        if (res.ok) {
          const json = await res.json();
          if (json && Array.isArray(json.results)) {
            itunesFormatted = json.results.map(t => ({
              _id: `itunes_${t.trackId}`,
              title: t.trackName || 'Song',
              artist: t.artistName || 'Artist',
              audio_url: t.previewUrl,
              cover_image_url: t.artworkUrl100?.replace('100x100', '300x300') || t.artworkUrl60 || '',
              duration: 30, // iTunes previews are 30s
              source: 'itunes'
            }));
          }
        }
      } catch (itunesErr) {
        console.warn('iTunes API fetch note:', itunesErr);
      }

      setTracks([...dbFormatted, ...itunesFormatted]);
    } catch (err) {
      console.error('Error in searchMusic:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    if (isOpen) {
      searchMusic('trending');
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setPlayingId(null);
      setTrimmingTrack(null);
    }
  }, [isOpen, searchMusic]);

  // Handle Search Input with Debounce
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      searchMusic(val.trim() || 'trending');
    }, 400);
  };

  // Handle Genre Pill Click
  const handleGenreClick = (genre) => {
    setActiveGenre(genre.id);
    setSearchQuery('');
    searchMusic(genre.query);
  };

  // Audio Playback Listener
  useEffect(() => {
    const audio = audioRef.current;
    
    const handleTimeUpdate = () => {
      if (audio.duration) {
        setAudioProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    
    const handleEnded = () => {
      setPlayingId(null);
      setAudioProgress(0);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
    };
  }, []);

  // Toggle Song Audio Playback
  const togglePlay = (track) => {
    const trackId = track._id || track.id;
    const audio = audioRef.current;

    if (playingId === trackId) {
      audio.pause();
      setPlayingId(null);
    } else {
      if (audio.src !== track.audio_url) {
        audio.src = track.audio_url;
      }
      audio.currentTime = 0;
      audio.play().then(() => {
        setPlayingId(trackId);
        setAudioDuration(audio.duration || 30);
      }).catch(err => {
        console.warn('Playback blocked or failed:', err);
      });
    }
  };

  // Open Trimmer / Segment Chooser
  const openTrimmer = (track) => {
    const audio = audioRef.current;
    if (audio.src !== track.audio_url) {
      audio.src = track.audio_url;
    }
    audio.currentTime = 0;
    audio.play().catch(e => console.log(e));
    setPlayingId(track._id || track.id);
    setTrimmingTrack(track);
    setTrimStartTime(0);
  };

  // Handle Trim Slider Change
  const handleTrimChange = (newStart) => {
    setTrimStartTime(newStart);
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = newStart;
      if (audio.paused) {
        audio.play().catch(e => console.log(e));
        setPlayingId(trimmingTrack?._id || trimmingTrack?.id);
      }
    }
  };

  // Confirm Selection and Attach to Video
  const confirmSelection = (track, startTime = 0, length = 15) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setPlayingId(null);
    onSelect({
      ...track,
      startTime: startTime,
      duration: length,
      title: track.title,
      artist: track.artist,
      audio_url: track.audio_url,
      cover_image_url: track.cover_image_url
    });
    onClose();
  };

  // Custom Local Audio File Upload
  const handleLocalAudioUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const customTrack = {
      _id: `local_${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, "") || 'My Custom Audio',
      artist: 'Local Device',
      audio_url: url,
      duration: 30,
      source: 'local'
    };
    openTrimmer(customTrack);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-end md:items-center justify-center p-0 md:p-4 select-none">
      
      {/* Modal Card */}
      <div className="relative w-full h-[90vh] md:max-w-[480px] md:h-[750px] bg-[#120824] text-white rounded-t-[32px] md:rounded-[32px] border border-purple-500/30 shadow-[0_0_60px_rgba(168,85,247,0.35)] flex flex-col overflow-hidden">

        {/* Top Header */}
        <div className="px-5 pt-4 pb-3 bg-[#190c33] border-b border-purple-500/20 flex flex-col gap-3">
          <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto md:hidden" />
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-md">
                <Music size={18} className="text-white" />
              </div>
              <div>
                <h2 className="text-base font-black text-white tracking-wide">Music & Sounds</h2>
                <p className="text-[11px] text-purple-300 font-medium">Add trending tracks to your video</p>
              </div>
            </div>

            <button 
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 transition-all active:scale-95"
            >
              <X size={18} />
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 text-purple-300" size={16} />
            <input 
              type="text" 
              placeholder="Search songs, artists, Bollywood, EDM..."
              className="w-full bg-white/10 border border-purple-500/30 rounded-2xl py-2.5 pl-10 pr-4 text-xs font-semibold text-white placeholder:text-white/40 focus:outline-none focus:border-pink-500 shadow-inner"
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>

          {/* Genre / Trending Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {GENRE_TAGS.map(g => (
              <button
                key={g.id}
                onClick={() => handleGenreClick(g)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${activeGenre === g.id ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md scale-105' : 'bg-white/10 text-purple-200 hover:bg-white/20'}`}
              >
                {g.label}
              </button>
            ))}
            
            {/* Upload Custom Audio Button */}
            <label className="px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap bg-purple-900/60 border border-purple-400/40 text-purple-300 hover:bg-purple-800 cursor-pointer flex items-center gap-1">
              <Upload size={11} /> Upload MP3
              <input type="file" accept="audio/*" onChange={handleLocalAudioUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* ========================================================= */}
        {/* VIEW 1: SONG LIST */}
        {/* ========================================================= */}
        {!trimmingTrack ? (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5 no-scrollbar">
            {isLoading ? (
              <div className="flex flex-col justify-center items-center h-48 gap-3">
                <div className="w-8 h-8 rounded-full border-2 border-pink-500 border-t-transparent animate-spin" />
                <span className="text-xs text-purple-300 font-medium">Finding hot tracks...</span>
              </div>
            ) : tracks.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-gray-400 gap-2">
                <Disc3 size={40} className="text-purple-400/50" />
                <p className="text-xs font-semibold">No matching songs found</p>
              </div>
            ) : (
              tracks.map(track => {
                const trackId = track._id || track.id;
                const isPlaying = playingId === trackId;
                return (
                  <div 
                    key={trackId}
                    className={`flex items-center gap-3.5 p-3 rounded-2xl border transition-all ${isPlaying ? 'bg-purple-900/40 border-pink-500/60 shadow-[0_0_20px_rgba(236,72,153,0.25)]' : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-purple-500/30'}`}
                  >
                    {/* Album Cover with Play/Pause Indicator */}
                    <div 
                      onClick={() => togglePlay(track)}
                      className="relative w-12 h-12 rounded-xl overflow-hidden cursor-pointer shrink-0 bg-purple-950 flex items-center justify-center group"
                    >
                      {track.cover_image_url ? (
                        <img src={track.cover_image_url} alt={track.title} className="w-full h-full object-cover" />
                      ) : (
                        <Music size={20} className="text-purple-400" />
                      )}
                      
                      <div className={`absolute inset-0 bg-black/50 flex items-center justify-center transition-all ${isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                        {isPlaying ? (
                          <div className="flex items-end gap-0.5 h-4">
                            <span className="w-1 bg-pink-400 animate-bounce h-3 rounded-full" />
                            <span className="w-1 bg-cyan-400 animate-bounce h-4 rounded-full" style={{ animationDelay: '0.15s' }} />
                            <span className="w-1 bg-pink-400 animate-bounce h-2 rounded-full" style={{ animationDelay: '0.3s' }} />
                          </div>
                        ) : (
                          <Play size={18} fill="white" className="text-white ml-0.5" />
                        )}
                      </div>
                    </div>

                    {/* Track Info */}
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openTrimmer(track)}>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-white text-sm truncate hover:text-pink-400 transition-colors">
                          {track.title}
                        </h4>
                        {track.source === 'itunes' && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/30 shrink-0">
                            HQ
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 font-medium truncate mt-0.5">
                        {track.artist}
                      </p>
                    </div>

                    {/* Action Buttons: Trim or Quick Use */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button 
                        onClick={() => openTrimmer(track)}
                        title="Trim audio segment"
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-purple-200 transition-all active:scale-95"
                      >
                        <Scissors size={15} />
                      </button>
                      
                      <button 
                        onClick={() => confirmSelection(track, 0, 15)}
                        className="px-3 py-1.5 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1"
                      >
                        <Check size={13} /> Use
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* ========================================================= */
          /* VIEW 2: TIKTOK STYLE AUDIO TRIMMER & SEGMENT PICKER */
          /* ========================================================= */
          <div className="flex-1 p-5 flex flex-col justify-between overflow-y-auto bg-gradient-to-b from-[#190c33] to-[#0d051c]">
            
            {/* Track Header Card */}
            <div className="flex items-center gap-4 bg-white/10 p-4 rounded-2xl border border-purple-500/30">
              <img 
                src={trimmingTrack.cover_image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150'} 
                alt="Track" 
                className="w-16 h-16 rounded-xl object-cover shadow-md"
              />
              <div className="flex-1 min-w-0">
                <h3 className="font-extrabold text-base text-white truncate">{trimmingTrack.title}</h3>
                <p className="text-xs text-purple-300 font-medium truncate">{trimmingTrack.artist}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-pink-500/30 text-pink-200 border border-pink-500/40">
                    Segment: {trimStartTime}s - {trimStartTime + trimLength}s
                  </span>
                </div>
              </div>
            </div>

            {/* Trimming Waveform Scrubber */}
            <div className="my-6 flex flex-col gap-3 bg-black/40 p-4 rounded-2xl border border-white/10">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-300">
                <span className="flex items-center gap-1.5 text-pink-400">
                  <Scissors size={14} /> Drag to choose song part:
                </span>
                <span className="font-mono text-purple-300">{trimStartTime}s / 30s</span>
              </div>

              {/* Waveform Visualization Bars */}
              <div className="relative w-full h-14 bg-purple-950/60 rounded-xl overflow-hidden flex items-center justify-around px-2 border border-purple-500/30">
                {Array.from({ length: 32 }).map((_, i) => {
                  const barHeight = Math.sin(i * 0.4) * 20 + 24;
                  const isInSelectedWindow = i >= (trimStartTime / 30) * 32 && i <= ((trimStartTime + trimLength) / 30) * 32;
                  return (
                    <div 
                      key={i} 
                      className={`w-1 rounded-full transition-all ${isInSelectedWindow ? 'bg-gradient-to-t from-pink-500 to-cyan-400 shadow-[0_0_8px_rgba(236,72,153,0.8)]' : 'bg-white/20'}`}
                      style={{ height: `${barHeight}px` }}
                    />
                  );
                })}
              </div>

              {/* Start Slider */}
              <input 
                type="range"
                min="0"
                max={Math.max(0, 30 - trimLength)}
                step="1"
                value={trimStartTime}
                onChange={(e) => handleTrimChange(Number(e.target.value))}
                className="w-full accent-pink-500 cursor-pointer h-2 bg-white/20 rounded-lg"
              />

              {/* Duration Length Selector (15s vs 30s) */}
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setTrimLength(15)}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${trimLength === 15 ? 'bg-pink-600 text-white shadow-md' : 'bg-white/10 text-gray-400'}`}
                >
                  15 Seconds Clip
                </button>
                <button
                  onClick={() => setTrimLength(30)}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${trimLength === 30 ? 'bg-pink-600 text-white shadow-md' : 'bg-white/10 text-gray-400'}`}
                >
                  30 Seconds Clip
                </button>
              </div>
            </div>

            {/* Bottom Trimmer Actions */}
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setTrimmingTrack(null)}
                className="w-1/3 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-xs font-bold text-gray-300 transition-all"
              >
                Back to List
              </button>
              <button 
                onClick={() => confirmSelection(trimmingTrack, trimStartTime, trimLength)}
                className="flex-1 py-3.5 bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-extrabold text-xs rounded-2xl shadow-[0_0_25px_rgba(236,72,153,0.5)] flex items-center justify-center gap-2 transition-all active:scale-98"
              >
                <Check size={16} /> Apply Song to Video
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
