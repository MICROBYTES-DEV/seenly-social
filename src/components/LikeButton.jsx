/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';
import { featureStorageService } from '../services/featureStorageService';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

export default function LikeButton({ reelId, userId, initialLikes = 0, isLikedByMe = false, onLikeToggle }) {
  const [liked, setLiked] = useState(isLikedByMe);
  const [likes, setLikes] = useState(initialLikes);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLiked(isLikedByMe);
  }, [isLikedByMe]);

  useEffect(() => {
    setLikes(initialLikes);
  }, [initialLikes]);

  const handleLike = async (e) => {
    if (e) e.stopPropagation();
    
    if (onLikeToggle) {
      onLikeToggle(reelId, likes, liked);
      return;
    }

    if (!userId) {
      alert('Please login to like this reel');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/reels/${reelId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId })
      });

      if (res.ok) {
        const data = await res.json();
        setLiked(data.liked);
        setLikes(data.likes);
        featureStorageService.logFeatureActivity({
          userId,
          username: localStorage.getItem('userHandle') || 'user',
          featureName: 'likes',
          action: data.liked ? 'like_reel' : 'unlike_reel',
          details: { reelId, likes: data.likes }
        });
      }
    } catch (err) {
      console.error('Failed to like reel:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={handleLike}
        disabled={loading}
        className={`reel-action-btn ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span className="reel-action-icon">
          <svg 
            viewBox="0 0 24 24" 
            width="28" 
            height="28" 
            stroke={liked ? "#FF2D55" : "currentColor"} 
            strokeWidth="1.5" 
            fill={liked ? "#FF2D55" : "none"}
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </span>
      </button>
      <span className="reel-action-count">{likes > 0 ? likes : ''}</span>
    </>
  );
}
