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
import { claimGlobalAudio, registerAudioController, stopGlobalAudio } from '../services/globalAudioManager';
import { 
  getUserMusicVector, recordMusicActivity, getAdminTrendingPins, 
  fetchMasterAdminTrendingPins, saveAdminTrendingPins,
  calculateTrackScore, rankTracksHybrid
} from '../utils/musicAlgorithmVector';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

const CATEGORIES = [
  // Clean editorial tabs (no emoji clutter)
  { id: 'all', label: 'All', query: 'Bollywood Bhojpuri Trending 2025' },
  { id: 'trending', label: 'Trending', query: 'Trending Hits 2025' },
  { id: 'remix', label: 'Remixes', query: 'Remix Hindi DJ Hits' },
  { id: '30s', label: 'Short Clips', query: 'Top Hits Worldwide Pop Bollywood' },
  { id: 'bollywood', label: 'Bollywood', query: 'Bollywood 2025' },
  { id: 'bhojpuri', label: 'Bhojpuri', query: 'Bhojpuri Hits' },
  { id: 'punjabi', label: 'Punjabi', query: 'Punjabi Hits' },
  { id: 'favorites', label: 'Saved', query: '' },

  // Secondary Styles & Moods ("More" Menu)
  { id: 'lofi', label: 'Lo-Fi', query: 'Hindi Lo-Fi', isMore: true },
  { id: 'hiphop', label: 'Hip-Hop', query: 'Indian Hip Hop', isMore: true },
  { id: 'edm', label: 'EDM / Club', query: 'EDM Party', isMore: true },
  { id: 'saved', label: 'Library DB', query: '', isMore: true }
];

function decodeHtml(html) {
  if (!html) return '';
  const txt = document.createElement('textarea');
  txt.innerHTML = html;
  return txt.value;
}

