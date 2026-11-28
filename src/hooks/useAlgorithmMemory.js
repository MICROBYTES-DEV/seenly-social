/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { useState, useEffect, useCallback } from 'react';
import { extractValidHashtags, normalizeHashtag } from '../services/hashtagService';

const MEMORY_KEY_PREFIX = 'seenly_algo_memory_';

export function useAlgorithmMemory() {
  const [memoryState, setMemoryState] = useState(null);

  // Helper to get raw data
  const getMemory = useCallback((userId) => {
    const uid = userId || 'guest';
    const key = `${MEMORY_KEY_PREFIX}${uid}`;
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          seenPosts: Array.isArray(parsed.seenPosts) ? parsed.seenPosts : [],
          affinities: parsed.affinities && typeof parsed.affinities === 'object' ? parsed.affinities : {},
          tagAffinities: parsed.tagAffinities && typeof parsed.tagAffinities === 'object' ? parsed.tagAffinities : {},
        };
      }
    } catch (e) {
      console.error('Failed to parse algorithm memory', e);
    }
    return { seenPosts: [], affinities: {}, tagAffinities: {} };
  }, []);

  // Save raw data
  const saveMemory = useCallback((userId, data) => {
    const uid = userId || 'guest';
    const key = `${MEMORY_KEY_PREFIX}${uid}`;
    localStorage.setItem(key, JSON.stringify(data));
    // Trigger event for Dev Panel tracking
    window.dispatchEvent(new CustomEvent('algorithmMemoryUpdated', { detail: { userId: uid, data } }));
  }, []);

  // Boost algorithm weight when user explicitly explores a #hashtag
  const recordTagClick = useCallback((tag, userId) => {
    const slug = normalizeHashtag(tag);
    if (!slug) return;
    const memory = getMemory(userId);
    memory.tagAffinities[slug] = Math.min(100, (memory.tagAffinities[slug] || 0) + 10);
    saveMemory(userId, memory);
  }, [getMemory, saveMemory]);

  // Record an interaction (updates seen history, author affinity & hashtag affinity)
  const recordInteraction = useCallback((post, type, userId) => {
    if (!post) return;
    
    const postId = post.id || post._id;
    const authorId = post.author_id || post.creator_id;
    if (!postId) return;

    const memory = getMemory(userId);
    let updated = false;

    // Track seen posts (keep max 1000 items to avoid bloated localStorage)
    if (type === 'view' || type === 'like' || type === 'comment') {
      if (!memory.seenPosts.includes(postId)) {
        memory.seenPosts.push(postId);
        if (memory.seenPosts.length > 1000) {
          memory.seenPosts.shift();
        }
        updated = true;
      }
    }

    let scoreChange = 0;
    if (type === 'view') scoreChange = 1.5;
    if (type === 'like') scoreChange = 6;
    if (type === 'comment') scoreChange = 12;
    if (type === 'share') scoreChange = 15;

    // Increase affinity for author
    if (authorId && authorId !== userId && scoreChange > 0) {
      memory.affinities[authorId] = (memory.affinities[authorId] || 0) + scoreChange;
      updated = true;
    }

    // Increase affinity for every valid hashtag on this post/clip
    if (scoreChange > 0) {
      const tagsText = `${post.title || ''} ${post.caption || ''} ${post.content || ''} ${post.excerpt || ''}`;
      const tags = extractValidHashtags(tagsText, post.tags);
      for (const slug of tags) {
        memory.tagAffinities[slug] = Math.min(100, (memory.tagAffinities[slug] || 0) + scoreChange);
        updated = true;
      }
    }

    if (updated) {
      saveMemory(userId, memory);
    }
  }, [getMemory, saveMemory]);

  // Rank the feed based on memory, location affinities, and device heuristics
  const rankFeed = useCallback((feedItems, userId) => {
    if (!feedItems || !Array.isArray(feedItems) || feedItems.length === 0) return feedItems;

    const memory = userId ? getMemory(userId) : { seenPosts: [], affinities: {} };
    
    // Get real detected Geo & Device intelligence
    let geo = null;
    try {
      geo = JSON.parse(localStorage.getItem('seenly_current_user_session') || localStorage.getItem('seenly_geo_cache') || 'null');
    } catch (e) {}

    // Load User's Synced Interests (from Dedicated Preferences DB / Local Sync)
    let userInterests = [];
    try {
      if (userId) {
        const storedInterests = localStorage.getItem(`seenly_user_interests_${userId}`);
        if (storedInterests) {
          userInterests = JSON.parse(storedInterests);
        } else {
          const curUser = JSON.parse(localStorage.getItem('SEENLY_CURRENT_USER') || 'null');
          if (curUser && Array.isArray(curUser.tags)) userInterests = curUser.tags;
        }
      }
    } catch (e) {}
    const cleanInterests = Array.isArray(userInterests)
      ? userInterests.map(t => String(t).trim().toLowerCase()).filter(Boolean)
      : [];

    const rankedFeed = [...feedItems].map(post => {
      const postId = post.id || post._id;
      const authorId = post.author_id;
      
      let score = 100; // Base score
      
      // 1. Author Affinity Boost (up to +50 pts)
      if (authorId && memory.affinities && memory.affinities[authorId]) {
        score += Math.min(memory.affinities[authorId], 50);
      }

      // 2. Dedicated User Interests Match Boost (+35 pts per matching interest, max +105)
      if (cleanInterests.length > 0) {
        const searchableText = `${post.title || ''} ${post.content || ''} ${post.caption || ''} ${post.category || ''} ${Array.isArray(post.tags) ? post.tags.join(' ') : (post.tags || '')}`.toLowerCase();
        let matchCount = 0;
        for (const interest of cleanInterests) {
          if (searchableText.includes(interest)) matchCount++;
        }
        if (matchCount > 0) {
          score += Math.min(matchCount * 35, 105);
        }
      }

      // 2b. Hashtag Affinity Boost (from user hashtag clicks, likes, comments & atoms; up to +85 pts)
      const postTags = extractValidHashtags(
        `${post.title || ''} ${post.content || ''} ${post.caption || ''} ${post.excerpt || ''}`,
        post.tags
      );
      if (postTags.length > 0 && memory.tagAffinities) {
        let tagBoost = 0;
        for (const slug of postTags) {
          tagBoost += Math.min(memory.tagAffinities[slug] || 0, 35);
        }
        score += Math.min(tagBoost, 85);
      }
      // Anti-spam guard: discourage excessive hashtag stuffing (>10 tags)
      if (postTags.length > 10) {
        score -= 15;
      }

      // 3. Geo & Regional Relevance Boost (+20 pts for matching country/city tags)
      if (geo && geo.country_name && post.content) {
        const contentLower = (post.content || '').toLowerCase();
        if (contentLower.includes(geo.country_name.toLowerCase()) || (geo.city && contentLower.includes(geo.city.toLowerCase()))) {
          score += 20;
        }
      }

      // 3. Device Format Priority Boost
      if (geo && geo.device === 'Mobile' && (post.video_url || post.reel_url)) {
        score += 10; // Mobile users favor fast video/reels
      }
      
      // 4. Heavy demotion for already seen content
      if (memory.seenPosts && memory.seenPosts.includes(postId)) {
        score -= 200; // Force it to the bottom
      }

      return { ...post, _algoScore: score };
    });

    // Sort by score descending
    rankedFeed.sort((a, b) => b._algoScore - a._algoScore);

    return rankedFeed;
  }, [getMemory]);

  const clearMemory = useCallback((userId) => {
    const uid = userId || 'guest';
    const key = `${MEMORY_KEY_PREFIX}${uid}`;
    localStorage.removeItem(key);
    window.dispatchEvent(new CustomEvent('algorithmMemoryUpdated', { detail: { userId: uid, data: { seenPosts: [], affinities: {}, tagAffinities: {} } } }));
  }, []);

  return { getMemory, recordInteraction, recordTagClick, rankFeed, clearMemory };
}
