/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { useState, useEffect, useCallback } from 'react';

const MEMORY_KEY_PREFIX = 'seenly_algo_memory_';

export function useAlgorithmMemory() {
  const [memoryState, setMemoryState] = useState(null);

  // Helper to get raw data
  const getMemory = useCallback((userId) => {
    if (!userId) return { seenPosts: [], affinities: {} };
    const key = `${MEMORY_KEY_PREFIX}${userId}`;
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to parse algorithm memory', e);
    }
    return { seenPosts: [], affinities: {} };
  }, []);

  // Save raw data
  const saveMemory = useCallback((userId, data) => {
    if (!userId) return;
    const key = `${MEMORY_KEY_PREFIX}${userId}`;
    localStorage.setItem(key, JSON.stringify(data));
    // Trigger event for Dev Panel tracking
    window.dispatchEvent(new CustomEvent('algorithmMemoryUpdated', { detail: { userId, data } }));
  }, []);

  // Record an interaction
  const recordInteraction = useCallback((post, type, userId) => {
    if (!post || !userId) return;
    
    const postId = post.id || post._id;
    const authorId = post.author_id;
    if (!postId) return;

    const memory = getMemory(userId);
    
    let updated = false;

    // Track seen posts (keep max 1000 items to avoid bloated localStorage)
    if (type === 'view' || type === 'like' || type === 'comment') {
      if (!memory.seenPosts.includes(postId)) {
        memory.seenPosts.push(postId);
        if (memory.seenPosts.length > 1000) {
          memory.seenPosts.shift(); // Remove oldest
        }
        updated = true;
      }
    }

    // Increase affinity for author
    if (authorId && authorId !== userId) {
      let scoreChange = 0;
      if (type === 'view') scoreChange = 1;
      if (type === 'like') scoreChange = 5;
      if (type === 'comment') scoreChange = 10;
      if (type === 'share') scoreChange = 15;

      if (scoreChange > 0) {
        memory.affinities[authorId] = (memory.affinities[authorId] || 0) + scoreChange;
        updated = true;
      }
    }

    if (updated) {
      saveMemory(userId, memory);
    }
  }, [getMemory, saveMemory]);

  // Rank the feed based on memory
  const rankFeed = useCallback((feedItems, userId) => {
    if (!feedItems || !Array.isArray(feedItems) || feedItems.length === 0) return feedItems;
    if (!userId) return feedItems; // No memory for anonymous

    const memory = getMemory(userId);
    
    const rankedFeed = [...feedItems].map(post => {
      const postId = post.id || post._id;
      const authorId = post.author_id;
      
      let score = 100; // Base score
      
      // Boost based on affinity
      if (authorId && memory.affinities[authorId]) {
        // Cap affinity boost to max +50 so it doesn't create an unbreakable echo chamber
        score += Math.min(memory.affinities[authorId], 50);
      }
      
      // Demote heavily if seen
      if (memory.seenPosts.includes(postId)) {
        score -= 200; // Force it to the bottom
      }

      return { ...post, _algoScore: score };
    });

    // Sort by score descending
    rankedFeed.sort((a, b) => b._algoScore - a._algoScore);

    return rankedFeed;
  }, [getMemory]);

  const clearMemory = useCallback((userId) => {
    if (!userId) return;
    const key = `${MEMORY_KEY_PREFIX}${userId}`;
    localStorage.removeItem(key);
    window.dispatchEvent(new CustomEvent('algorithmMemoryUpdated', { detail: { userId, data: { seenPosts: [], affinities: {} } } }));
  }, []);

  return { getMemory, recordInteraction, rankFeed, clearMemory };
}
