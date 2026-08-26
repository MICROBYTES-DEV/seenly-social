/**
 * @project Seenly Social (Dencewance)
 * @module musicAlgorithmVector
 * @description Advanced Vector Preference & Hybrid Algorithmic Ranking for Seenly Music Library
 * @license GPL-3.0
 */

import { supabase } from '../supabase';

const USER_VECTOR_KEY = 'seenly_music_user_vector';
const ADMIN_PINS_KEY = 'seenly_admin_trending_pins';

/**
 * Get current user preference vector (tags, languages, artists, genres)
 */
export function getUserMusicVector() {
  try {
    const raw = localStorage.getItem(USER_VECTOR_KEY);
    return raw ? JSON.parse(raw) : { genres: {}, artists: {}, keywords: {}, totalInteractions: 0 };
  } catch (e) {
    return { genres: {}, artists: {}, keywords: {}, totalInteractions: 0 };
  }
}

/**
 * Record user activity on a track to train the user's vector
 * @param {Object} track - The music track
 * @param {'play'|'favorite'|'use_in_clips'} action - Type of action
 */
export function recordMusicActivity(track, action = 'play') {
  if (!track) return;
  const vector = getUserMusicVector();
  const weight = action === 'use_in_clips' ? 15 : action === 'favorite' ? 10 : 2;

  // 1. Train Artist Affinity
  if (track.artist) {
    const cleanArtist = track.artist.toLowerCase().trim();
    vector.artists[cleanArtist] = (vector.artists[cleanArtist] || 0) + weight;
  }

  // 2. Train Category / Genre Affinity
  if (track.category) {
    vector.genres[track.category] = (vector.genres[track.category] || 0) + weight;
  }

  // 3. Extract Keywords (e.g. bhojpuri, punjabi, romantic, dance, sad, arijit, khesari, sidhu)
  const textCorpus = `${track.title || ''} ${track.artist || ''}`.toLowerCase();
  const keywords = ['bhojpuri', 'punjabi', 'bollywood', 'haryanvi', 'hip hop', 'edm', 'lofi', 'chill', 'pop', 'sad', 'romantic', 'viral', 'remix'];
  keywords.forEach(kw => {
    if (textCorpus.includes(kw)) {
      vector.keywords[kw] = (vector.keywords[kw] || 0) + weight;
    }
  });

  vector.totalInteractions += 1;
  try {
    localStorage.setItem(USER_VECTOR_KEY, JSON.stringify(vector));
  } catch (e) {}

  // Also broadcast to Dev Panel / Analytics
  window.dispatchEvent(new CustomEvent('musicVectorUpdated', { detail: { track, action, vector } }));
}

/**
 * Get Admin Pinned Trending Tracks (Synchronous local cache)
 */
export function getAdminTrendingPins() {
  try {
    const raw = localStorage.getItem(ADMIN_PINS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

/**
 * Fetch Master Admin Pinned Trending Tracks from Supabase Cloud DB
 */
export async function fetchMasterAdminTrendingPins() {
  let localPins = getAdminTrendingPins();
  try {
    const { data } = await supabase
      .from('collections')
      .select('document')
      .eq('id', 'admin_trending_music_master')
      .single();
    if (data && data.document && Array.isArray(data.document.pins)) {
      localStorage.setItem(ADMIN_PINS_KEY, JSON.stringify(data.document.pins));
      return data.document.pins;
    }
  } catch (e) {
    console.warn('Master pins cloud sync note:', e);
  }
  return localPins;
}

/**
 * Save Admin Pinned Trending Tracks (with Cloud DB Persistence)
 */
export async function saveAdminTrendingPins(pins) {
  try {
    localStorage.setItem(ADMIN_PINS_KEY, JSON.stringify(pins));
    
    // 1. Persist master array to Supabase collections table
    await supabase.from('collections').upsert({
      id: 'admin_trending_music_master',
      collection_name: 'admin_trending_music',
      document: { pins, updated_at: new Date().toISOString() }
    });

    // 2. Persist individual tracks to music_library table with is_trending = true
    for (const pin of pins) {
      if (pin.audio_url) {
        supabase.from('music_library').upsert({
          title: pin.title || 'Trending Track',
          artist: pin.artist || 'Artist',
          audio_url: pin.audio_url,
          cover_image_url: pin.cover_image_url || '',
          duration: pin.duration || 180,
          category: 'trending',
          source: 'database'
        }, { onConflict: 'audio_url' }).then(() => {}).catch(() => {});
      }
    }
  } catch (e) {
    console.warn('Admin pin save notice:', e);
  }
}

/**
 * Calculate personalized hybrid score for a track
 */
export function calculateTrackScore(track, adminPins = [], userVector = null) {
  if (!track) return 0;
  let score = 0;
  const vector = userVector || getUserMusicVector();
  const trackId = track._id || track.id || track.audio_url;

  // 1. Admin Pinned Boost (Highest priority: 1000 - rank * 10)
  const pin = adminPins.find(p => p.trackId === trackId || p.audio_url === track.audio_url);
  if (pin) {
    const rank = Number(pin.rank) || 1;
    score += Math.max(500, 2000 - rank * 50);
  }

  // 2. Global Metric Weights
  score += (Number(track.usage_count) || 0) * 15;
  score += (Number(track.fav_count) || 0) * 10;
  score += (Number(track.play_count) || 0) * 2;

  // 3. User Vector Similarity Boost
  if (track.artist) {
    const artistScore = vector.artists[track.artist.toLowerCase().trim()] || 0;
    score += Math.min(150, artistScore * 4);
  }

  if (track.category && vector.genres[track.category]) {
    score += Math.min(100, vector.genres[track.category] * 3);
  }

  const textCorpus = `${track.title || ''} ${track.artist || ''}`.toLowerCase();
  Object.entries(vector.keywords).forEach(([kw, kwScore]) => {
    if (textCorpus.includes(kw)) {
      score += Math.min(120, kwScore * 3);
    }
  });

  return score;
}

/**
 * Sort an array of tracks using hybrid algorithmic and admin ranking
 */
export function rankTracksHybrid(tracks, adminPins = [], userVector = null) {
  if (!Array.isArray(tracks)) return [];
  const vector = userVector || getUserMusicVector();
  const pins = adminPins.length > 0 ? adminPins : getAdminTrendingPins();

  return [...tracks].sort((a, b) => {
    const scoreA = calculateTrackScore(a, pins, vector);
    const scoreB = calculateTrackScore(b, pins, vector);
    return scoreB - scoreA;
  });
}