// High-Speed Direct Fetcher (Resilient 6.5s Timeout for Mobile Networks)
async function fetchSafeJson(targetUrl, timeoutMs = 6500) {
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
  const searchCacheRef = useRef(new Map());
  const latestFetchSeqRef = useRef(0);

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

  // Global Audio Controller registration & cleanup (stops overlap across Studio/Library/Reels)
  useEffect(() => {
    const unregister = registerAudioController('music-library', () => {
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch (_) {}
      }
      setIsPlaying(false);
    });

    return () => {
      unregister();
      stopGlobalAudio('music-library');
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  // Immediately stop Music Library preview if modal is closed
  useEffect(() => {
    if (!isOpen && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      stopGlobalAudio('music-library');
    }
  }, [isOpen]);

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
          claimGlobalAudio('music-library', () => {
            audio.pause();
            setIsPlaying(false);
          });
          audio.pause();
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

  // Universal Persist & Activity Tracking on Heart/Use/Play
  const persistTrackToDatabase = async (track, action = 'save') => {
    if (!track || !track.audio_url) return;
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

  // Multi-Engine Fetch with Fast Caching, Seq Guard, JioSaavn, iTunes, Audius & DB
  const fetchAllMusic = useCallback(async (query = '', categoryId = 'all', append = false) => {
    const reqSeq = ++latestFetchSeqRef.current;
    const rawQuery = query.trim();
    const cacheKey = `${categoryId}::${rawQuery.toLowerCase()}`;

    if (!append && categoryId !== 'favorites') {
      const cached = searchCacheRef.current.get(cacheKey);
      if (cached && Date.now() - cached.ts < 120000 && cached.tracks.length > 0) {
        setTracks(cached.tracks);
        setIsLoading(false);
        return;
      }
    }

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
    // For append, optionally append a random letter/number to mix up generic queries if no raw query
    const randomize = append && !rawQuery ? ` ${Math.random().toString(36).substring(2, 4)}` : '';
    
    let baseSaavnQuery = activeCat ? activeCat.query : 'Bhojpuri Bollywood Hindi Hits 2025';
    let baseAudiusQuery = activeCat?.id === 'bhojpuri' ? 'bhojpuri' : activeCat?.id === 'edm' ? 'dance' : activeCat?.id === 'lofi' ? 'chill' : activeCat?.id === 'remix' ? 'remix' : 'trending';
    let baseItunesQuery = activeCat?.query || 'Bollywood Trending Hits';

    if (categoryId === 'all' && !rawQuery) {
      // Diverse mix for 'All' category (Saavn + iTunes + Audius)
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

    // PARALLEL CONCURRENT FETCH ACROSS STABLE ENGINES (Fast 3.8s timeout per mirror so one slow engine never blocks UI)
    const [saavnResult, remixResult, audiusResult, itunesResult, dbResult] = await Promise.allSettled([
      // 1. ENGINE 1: JioSaavn Full-Length HD (Active in All categories EXCEPT 30s Songs)
      (async () => {
        if (categoryId === 'saved' || categoryId === '30s') return [];
        try {
          const sJson = await fetchSafeJson(`https://saavn-api-eight.vercel.app/api/search/songs?query=${encodeURIComponent(saavnSearchTerm)}&page=${saavnPage}&limit=35`, 3800);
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
          const rJson = await fetchSafeJson(`https://saavn-api-eight.vercel.app/api/search/songs?query=${encodeURIComponent(remixQuery)}&page=${saavnPage}&limit=25`, 3800);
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

      // 3. ENGINE 3: Audius Web3 Open Protocol
      (async () => {
        if (categoryId === 'saved' || categoryId === '30s') return [];
        try {
          const aJson = await fetchSafeJson(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(audiusTerm)}&app_name=SEENLY_SOCIAL&limit=25&offset=${audiusOffset}`, 3800);
          if (Array.isArray(aJson?.data) && aJson.data.length > 0) {
            return aJson.data.map(t => {
              const tid = t.id || t.track_id;
              return {
                _id: `audius_${tid}`,
                title: t.title || 'Track',
                artist: t.user?.name || 'Audius Artist',
                audio_url: tid ? `https://discoveryprovider.audius.co/v1/tracks/${tid}/stream?app_name=SEENLY_SOCIAL` : '',
                cover_image_url: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '',
                duration: Number(t.duration) || 180,
                source: 'audius',
                source_label: 'Audius Web3',
                is_full_length: true
              };
            }).filter(t => !!t.audio_url);
          }
        } catch (aErr) {}
        return [];
      })(),

      // 4. ENGINE 4: Apple iTunes India Catalog (Ultra-fast CDN — active on Search & All & 30s!)
      (async () => {
        if (categoryId === 'saved' || categoryId === 'favorites') return [];
        if (!rawQuery && categoryId !== '30s' && categoryId !== 'all') return [];
        try {
          const itJson = await fetchSafeJson(`https://itunes.apple.com/search?term=${encodeURIComponent(itunesSearchTerm)}&country=in&entity=song&limit=35&offset=${itunesOffset}`, 3800);
          const rawItunes = itJson?.results || [];

          return rawItunes.map(t => ({
            _id: `itunes_${t.trackId}`,
            title: decodeHtml(t.trackName || 'Song'),
            artist: decodeHtml(t.artistName || 'Artist'),
            audio_url: t.previewUrl,
            cover_image_url: (t.artworkUrl100 || '').replace('100x100', '480x480'),
            duration: 30,
            source: 'itunes',
            source_label: 'Instant Preview',
            is_full_length: false
          })).filter(t => !!t.audio_url);
        } catch (e) {
          return [];
        }
      })(),

      // 5. ENGINE 5: Supabase Curated / Saved Library & Admin Pinned Tracks (Searches title OR artist)
      (async () => {
        try {
          let sbQuery = supabase
            .from('saved_music')
            .select('id, track_id, title, artist, audio_url, cover_url')
            .order('created_at', { ascending: false })
            .limit(35);
          if (rawQuery) {
            const qClean = rawQuery.replace(/[,%()]/g, ' ').trim();
            if (qClean) sbQuery = sbQuery.or(`title.ilike.%${qClean}%,artist.ilike.%${qClean}%`);
          }
          const { data: dbData } = await sbQuery;
          const mappedSaved = Array.isArray(dbData)
            ? dbData
                .filter(t => !!t.audio_url)
                .map(t => ({
                  _id: `sb_${t.track_id || t.id}`,
                  title: t.title || 'Saved Track',
                  artist: t.artist || 'Artist',
                  audio_url: t.audio_url,
                  cover_image_url: t.cover_url || '',
                  duration: 180,
                  source: 'database',
                  source_label: 'Library Track'
                }))
            : [];

          const pinnedList = Array.isArray(adminPins)
            ? adminPins
                .filter(p => p?.audio_url && (!rawQuery || `${p.title} ${p.artist}`.toLowerCase().includes(rawQuery.toLowerCase())))
                .map(p => ({
                  _id: `pin_${p.trackId || p.audio_url}`,
                  title: p.title || 'Featured Track',
                  artist: p.artist || 'Seenly',
                  audio_url: p.audio_url,
                  cover_image_url: p.cover_image_url || '',
                  duration: Number(p.duration) || 180,
                  source: 'database',
                  source_label: 'Featured',
                  is_pinned: true
                }))
            : [];

          return [...pinnedList, ...mappedSaved];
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

    const finalNewTracks = rawQuery
      ? [...rankedList].sort((a, b) => {
          const q = rawQuery.toLowerCase();
          const aExact = `${a.title} ${a.artist}`.toLowerCase().includes(q) ? 1 : 0;
          const bExact = `${b.title} ${b.artist}`.toLowerCase().includes(q) ? 1 : 0;
          return bExact - aExact;
        })
      : rankedList;

    if (reqSeq !== latestFetchSeqRef.current) return;

    if (append) {
      setTracks(prev => {
        const existingUrls = new Set(prev.map(t => t.audio_url));
        const filteredNew = finalNewTracks.filter(t => !existingUrls.has(t.audio_url));
        return [...prev, ...filteredNew];
      });
    } else {
      if (finalNewTracks.length > 0 && categoryId !== 'favorites') {
        searchCacheRef.current.set(cacheKey, { ts: Date.now(), tracks: finalNewTracks });
      }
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
      stopGlobalAudio('music-library');
    } else {
      // Stop any previous background studio/library track immediately so two songs never play together
      claimGlobalAudio('music-library', () => {
        try { audio.pause(); } catch (_) {}
        setIsPlaying(false);
      });
      audio.pause();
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
      audioRef.current.currentTime = 0;
    }
    stopGlobalAudio('music-library');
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
      const audio = audioRef.current;
      claimGlobalAudio('music-library', () => {
        try { audio.pause(); } catch (_) {}
        setIsPlaying(false);
      });
      audio.pause();
      setPlayingTrack(nextTrack);
      setIsPlaying(true);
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
      const audio = audioRef.current;
      claimGlobalAudio('music-library', () => {
        try { audio.pause(); } catch (_) {}
        setIsPlaying(false);
      });
      audio.pause();
      setPlayingTrack(prevTrack);
      setIsPlaying(true);
      audio.src = prevTrack.audio_url;
      audio.currentTime = 0;
      audio.play().catch(console.error);
    }
  };



  const stopAndDismissPlayer = (e) => {
    if (e) e.stopPropagation();
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current.src = '';
      } catch (_) {}
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setPlayingTrack(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Paginated Sliced Tracks (Prevents DOM heavy lag)
  const visibleTracks = filteredTracks.slice(0, displayLimit);

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/60 z-[300] transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={onClose}
      />
      
      {/* Grounded Editorial Music Library Sheet */}
      <div className={`fixed bottom-0 left-0 right-0 ${mode === 'global' ? 'top-0 max-w-[560px] rounded-none' : 'max-w-[460px] rounded-t-3xl'} mx-auto bg-[#FAF7EE] shadow-2xl border-x border-[#2B2315]/10 z-[301] transition-transform duration-200 ease-out flex flex-col ${isOpen ? 'translate-y-0' : 'translate-y-full'}`} style={{ height: mode === 'global' ? '100dvh' : '86vh' }}>
        
        {/* Clean Editorial Header */}
        <div className={`flex flex-col px-4 sm:px-5 pt-4 pb-3 border-b border-[#2B2315]/10 bg-[#FAF7EE] ${mode === 'global' ? '' : 'rounded-t-3xl'} sticky top-0 z-10 gap-3`}>
          {mode !== 'global' && <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto" />}
          
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#142a20] text-[#d4af37] flex items-center justify-center shrink-0">
                <Music size={18} />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-serif font-black text-[#2B2315] tracking-tight leading-tight">
                  Seenly Sounds
                </h2>
                <span className="text-[11px] font-medium text-stone-500 block truncate">
                  Curated tracks for clips & listening
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isAdmin && (
                <div 
                  title="Admin Pinning Active" 
                  className="w-8 h-8 rounded-full bg-[#142a20]/10 text-[#142a20] flex items-center justify-center"
                >
                  <ShieldCheck size={15} />
                </div>
              )}
              <button 
                type="button"
                onClick={handleManualRefreshSongs}
                disabled={isRefreshingSongs}
                title="Refresh"
                className="w-8 h-8 bg-white hover:bg-stone-100 rounded-full text-[#2B2315] flex items-center justify-center border border-stone-200 cursor-pointer"
              >
                <RefreshCw size={14} className={isRefreshingSongs ? "animate-spin text-[#142a20]" : ""} />
              </button>
              <button 
                type="button"
                onClick={onClose} 
                aria-label="Close Music Library"
                className="w-8 h-8 bg-[#2B2315] hover:bg-black rounded-full text-white flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>
          
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" size={16} />
            <input 
              type="text" 
              placeholder="Search track, singer, Hindi, Bhojpuri, Punjabi..."
              className="w-full bg-white border border-stone-200 rounded-xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-medium text-[#2B2315] placeholder:text-stone-400 focus:outline-none focus:border-[#142a20]"
              value={searchQuery}
              onChange={handleSearch}
            />
          </div>

          {/* Clean Text Category Bar */}
          <div className="relative">
            <div className="flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] py-0.5">
              {primaryCategories.map(cat => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => {
                    setShowMoreMenu(false);
                    handleCategoryClick(cat);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    selectedCategory === cat.id
                      ? 'bg-[#142a20] text-[#FAF7EE]'
                      : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}

              {activeMoreCategory && (
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(prev => !prev)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap bg-[#142a20] text-[#FAF7EE] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>{activeMoreCategory.label}</span>
                  <ChevronDown size={13} className={`transition-transform duration-150 ${showMoreMenu ? 'rotate-180' : ''}`} />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowMoreMenu(prev => !prev)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1 shrink-0 cursor-pointer border ${
                  showMoreMenu ? 'bg-stone-200 border-stone-300 text-[#2B2315]' : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <span>More</span>
                <ChevronDown size={13} className={`transition-transform duration-150 ${showMoreMenu ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {showMoreMenu && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setShowMoreMenu(false)} />
                <div className="absolute right-0 top-full mt-1 z-30 bg-white border border-stone-200 shadow-xl rounded-2xl p-1.5 w-48 flex flex-col gap-0.5">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-100">
                    Genres & Library
                  </div>
                  {moreCategories.map(cat => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => {
                          setShowMoreMenu(false);
                          handleCategoryClick(cat);
                        }}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer ${
                          isSelected ? 'bg-[#142a20] text-white' : 'hover:bg-stone-100 text-[#2B2315]'
                        }`}
                      >
                        <span>{cat.label}</span>
                        {isSelected && <Check size={13} />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Clean Track List */}
        <div className={`flex-1 overflow-y-auto p-3.5 flex flex-col gap-2 ${playingTrack ? 'pb-32' : ''}`}>
          {isLoading && tracks.length === 0 ? (
            <div className="flex flex-col justify-center items-center h-48 gap-3">
              <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-[#142a20]" />
              <span className="text-xs text-stone-500 font-semibold">Loading tracks...</span>
            </div>
          ) : filteredTracks.length === 0 && !isLoading ? (
            <div className="text-center text-stone-500 mt-12 font-medium flex flex-col items-center gap-2">
              <Music size={40} className="text-stone-300" />
              <p className="text-sm font-bold text-stone-700">No tracks found</p>
              <p className="text-xs text-stone-400">Try another song name, singer, or genre</p>
            </div>
          ) : (
            <>
              {isLoading && (
                <div className="flex items-center justify-center gap-2 py-1.5 bg-stone-100 rounded-xl text-[#142a20] text-[11px] font-bold">
                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-[#142a20]" />
                  <span>Updating tracks...</span>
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
                    className={`flex items-center gap-3 bg-white p-2.5 rounded-2xl border transition-colors ${
                      isCurrentPlaying ? 'border-[#142a20] ring-1 ring-[#142a20]/20 bg-[#f6f3eb]' : 'border-stone-200/80 hover:border-stone-300'
                    }`}
                  >
                    {/* Cover & Play toggle */}
                    <div 
                      className="relative w-12 h-12 rounded-xl overflow-hidden cursor-pointer shrink-0 bg-stone-100 group"
                      onClick={() => togglePlay(track)}
                    >
                      {track.cover_image_url ? (
                        <img 
                          src={track.cover_image_url} 
                          alt={track.title} 
                          loading="lazy"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60';
                          }}
                          className="w-full h-full object-cover" 
                        />
                      ) : (
                        <div className="w-full h-full flex justify-center items-center bg-stone-200">
                          <Music size={18} className="text-[#142a20]" />
                        </div>
                      )}
                      
                      <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${isCurrentPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                        {isCurrentPlaying ? (
                          <Pause size={18} fill="white" className="text-white" />
                        ) : (
                          <Play size={18} fill="white" className="text-white ml-0.5" />
                        )}
                      </div>
                    </div>
                    
                    {/* Track Info */}
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => togglePlay(track)}>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-[#2B2315] text-[13px] truncate">{track.title}</h3>
                        {pinnedInfo && (
                          <span className="bg-amber-100 text-amber-900 text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0">
                            #{pinnedInfo.rank}
                          </span>
                        )}
                        {track.duration > 0 && (
                          <span className="text-[10px] font-mono text-stone-400 shrink-0">
                            {formatTime(track.duration)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-stone-500 truncate mt-0.5">{track.artist}</p>
                    </div>

                    {/* Minimal Actions: Admin Pin, Bookmark Save, Use */}
                    <div className="flex items-center gap-1 shrink-0">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => handleAdminTogglePin(e, track)}
                          title={pinnedInfo ? `Pinned #${pinnedInfo.rank}` : "Pin to Trending"}
                          className={`p-1.5 rounded-full cursor-pointer ${pinnedInfo ? 'bg-amber-100 text-amber-800' : 'text-stone-400 hover:text-amber-700'}`}
                        >
                          <Pin size={14} fill={pinnedInfo ? "currentColor" : "none"} />
                        </button>
                      )}

                      <button 
                        type="button"
                        onClick={(e) => toggleFavorite(e, track)}
                        disabled={savingTrackId === String(track._id || track.id || track.audio_url || track.title)}
                        title={isFav ? "Saved" : "Save"}
                        className={`p-2 rounded-full cursor-pointer transition-colors ${
                          isFav ? 'text-[#142a20]' : 'text-stone-400 hover:text-[#2B2315]'
                        }`}
                      >
                        <Bookmark size={15} fill={isFav ? "currentColor" : "none"} />
                      </button>
                      
                      <button 
                        type="button"
                        onClick={() => handleSelect(track)}
                        className="px-3.5 py-1.5 bg-[#142a20] hover:bg-[#1e3f30] text-[#FAF7EE] font-bold text-xs rounded-full cursor-pointer shrink-0"
                      >
                        Use
                      </button>
                    </div>
                  </div>
                );
              })}

              {selectedCategory !== 'favorites' && (
                <div ref={infiniteScrollSentinelRef} className="flex flex-col items-center justify-center gap-2 pt-3 pb-6">
                  {isLoading ? (
                    <span className="text-[11px] font-semibold text-stone-500">Loading more tracks...</span>
                  ) : (
                    <span className="text-[10px] font-medium text-stone-400">
                      {visibleTracks.length} tracks loaded
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Clean Warm Charcoal Docked Player Bar with Explicit Dismiss Button */}
        {playingTrack && (
          <div className="absolute bottom-0 left-0 right-0 bg-[#1B1917] text-[#FAF7EE] border-t border-[#d4af37]/30 px-4 py-3 shadow-2xl flex flex-col gap-2 rounded-t-2xl z-30">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-stone-300 w-8 text-right">{formatTime(currentTime)}</span>
              <input 
                type="range"
                min={0}
                max={duration || playingTrack.duration || 180}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#d4af37]"
              />
              <span className="text-[10px] font-mono text-stone-300 w-8">{formatTime(duration || playingTrack.duration || 180)}</span>
            </div>

            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {playingTrack.cover_image_url ? (
                  <img 
                    src={playingTrack.cover_image_url} 
                    alt="Cover" 
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60';
                    }}
                    className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0" 
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                    <Music size={17} className="text-[#d4af37]" />
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="font-bold text-xs text-white truncate">{playingTrack.title}</h4>
                  <p className="text-[10px] text-stone-400 truncate">{playingTrack.artist}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {mode === 'global' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const nextMode = loopMode === 'none' ? 'all' : loopMode === 'all' ? 'one' : 'none';
                        setLoopMode(nextMode);
                      }}
                      title={`Loop: ${loopMode}`}
                      className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${loopMode !== 'none' ? 'text-[#d4af37] bg-white/10' : 'text-stone-400 hover:text-white'}`}
                    >
                      {loopMode === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
                    </button>
                    <button type="button" onClick={playPrev} className="w-7 h-7 rounded-full flex items-center justify-center text-stone-200 hover:text-white cursor-pointer">
                      <SkipBack size={16} fill="currentColor" />
                    </button>
                  </>
                )}

                <button 
                  type="button"
                  onClick={() => togglePlay(playingTrack)}
                  className="w-9 h-9 rounded-full bg-white text-[#1B1917] hover:bg-[#FAF7EE] flex items-center justify-center cursor-pointer"
                >
                  {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
                </button>

                {mode === 'global' && (
                  <button type="button" onClick={playNext} className="w-7 h-7 rounded-full flex items-center justify-center text-stone-200 hover:text-white cursor-pointer">
                    <SkipForward size={16} fill="currentColor" />
                  </button>
                )}

                <button 
                  type="button"
                  onClick={() => handleSelect(playingTrack)}
                  className="px-3.5 py-2 bg-[#d4af37] hover:bg-[#e2be4a] text-[#142a20] font-black text-[11px] rounded-full flex items-center gap-1 cursor-pointer ml-0.5"
                >
                  {mode === 'global' ? (
                    <>
                      <Video size={13} />
                      <span>Use</span>
                    </>
                  ) : (
                    <>
                      <Check size={13} />
                      <span>Apply</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={stopAndDismissPlayer}
                  title="Stop & Close Player"
                  aria-label="Stop and close music player"
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-red-500/80 text-stone-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Admin Pin Modal */}
        {editingPinTrack && (
          <div className="fixed inset-0 z-[350] bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl border border-stone-200 flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h3 className="font-black text-gray-900 text-base flex items-center gap-1.5">
                  <Pin size={17} className="text-amber-700" /> Set Trending Rank
                </h3>
                <button type="button" onClick={() => setEditingPinTrack(null)} className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer">
                  <X size={18} />
                </button>
              </div>

              <div className="flex items-center gap-3 bg-[#FAF7EE] p-2.5 rounded-xl border border-stone-200">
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
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3 text-center text-lg font-black text-[#142a20] focus:outline-none focus:ring-2 focus:ring-[#142a20]"
                />
                <span className="text-[10px] text-gray-400 text-center">Rank #1 appears at the very top of Trending.</span>
              </div>

              <button 
                type="button"
                onClick={confirmAdminPinRank}
                className="w-full py-3 bg-[#142a20] hover:bg-[#1e3d2f] text-white font-bold text-sm rounded-xl cursor-pointer"
              >
                Pin as #{pinRankInput} Trending
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Compact Dismissible Mini-Player Pill (visible when closed & playing, with Play/Pause + Close button) */}
      {!isOpen && playingTrack && mode === 'global' && (
        <div 
          onClick={onOpen}
          className="fixed bottom-[70px] right-3 z-[400] bg-[#1B1917] text-[#FAF7EE] rounded-full p-1.5 pr-2 shadow-xl border border-[#d4af37]/35 flex items-center gap-2 cursor-pointer max-w-[235px]"
        >
          <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 border border-[#d4af37]/40">
            <img 
              src={playingTrack.cover_image_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60'} 
              alt="Cover"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=60';
              }}
              className="w-full h-full object-cover" 
            />
          </div>
          <div className="flex flex-col min-w-0 flex-1 pr-1">
            <span className="text-[11px] font-bold text-white truncate leading-tight">{playingTrack.title}</span>
            <span className="text-[9.5px] text-stone-400 truncate leading-tight">{playingTrack.artist || 'Playing'}</span>
          </div>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); togglePlay(playingTrack); }}
            title={isPlaying ? 'Pause' : 'Play'}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isPlaying ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" className="ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={stopAndDismissPlayer}
            title="Close Music Player"
            aria-label="Close music popup"
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-red-500/80 text-stone-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </>
  );
}
