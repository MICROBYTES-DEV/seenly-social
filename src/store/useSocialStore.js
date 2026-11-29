/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useSocialStore = create(
  persist(
    (set) => ({
      followedCreators: {},
      likedTracking: {},

      setFollowed: (creatorId, isFollowing) => set((state) => ({
        followedCreators: {
          ...state.followedCreators,
          [String(creatorId)]: Boolean(isFollowing)
        }
      })),

      hydrateFollowed: (followedMap) => set(() => ({
        followedCreators: { ...(followedMap || {}) }
      })),

      toggleFollow: (creatorId, initialState) => set((state) => {
        const key = String(creatorId);
        const isCurrentlyFollowing = state.followedCreators[key] !== undefined 
          ? state.followedCreators[key] 
          : initialState;
          
        return {
          followedCreators: {
            ...state.followedCreators,
            [key]: !isCurrentlyFollowing
          }
        };
      }),
      
      setLiked: (reelId, count, isLiked = true) => set((state) => ({
        likedTracking: {
          ...state.likedTracking,
          [reelId]: { liked: isLiked, count }
        }
      })),

      toggleLike: (reelId, initialCount, initialState) => set((state) => {
        const current = state.likedTracking[reelId] || { liked: initialState, count: initialCount };
        const nextLiked = !current.liked;
        return {
          likedTracking: {
            ...state.likedTracking,
            [reelId]: {
              liked: nextLiked,
              count: nextLiked ? current.count + 1 : Math.max(0, current.count - 1)
            }
          }
        };
      }),

      clearCache: () => set({ followedCreators: {}, likedTracking: {} })
    }),
    {
      name: 'dencewance-social-cache'
    }
  )
);
