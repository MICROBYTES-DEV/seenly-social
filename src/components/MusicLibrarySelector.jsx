/**
 * @project Seenly Social (Dencewance)
 * @component MusicLibrarySelector
 * @description Master Music Library with Bhojpuri Hits, Infinite/Load More Pagination, Strict Round-Robin Interleaving, Smart Memory Cache Cleanup, 100% White-Label (Admin Only Dev Badges) & High-Contrast Apply Button
 * @license GPL-3.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  Play, Pause, Search, Music, X, Globe, Database, Heart, Volume2, 
  Check, Flame, Sparkles, Disc3, ShieldCheck, Pin, PinOff, Sliders, ChevronRight, ChevronDown, Radio, Zap, Layers, RefreshCw, PlusCircle, SkipBack, SkipForward, Repeat, Repeat1, Video, Bookmark
} from 'lucide-react';
import { supabase } from '../supabase';
import { featureStorageService } from '../services/featureStorageService';
import { 
  getUserMusicVector, recordMusicActivity, getAdminTrendingPins, 
  fetchMasterAdminTrendingPins, saveAdminTrendingPins,
  calculateTrackScore, rankTracksHybrid
} from '../utils/musicAlgorithmVector';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

const CATEGORIES = [
  // Primary Core Genres (Instant 1-Tap Access)
  { id: 'all', label: '🌟 All', query: 'Bollywood Bhojpuri Trending 2025' },
  { id: 'trending', label: '⚡ Trending', query: 'Trending Hits 2025' },
  { id: 'remix', label: '🚀 Viral Remixes', query: 'Remix Hindi DJ Hits' },
  { id: '30s', label: '⏱️ 30s Songs', query: 'Top Hits Worldwide Pop Bollywood' },
  { id: 'bollywood', label: '🇮🇳 Bollywood', query: 'Bollywood 2025' },
  { id: 'bhojpuri', label: '🔥 Bhojpuri', query: 'Bhojpuri Hits' },
  { id: 'punjabi', label: '💃 Punjabi', query: 'Punjabi Hits' },
  { id: 'favorites', label: '❤️ Favorites', query: '' },

  // Secondary Styles & Moods (Clean "More" Menu)
  { id: 'lofi', label: '🌙 Lo-Fi / Chill', query: 'Hindi Lo-Fi', isMore: true },
  { id: 'hiphop', label: '🎧 Hip Hop', query: 'Indian Hip Hop', isMore: true },
  { id: 'edm', label: '⚡ EDM / Dance', query: 'EDM Party', isMore: true },
  { id: 'saved', label: '💾 Platform DB', query: '', isMore: true }
];

function decodeHtml(html) {
  if (!html) return '';
  const txt = document.createElement('textarea');
  txt.innerHTML = html;
  return txt.value;
}

// High-Speed Direct Fetcher (Fast 3.5s Timeout, Zero Proxy Lag)
async function fetchSafeJson(targetUrl, timeoutMs = 3500) {
  try {
    const res = await fetch(targetUrl, { signal: AbortSignal.timeout(timeoutMs) });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {}
  return null;
}

// Strict Round-Robin Interleaving: 1 from Saavn, 1 from iTunes, 1 from Audius, 1 from DB...
function interleaveRoundRobin(arrays) {
  const result = [];
  const valid = arrays.filter(a => Array.isArray(a) && a.length > 0);
  if (valid.length === 0) return result;

  const maxLen = Math.max(...valid.map(a => a.length));
  for (let i = 0; i < maxLen; i++) {
    for (const arr of valid) {
      if (i < arr.length) {
        result.push(arr[i]);
      }
    }
  }
  return result;
}

export default function MusicLibrarySelector({ isOpen, onClose, onOpen, onSelect, mode = 'create' }) {
  const [tracks, setTracks] = useState([]);
  const [displayLimit, setDisplayLimit] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [playingTrack, setPlayingTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopMode, setLoopMode] = useState(() => sessionStorage.getItem('music_lib_loop') || 'none'); // 'none', 'all', 'one'
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingSongs, setIsRefreshingSongs] = useState(false);

  const handleManualRefreshSongs = async () => {
    if (isRefreshingSongs) return;
    setIsRefreshingSongs(true);
    try {
      await fetchAllMusic(searchQuery, selectedCategory, false);
    } finally {
      setTimeout(() => setIsRefreshingSongs(false), 600);
    }
  };
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Grouped Categories for clean & simple UI
  const primaryCategories = useMemo(() => CATEGORIES.filter(c => !c.isMore), []);
  const moreCategories = useMemo(() => CATEGORIES.filter(c => c.isMore), []);
  const activeMoreCategory = useMemo(() => moreCategories.find(c => c.id === selectedCategory), [selectedCategory, moreCategories]);

  // Admin and Favorites State
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPins, setAdminPins] = useState([]);
  const [editingPinTrack, setEditingPinTrack] = useState(null);
  const [pinRankInput, setPinRankInput] = useState(1);

  const [favoriteTrackIds, setFavoriteTrackIds] = useState([]);
  const [savedCloudIds, setSavedCloudIds] = useState([]);
  const [savingTrackId, setSavingTrackId] = useState('');

  const audioRef = useRef(new Audio());
  const debounceTimerRef = useRef(null);
  const infiniteScrollSentinelRef = useRef(null);

  useEffect(() => { sessionStorage.setItem('music_lib_loop', loopMode); }, [loopMode]);

  // Check Admin Status & Load Admin Pins + Cloud Saved Music
  useEffect(() => {
    const userRole = String(localStorage.getItem('userRole') || '').toLowerCase();
    const userEmail = String(localStorage.getItem('userEmail') || '').toLowerCase();
    setIsAdmin(userRole === 'superadmin' || userEmail === 'vipno1official@gmail.com' || userEmail === 'preetam638863@gmail.com');
    setAdminPins(getAdminTrendingPins());
    
    fetchMasterAdminTrendingPins().then(cloudPins => {
      if (Array.isArray(cloudPins) && cloudPins.length > 0) {
        setAdminPins(cloudPins);
      }
    });

    const uid = localStorage.getItem('adminId');
    if (isOpen && uid) {
      featureStorageService.getSavedMusic(uid).then(rows => {
        const ids = (rows || []).map(r => String(r.track_id || r.id));
        setSavedCloudIds(ids);
        setFavoriteTrackIds(ids);
      }).catch(() => {});
    }
  }, [isOpen]);

  // Smart RAM Cache & Memory Cleanup (Prevents Chrome Tab Lag / Crash)
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  // Filtered tracks reference for next/prev
  const filteredTracks = useMemo(() => {
    if (!searchQuery) return tracks;
    const query = searchQuery.toLowerCase().trim();
    const queryWords = query.split(/\s+/).filter(w => w.length > 1);
    
    return tracks.filter(t => {
      const title = (t.title || '').toLowerCase();
      const artist = (t.artist || '').toLowerCase();
      const fullText = `${title} ${artist}`;
      
      // Exact substring match
      if (fullText.includes(query)) return true;
      
      // Fuzzy/Word match (at least one word matches)
      for (const word of queryWords) {
        if (fullText.includes(word)) return true;
      }
      return false;
    });
  }, [tracks, searchQuery]);

  // Track Audio Time Updates and Loop Logic
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      if (loopMode === 'one') {
        audio.currentTime = 0;
        audio.play().catch(console.error);
      } else if (loopMode === 'all' && playingTrack) {
        // Find next track
        const currentIndex = filteredTracks.findIndex(t => (t._id || t.id || t.audio_url) === (playingTrack._id || playingTrack.id || playingTrack.audio_url));
        if (currentIndex !== -1 && filteredTracks.length > 0) {
          const nextIndex = (currentIndex + 1) % filteredTracks.length;
          const nextTrack = filteredTracks[nextIndex];
          setPlayingTrack(nextTrack);
          audio.src = nextTrack.audio_url;
          audio.currentTime = 0;
          audio.play().then(() => setIsPlaying(true)).catch(console.error);
        } else {
          setIsPlaying(false);
          setCurrentTime(0);
        }
      } else {
        setIsPlaying(false);
        setCurrentTime(0);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, [loopMode, playingTrack, filteredTracks]);

  // Universal Persist & Save to Database on Heart/Use/Pin
  const persistTrackToDatabase = async (track, action = 'save') => {
    if (!track || !track.audio_url) return;
    
    // 1. Save to Supabase table
    try {
      await supabase.from('music_library').upsert([
        {
          title: track.title || 'Untitled Track',
          artist: track.artist || 'Artist',
          audio_url: track.audio_url,
          cover_image_url: track.cover_image_url || '',
          category: selectedCategory || 'all',
          duration: track.duration || 180,
          source: 'database'
        }
      ], { onConflict: 'audio_url' });
    } catch (e) {
      console.warn('Supabase persist note:', e);
    }

    // 2. Save to Go Backend API
    try {
      fetch(`${API_URL}/api/music`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: track.title,
          artist: track.artist,
          audio_url: track.audio_url,
          cover_image_url: track.cover_image_url,
          duration: track.duration || 180,
          source: 'database'
        })
      }).catch(() => {});
    } catch (e) {}

    // 3. Record Vector Activity
    recordMusicActivity(track, action === 'heart' ? 'favorite' : 'use_in_clips');
  };

  // Toggle Cloud Save Music (100% Cloud-side Supabase `saved_music`, zero localStorage reliance)
  const toggleFavorite = async (e, track) => {
    e.stopPropagation();
    const uid = localStorage.getItem('adminId');
    const uname = localStorage.getItem('userHandle') || 'user';
    if (!uid) {
      window.alert('Please sign in to save music to your cloud account.');
      return;
    }

    const trackId = String(track._id || track.id || track.audio_url || track.title);
    const isAlreadySaved = savedCloudIds.includes(trackId) || favoriteTrackIds.includes(trackId);
    setSavingTrackId(trackId);

    try {
      if (isAlreadySaved) {
        const ok = await featureStorageService.unsaveMusic(uid, trackId, uname);
        if (ok) {
          setSavedCloudIds(prev => prev.filter(id => id !== trackId));
          setFavoriteTrackIds(prev => prev.filter(id => id !== trackId));
        }
      } else {
        const ok = await featureStorageService.saveMusic({ userId: uid, username: uname, track });
        await persistTrackToDatabase(track, 'heart');
        if (ok) {
          setSavedCloudIds(prev => [...prev, trackId]);
          setFavoriteTrackIds(prev => [...prev, trackId]);
        }
      }
    } finally {
      setSavingTrackId('');
    }
  };

  // Admin Pin / Unpin to Trending
  const handleAdminTogglePin = async (e, track) => {
    e.stopPropagation();
    const trackId = track._id || track.id || track.audio_url;
    const existingIndex = adminPins.findIndex(p => p.trackId === trackId || p.audio_url === track.audio_url);

    if (existingIndex >= 0) {
      const updatedPins = adminPins.filter((_, idx) => idx !== existingIndex);
      setAdminPins(updatedPins);
      await saveAdminTrendingPins(updatedPins);
      // Immediately refresh list
      setTracks(prev => {
        const nonPinned = prev.filter(t => t.audio_url !== track.audio_url && t._id !== trackId);
        return nonPinned;
      });
    } else {
      setEditingPinTrack(track);
      setPinRankInput(adminPins.length + 1);
    }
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
    await persistTrackToDatabase(editingPinTrack, 'pin');
    
    // Immediately move pinned track to top of visible list
    setTracks(prev => {
      const remaining = prev.filter(t => t.audio_url !== editingPinTrack.audio_url && t._id !== trackId);
      const pinnedObj = {
        ...editingPinTrack,
        rank: newPin.rank,
        is_pinned: true
      };
      return [pinnedObj, ...remaining];
    });

    setEditingPinTrack(null);
  };

  // Multi-Engine Fetch with Robust JioSaavn, iTunes, Audius & DB
  const fetchAllMusic = useCallback(async (query = '', categoryId = 'all', append = false) => {
    setIsLoading(true);
    if (!append) {
      setDisplayLimit(25); // Reset page limit only on fresh search
    }

    if (categoryId === 'favorites') {
      try {
        const storedFavorites = JSON.parse(localStorage.getItem('seenly_favorite_objects') || '[]');
        setTracks(storedFavorites);
        setIsLoading(false);
        return;
      } catch (e) {}
    }

    const activeCat = CATEGORIES.find(c => c.id === categoryId);
    const rawQuery = query.trim();
    // For append, optionally append a random letter/number to mix up generic queries if no raw query
    const randomize = append && !rawQuery ? ` ${Math.random().toString(36).substring(2, 4)}` : '';
    
    let baseSaavnQuery = activeCat ? activeCat.query : 'Bhojpuri Bollywood Hindi Hits 2025';
    let baseAudiusQuery = activeCat?.id === 'bhojpuri' ? 'bhojpuri' : activeCat?.id === 'edm' ? 'dance' : activeCat?.id === 'lofi' ? 'chill' : activeCat?.id === 'remix' ? 'remix' : 'trending';
    let baseItunesQuery = 'Top Trending Hits Bollywood English Pop';

    if (categoryId === 'all' && !rawQuery) {
      // Diverse mix for 'All' category (Saavn + Audius)
      const mixOptions = ['Bhojpuri Hits', 'Bollywood 2025', 'Punjabi Hits', 'Trending Hindi 2025', 'Haryanvi Hits'];
      baseSaavnQuery = mixOptions[Math.floor(Math.random() * mixOptions.length)];
      baseAudiusQuery = 'trending';
    }

    if (categoryId === '30s' && !rawQuery) {
      const itunesMix = ['Bollywood Hits', 'Top 50 Pop', 'Punjabi Pop', 'Viral English', 'Top Hits India'];
      baseItunesQuery = itunesMix[Math.floor(Math.random() * itunesMix.length)];
    }

    const saavnSearchTerm = rawQuery || (baseSaavnQuery + randomize);
    const itunesSearchTerm = rawQuery || (baseItunesQuery + randomize);
    const audiusTerm = rawQuery || (baseAudiusQuery + randomize);
    
    // Unlimited Pagination helpers (Increments offset dynamically on "Show More")
    const saavnPage = append ? Math.floor(Math.random() * 10) + 2 : 1;
    const itunesOffset = append ? Math.floor(Math.random() * 200) + 50 : 0;
    const audiusOffset = append ? Math.floor(Math.random() * 100) + 30 : 0;

    // PARALLEL CONCURRENT FETCH ACROSS STABLE ENGINES (ULTRA FAST < 300ms)
    const [saavnResult, remixResult, audiusResult, itunesResult, dbResult] = await Promise.allSettled([
      // 1. ENGINE 1: JioSaavn Full-Length HD (Active in All categories EXCEPT 30s Songs)
      (async () => {
        if (categoryId === 'saved' || categoryId === '30s') return [];
        try {
          const sJson = await fetchSafeJson(`https://saavn-api-eight.vercel.app/api/search/songs?query=${encodeURIComponent(saavnSearchTerm)}&page=${saavnPage}&limit=40`, 4000);
          const sResults = sJson?.data?.results || sJson?.results || [];
          if (Array.isArray(sResults) && sResults.length > 0) {
            return sResults.map(s => {
              const dlArr = s.downloadUrl || [];
              const audio = dlArr[dlArr.length - 1]?.url || dlArr[dlArr.length - 2]?.url || dlArr[0]?.url || s.url;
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
                source_label: 'Full Song HD',
                is_full_length: true
              };
            }).filter(t => !!t.audio_url);
          }
        } catch (err) {}
        return [];
      })(),

      // 2. ENGINE 2: Viral Remixes & Mashups Pipeline (DJ Remixes, Mashups, Sped Up)
      (async () => {
        if (categoryId === 'saved' || categoryId === '30s') return [];
        const remixQuery = rawQuery ? `${rawQuery} Remix` : (categoryId === 'remix' ? 'DJ Remix' : 'Viral Mashup Hindi');
        try {
          const rJson = await fetchSafeJson(`https://saavn-api-eight.vercel.app/api/search/songs?query=${encodeURIComponent(remixQuery)}&page=${saavnPage}&limit=30`, 4000);
          const rResults = rJson?.data?.results || rJson?.results || [];
          if (Array.isArray(rResults) && rResults.length > 0) {
            return rResults.map(s => {
              const dlArr = s.downloadUrl || [];
              const audio = dlArr[dlArr.length - 1]?.url || dlArr[dlArr.length - 2]?.url || dlArr[0]?.url || s.url;
              const imgArr = s.image || [];
              const img = imgArr[imgArr.length - 1]?.url || imgArr[0]?.url || '';
              const artistStr = s.artists?.primary?.map(a => a.name).join(', ') || (typeof s.artist === 'string' ? s.artist : 'Remix Artist');

              return {
                _id: `remix_${s.id}`,
                title: decodeHtml(s.name || s.title || 'Song'),
                artist: decodeHtml(artistStr),
                audio_url: audio,
                cover_image_url: img,
                duration: Number(s.duration) || 180,
                source: 'remix',
                source_label: 'Viral Remix HD',
                is_full_length: true
              };
            }).filter(t => !!t.audio_url);
          }
        } catch (e) {}
        return [];
      })(),

      // 3. ENGINE 3: Audius Web3 Open Protocol (Active in All categories EXCEPT 30s Songs)
      (async () => {
        if (categoryId === 'saved' || categoryId === '30s') return [];
        try {
          const aJson = await fetchSafeJson(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(audiusTerm)}&app_name=SEENLY_SOCIAL&limit=35&offset=${audiusOffset}`, 3500);
          if (Array.isArray(aJson?.data) && aJson.data.length > 0) {
            return aJson.data.map(t => ({
              _id: `audius_${t.id}`,
              title: t.title || 'Track',
              artist: t.user?.name || 'Audius Artist',
              audio_url: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=SEENLY_SOCIAL`,
              cover_image_url: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '',
              duration: Number(t.duration) || 180,
              source: 'audius',
              source_label: 'Audius Web3',
              is_full_length: true
            })).filter(t => !!t.audio_url);
          }
        } catch (aErr) {}
        return [];
      })(),

      // 4. ENGINE 4: Apple iTunes 30s Catalog (Active ONLY in 30s Songs category)
      (async () => {
        if (categoryId !== '30s') return [];
        try {
          const itJson = await fetchSafeJson(`https://itunes.apple.com/search?term=${encodeURIComponent(itunesSearchTerm)}&country=in&entity=song&limit=50&offset=${itunesOffset}`, 3000);
          const rawItunes = itJson?.results || [];

          return rawItunes.map(t => ({
            _id: `itunes_${t.trackId}`,
            title: decodeHtml(t.trackName || 'Song'),
            artist: decodeHtml(t.artistName || 'Artist'),
            audio_url: t.previewUrl,
            cover_image_url: (t.artworkUrl100 || '').replace('100x100', '480x480'),
            duration: 30,
            source: 'itunes',
            source_label: '30s Preview',
            is_full_length: false
          })).filter(t => !!t.audio_url);
        } catch (e) {
          return [];
        }
      })(),

      // 5. ENGINE 5: Supabase & Go DB Curated Library
      (async () => {
        try {
          let sbQuery = supabase.from('music_library').select('*').limit(40);
          if (rawQuery) {
            sbQuery = sbQuery.ilike('title', `%${rawQuery}%`);
          } else if (categoryId && categoryId !== 'saved' && categoryId !== 'all') {
            sbQuery = sbQuery.eq('category', categoryId);
          }
          const { data: dbData } = await sbQuery;
          if (dbData && Array.isArray(dbData)) {
            return dbData.map(t => ({
              ...t,
              _id: `sb_${t.id || t._id}`,
              title: t.title,
              artist: t.artist,
              audio_url: t.audio_url,
              cover_image_url: t.cover_image_url,
              duration: t.duration || 180,
              source: 'database',
              source_label: 'Platform DB'
            }));
          }
        } catch (e) {}
        return [];
      })()
    ]);

    const saavnTracks = saavnResult.status === 'fulfilled' && Array.isArray(saavnResult.value) ? saavnResult.value : [];
    const remixTracks = remixResult.status === 'fulfilled' && Array.isArray(remixResult.value) ? remixResult.value : [];
    const audiusTracks = audiusResult.status === 'fulfilled' && Array.isArray(audiusResult.value) ? audiusResult.value : [];
    const itunesTracks = itunesResult.status === 'fulfilled' && Array.isArray(itunesResult.value) ? itunesResult.value : [];
    const dbTracks = dbResult.status === 'fulfilled' && Array.isArray(dbResult.value) ? dbResult.value : [];

    // 🔄 STRICT ROUND-ROBIN INTERLEAVING: 1 from Saavn, 1 from Remix, 1 from Audius, 1 from iTunes, 1 from DB...
    const interleavedList = interleaveRoundRobin([saavnTracks, remixTracks, audiusTracks, itunesTracks, dbTracks]);

    // Deduplicate without breaking Round-Robin order
    const seen = new Set();
    const uniqueInterleaved = [];
    for (const t of interleavedList) {
      const key = `${(t.title || '').toLowerCase()}_${(t.artist || '').toLowerCase()}`;
      if (!seen.has(key) && !seen.has(t.audio_url) && t.audio_url) {
        seen.add(key);
        seen.add(t.audio_url);
        uniqueInterleaved.push(t);
      }
    }
    
    // 🧠 SEENLY ALGORITHMIC RANKING & HYBRID VECTOR SCORING
    const userVector = getUserMusicVector();
    const rankedList = rankTracksHybrid(uniqueInterleaved, adminPins, userVector);

    // Auto-mark Algorithmic "For You" picks based on user preferences
    rankedList.forEach(t => {
      const score = calculateTrackScore(t, adminPins, userVector);
      if (score >= 80) {
        t.is_algo_recommended = true;
      }
    });

    const finalNewTracks = rankedList;

    if (append) {
      setTracks(prev => {
        const existingUrls = new Set(prev.map(t => t.audio_url));
        const filteredNew = finalNewTracks.filter(t => !existingUrls.has(t.audio_url));
        return [...prev, ...filteredNew];
      });
    } else {
      setTracks(finalNewTracks);
    }
    
    setIsLoading(false);
  }, [adminPins]);

  useEffect(() => {
    if (isOpen && tracks.length === 0) {
      fetchAllMusic('', selectedCategory);
    }
  }, [isOpen]);

  // ♾️ Auto Infinite Scroll Intersection Observer (Smooth Endless Loading)
  useEffect(() => {
    if (!isOpen) return;
    const sentinel = infiniteScrollSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry.isIntersecting && !isLoading && selectedCategory !== 'favorites') {
        if (filteredTracks.length > displayLimit + 5) {
          setDisplayLimit(prev => prev + 25);
        } else {
          setDisplayLimit(prev => prev + 25);
          fetchAllMusic(searchQuery, selectedCategory, true);
        }
      }
    }, { root: null, rootMargin: '400px', threshold: 0.05 });

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, isLoading, filteredTracks.length, displayLimit, searchQuery, selectedCategory, fetchAllMusic]);

  // 🔄 Real-time Algorithm Vector Sync with App & Dev Panel
  useEffect(() => {
    const handleVectorUpdate = (e) => {
      // Re-rank tracks dynamically if user vector is updated
      if (e.detail?.vector && tracks.length > 0) {
        setTracks(prev => rankTracksHybrid(prev, adminPins, e.detail.vector));
      }
    };
    window.addEventListener('musicVectorUpdated', handleVectorUpdate);
    return () => window.removeEventListener('musicVectorUpdated', handleVectorUpdate);
  }, [adminPins, tracks.length]);

  // Audio Playback Toggle with Instant Zero-Latency Trigger
  const togglePlay = (track) => {
    if (!track || !track.audio_url) return;
    const trackId = track._id || track.id || track.audio_url;
    const currentPlayingId = playingTrack ? (playingTrack._id || playingTrack.id || playingTrack.audio_url) : null;
    const audio = audioRef.current;
    if (!audio) return;

    if (currentPlayingId === trackId && isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      setPlayingTrack(track); // Immediate UI update (zero perceived lag)
      setIsPlaying(true);
      
      if (currentPlayingId !== trackId || audio.src !== track.audio_url) {
        audio.src = track.audio_url;
        audio.currentTime = 0;
        audio.load();
      }
      
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          if (currentPlayingId !== trackId) {
            persistTrackToDatabase(track, 'play');
          }
        }).catch(e => {
          console.warn('Audio play error:', e);
          setIsPlaying(false);
        });
      }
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
    persistTrackToDatabase(track, 'use_in_clips');
    onSelect(track);
    onClose();
  };

  const formatTime = (secs) => {
    if (!secs || isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  useEffect(() => {
    if ('mediaSession' in navigator && playingTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: playingTrack.title || 'Unknown Song',
        artist: playingTrack.artist || 'Unknown Artist',
        album: 'Seenly Social',
        artwork: [
          { src: playingTrack.cover_image_url || 'https://www.seenly.social/favicon.ico', sizes: '512x512', type: 'image/jpeg' }
        ]
      });

      navigator.mediaSession.setActionHandler('play', () => {
        if (audioRef.current) {
          audioRef.current.play().then(() => setIsPlaying(true)).catch(console.error);
        }
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (audioRef.current) {
          audioRef.current.pause();
          setIsPlaying(false);
        }
      });
      navigator.mediaSession.setActionHandler('previoustrack', playPrev);
      navigator.mediaSession.setActionHandler('nexttrack', playNext);
    }
  }, [playingTrack, filteredTracks]);

  const playNext = () => {
    if (!playingTrack || filteredTracks.length === 0) return;
    const currentIndex = filteredTracks.findIndex(t => (t._id || t.id || t.audio_url) === (playingTrack._id || playingTrack.id || playingTrack.audio_url));
    if (currentIndex !== -1) {
      const nextIndex = (currentIndex + 1) % filteredTracks.length;
      const nextTrack = filteredTracks[nextIndex];
      setPlayingTrack(nextTrack);
      setIsPlaying(true);
      const audio = audioRef.current;
      audio.src = nextTrack.audio_url;
      audio.currentTime = 0;
      audio.play().catch(console.error);
    }
  };

  const playPrev = () => {
    if (!playingTrack || filteredTracks.length === 0) return;
    const currentIndex = filteredTracks.findIndex(t => (t._id || t.id || t.audio_url) === (playingTrack._id || playingTrack.id || playingTrack.audio_url));
    if (currentIndex !== -1) {
      const prevIndex = (currentIndex - 1 + filteredTracks.length) % filteredTracks.length;
      const prevTrack = filteredTracks[prevIndex];
      setPlayingTrack(prevTrack);
      setIsPlaying(true);
      const audio = audioRef.current;
      audio.src = prevTrack.audio_url;
      audio.currentTime = 0;
      audio.play().catch(console.error);
    }
  };



  // Paginated Sliced Tracks (Prevents DOM heavy lag)
  const visibleTracks = filteredTracks.slice(0, displayLimit);

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/75 backdrop-blur-sm z-[300] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={onClose}
      />
      
      {/* Bottom Sheet / Full Screen Modal with Authentic Palette */}
      <div className={`fixed bottom-0 left-0 right-0 ${mode === 'global' ? 'top-0 max-w-[600px] rounded-none sm:rounded-none' : 'max-w-[460px] rounded-t-[32px]'} mx-auto bg-[#FAF7EE] shadow-[0_-10px_40px_rgba(0,0,0,0.35)] z-[301] transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`} style={{ height: mode === 'global' ? '100dvh' : '86vh' }}>
        
        {/* Header */}
        <div className={`flex flex-col px-6 pt-4 pb-3 border-b border-gray-200/80 bg-white/70 backdrop-blur ${mode === 'global' ? '' : 'rounded-t-[32px]'} sticky top-0 z-10 gap-3`}>
          {mode !== 'global' && <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto" />}
          
          <div className="flex justify-between items-center">
            <div className="flex flex-col">
              <h2 className="text-[20px] font-black italic font-serif text-[#2B2315] flex items-center gap-2 tracking-tight">
                <Music size={20} className="text-[#3A125E]" /> Music Library
              </h2>
              <span className="text-[10px] font-medium text-gray-500">
                Explore Millions of Trending & Regional Songs
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <div 
                  title="Admin Mode: Pinning & Ranking Active" 
                  className="w-8 h-8 rounded-full bg-[#3A125E]/10 text-[#3A125E] border border-[#3A125E]/20 flex items-center justify-center shadow-sm"
                >
                  <ShieldCheck size={16} />
                </div>
              )}
              <button 
                onClick={handleManualRefreshSongs}
                disabled={isRefreshingSongs}
                title="Refresh Music Library"
                className="w-8 h-8 bg-purple-50 hover:bg-purple-100 rounded-full text-[#3A125E] flex items-center justify-center transition-all active:scale-95 shadow-sm border border-purple-200"
              >
                <RefreshCw size={15} className={isRefreshingSongs ? "animate-spin text-pink-600" : "text-[#3A125E]"} />
              </button>
              <button 
                onClick={onClose} 
                className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-600 flex items-center justify-center transition-all active:scale-95 shadow-sm"
              >
                <X size={17} />
              </button>
            </div>
          </div>
          
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search Bhojpuri, Bollywood, Punjabi, Pawan Singh, Arijit..."
              className="w-full bg-white border border-gray-200 rounded-2xl py-3 pl-10 pr-4 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#3A125E] shadow-sm"
              value={searchQuery}
              onChange={handleSearch}
            />
          </div>

          {/* Streamlined Category Filter Bar with "More" Popover */}
          <div className="relative">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {/* Primary Quick Pills (All, Trending, 30s Songs, Bollywood, Bhojpuri, Punjabi, Favorites) */}
              {primaryCategories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setShowMoreMenu(false);
                    handleCategoryClick(cat);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${selectedCategory === cat.id ? 'bg-[#3A125E] text-white shadow-sm scale-105' : 'bg-gray-100/90 text-gray-700 hover:bg-gray-200'}`}
                >
                  {cat.label}
                </button>
              ))}

              {/* Dynamic Active Pill if a "More" category is currently selected */}
              {activeMoreCategory && (
                <button
                  onClick={() => setShowMoreMenu(prev => !prev)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all bg-[#3A125E] text-white shadow-sm scale-105 flex items-center gap-1 shrink-0"
                >
                  <span>{activeMoreCategory.label}</span>
                  <ChevronDown size={13} className={`transition-transform duration-200 ${showMoreMenu ? 'rotate-180' : ''}`} />
                </button>
              )}

              {/* "+ More" Dropdown Trigger Pill */}
              <button
                onClick={() => setShowMoreMenu(prev => !prev)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 shrink-0 ${showMoreMenu ? 'bg-purple-100 text-[#3A125E] ring-2 ring-[#3A125E]' : activeMoreCategory ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              >
                <span>✨ More</span>
                <ChevronDown size={13} className={`transition-transform duration-200 ${showMoreMenu ? 'rotate-180 text-[#3A125E]' : 'text-gray-500'}`} />
              </button>
            </div>

            {/* "More Genres" Dropdown Popover */}
            {showMoreMenu && (
              <>
                <div 
                  className="fixed inset-0 z-20" 
                  onClick={() => setShowMoreMenu(false)} 
                />
                <div className="absolute right-0 top-full mt-1 z-30 bg-white/95 backdrop-blur-lg border border-purple-100 shadow-2xl rounded-2xl p-2 w-56 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-gray-400 border-b border-gray-100 flex items-center justify-between">
                    <span>More Styles & Moods</span>
                    <Sparkles size={11} className="text-[#3A125E]" />
                  </div>
                  {moreCategories.map(cat => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setShowMoreMenu(false);
                          handleCategoryClick(cat);
                        }}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left ${isSelected ? 'bg-[#3A125E] text-white shadow-sm' : 'hover:bg-purple-50 text-gray-800'}`}
                      >
                        <span>{cat.label}</span>
                        {isSelected && <Check size={14} className="text-white" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Track List */}
        <div className={`flex-1 overflow-y-auto p-4 flex flex-col gap-3 ${playingTrack ? 'pb-28' : ''}`}>
          {isLoading && tracks.length === 0 ? (
            <div className="flex flex-col justify-center items-center h-48 gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3A125E]" />
              <span className="text-xs text-gray-500 font-semibold">Loading songs...</span>
            </div>
          ) : filteredTracks.length === 0 && !isLoading ? (
            <div className="text-center text-gray-500 mt-12 font-medium flex flex-col items-center gap-2">
              <Music size={48} className="text-gray-300" />
              <p className="text-sm font-bold text-gray-700">No tracks found</p>
              <p className="text-xs text-gray-400">Try searching for any song name, singer, or language</p>
            </div>
          ) : (
            <>
              {isLoading && (
                <div className="flex items-center justify-center gap-2 py-1.5 bg-purple-50 rounded-xl text-purple-700 text-[11px] font-bold animate-pulse">
                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-purple-700" />
                  <span>Refreshing songs...</span>
                </div>
              )}
              {visibleTracks.map(track => {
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
                        <img 
                          src={track.cover_image_url} 
                          alt={track.title} 
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60';
                          }}
                          className="w-full h-full object-cover" 
                        />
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
                        {track.is_full_length && (
                          <span className="flex items-center gap-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-emerald-200">
                            <Radio size={9} /> Full ({formatTime(track.duration)})
                          </span>
                        )}
                        {track.is_algo_recommended && !pinnedInfo && (
                          <span className="flex items-center gap-0.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-xs">
                            <Sparkles size={8} /> For You
                          </span>
                        )}
                        {/* Provider Badges */}
                        {track.source === 'remix' && (
                          <span className="flex items-center gap-0.5 bg-gradient-to-r from-pink-50 to-purple-50 text-pink-700 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-pink-200 shadow-xs">
                            <Zap size={9} className="text-pink-600" /> Viral Remix
                          </span>
                        )}
                        {track.source === 'audius' && (
                          <span className="flex items-center gap-0.5 bg-indigo-50 text-indigo-700 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-indigo-200 shadow-xs">
                            <Sparkles size={9} /> Web3 Viral
                          </span>
                        )}
                        {track.source === 'itunes' && (
                          <span className="flex items-center gap-0.5 bg-amber-50 text-amber-800 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-amber-200">
                            ⏱️ 30s
                          </span>
                        )}
                        {isAdmin && track.source_label && !['remix', 'audius', 'itunes'].includes(track.source) && (
                          <span className="flex items-center gap-0.5 bg-purple-50 text-purple-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-purple-200">
                            <Zap size={8} /> {track.source_label}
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
                        disabled={savingTrackId === String(track._id || track.id || track.audio_url || track.title)}
                        title={isFav ? "Saved to your Cloud Music" : "Save Music to Cloud"}
                        className={`px-2.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 transition-all active:scale-90 cursor-pointer ${
                          isFav
                            ? 'bg-[#3A125E] text-[#FFD700]'
                            : 'bg-gray-100 hover:bg-purple-50 text-gray-600 hover:text-[#3A125E]'
                        }`}
                      >
                        <Bookmark size={13} fill={isFav ? "currentColor" : "none"} />
                        <span>{isFav ? 'Saved' : 'Save'}</span>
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
              })}

              {/* Unlimited Auto-Scroll Infinite Sentinel */}
              {selectedCategory !== 'favorites' && (
                <div ref={infiniteScrollSentinelRef} className="flex flex-col items-center justify-center gap-2 pt-4 pb-8">
                  {isLoading ? (
                    <div className="flex items-center gap-2 text-xs font-bold text-[#3A125E] animate-pulse bg-white/80 backdrop-blur px-4 py-2 rounded-full border border-purple-200 shadow-sm">
                      <RefreshCw size={14} className="animate-spin text-pink-600" />
                      <span>Loading fresh songs dynamically...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-center">
                      <div className="w-8 h-1 bg-purple-200 rounded-full mb-1" />
                      <span className="text-[10px] font-bold text-gray-400">
                        Showing {visibleTracks.length} songs • Scroll down for endless music
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* ========================================================= */}
        {/* FULL AUDIO PLAYER BAR (HIGH-CONTRAST DOCK AT BOTTOM) */}
        {/* ========================================================= */}
        {playingTrack && (
          <div className="absolute bottom-0 left-0 right-0 bg-[#1E0933]/98 backdrop-blur-xl border-t-2 border-purple-500/40 px-4 py-3 shadow-[0_-12px_40px_rgba(0,0,0,0.45)] flex flex-col gap-2 rounded-t-3xl z-30 animate-in slide-in-from-bottom-3">
            {/* Scrubber Range */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-purple-200 w-8 text-right">{formatTime(currentTime)}</span>
              <input 
                type="range"
                min={0}
                max={duration || playingTrack.duration || 180}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-pink-500"
              />
              <span className="text-[10px] font-mono font-bold text-purple-200 w-8">{formatTime(duration || playingTrack.duration || 180)}</span>
            </div>

            {/* Controls Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {playingTrack.cover_image_url ? (
                  <img 
                    src={playingTrack.cover_image_url} 
                    alt="Cover" 
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60';
                    }}
                    className="w-11 h-11 rounded-xl object-cover border border-purple-400/40 shrink-0 shadow" 
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-purple-900/60 flex items-center justify-center shrink-0 border border-purple-500/30">
                    <Music size={20} className="text-pink-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="font-bold text-xs text-white truncate">{playingTrack.title}</h4>
                  <p className="text-[10px] font-medium text-purple-200/80 truncate">{playingTrack.artist}</p>
                </div>
              </div>

              {/* Action Buttons: Play/Pause and High-Visibility Apply Song Button */}
              <div className="flex items-center gap-2.5 shrink-0">
                {mode === 'global' && (
                  <>
                    <button onClick={() => {
                      const nextMode = loopMode === 'none' ? 'all' : loopMode === 'all' ? 'one' : 'none';
                      setLoopMode(nextMode);
                    }} className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${loopMode !== 'none' ? 'text-pink-400 bg-pink-400/10' : 'text-white/60 hover:text-white'}`}>
                      {loopMode === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
                    </button>
                    <button onClick={playPrev} className="w-8 h-8 rounded-full flex items-center justify-center text-white/90 hover:text-white transition-all active:scale-95">
                      <SkipBack size={18} fill="currentColor" />
                    </button>
                  </>
                )}

                <button 
                  onClick={() => togglePlay(playingTrack)}
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/20 active:scale-95 shadow"
                >
                  {isPlaying ? <Pause size={18} fill="white" /> : <Play size={18} fill="white" className="ml-0.5" />}
                </button>

                {mode === 'global' && (
                  <button onClick={playNext} className="w-8 h-8 rounded-full flex items-center justify-center text-white/90 hover:text-white transition-all active:scale-95">
                    <SkipForward size={18} fill="currentColor" />
                  </button>
                )}
                
                {/* Prominent High-Contrast Apply Button with Black Outer Border & Shadow */}
                <button 
                  onClick={() => handleSelect(playingTrack)}
                  className="px-5 py-2.5 bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-black text-xs rounded-full border-2 border-black shadow-[0_4px_16px_rgba(0,0,0,0.6)] ring-2 ring-white/60 active:scale-95 flex items-center gap-1.5 transition-all"
                >
                  {mode === 'global' ? (
                    <>
                      <Video size={14} className="stroke-[2.5]" />
                      <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,1)] tracking-wider">CREATE CLIP</span>
                    </>
                  ) : (
                    <>
                      <Check size={14} className="stroke-[3]" />
                      <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,1)] tracking-wider">APPLY SONG</span>
                    </>
                  )}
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

      {/* Floating Mini Player (Visible when Modal is closed but music is playing) */}
      {!isOpen && playingTrack && mode === 'global' && (
        <div 
          onClick={onOpen}
          className="fixed bottom-[80px] right-4 z-[400] bg-white/95 backdrop-blur-md rounded-full p-1.5 pr-4 shadow-2xl border border-purple-200/50 flex items-center gap-3 cursor-pointer hover:scale-105 hover:bg-white transition-all animate-in slide-in-from-bottom-8 fade-in"
        >
          <div className="relative w-11 h-11 rounded-full overflow-hidden shrink-0 shadow-md border-2 border-white">
            <img 
              src={playingTrack.cover_image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60'} 
              alt="Cover"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60';
              }}
              className={`w-full h-full object-cover ${isPlaying ? 'animate-[spin_4s_linear_infinite]' : ''}`} 
            />
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
               {isPlaying ? <Music size={14} className="text-white drop-shadow-md" /> : <Play size={14} fill="white" className="text-white ml-0.5 drop-shadow-md" />}
            </div>
          </div>
          <div className="flex flex-col max-w-[110px]">
            <span className="text-xs font-bold text-gray-900 truncate drop-shadow-sm">{playingTrack.title}</span>
            <span className="text-[10px] font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-500 truncate mt-0.5">TAP TO OPEN</span>
          </div>
        </div>
      )}
    </>
  );
}
