/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { ID, Query } from 'appwrite';
import { databases, appwriteConfig } from './appwriteClient';

/**
 * Centralized Manager for Hashtags and Usernames
 * This acts as the bridge to the proprietary Seenly backend.
 */
class CentralManager {
  // ==========================================
  // HASHTAG MANAGEMENT
  // ==========================================
  
  /**
   * Extract hashtags from text
   */
  static extractHashtags(text) {
    if (!text) return [];
    const regex = /#[\w\u0590-\u05ff]+/g;
    const matches = text.match(regex) || [];
    // Return unique tags without the # symbol
    return [...new Set(matches.map(tag => tag.substring(1).toLowerCase()))];
  }

  /**
   * Register or update hashtag usage in the database
   */
  static async registerHashtags(tags, postId) {
    if (!tags || tags.length === 0) return;
    
    try {
      // For each tag, check if it exists in the 'hashtags' collection
      for (const tag of tags) {
        try {
          const existing = await databases.listDocuments(
            appwriteConfig.databaseId,
            'hashtags', // Assuming a hashtags collection exists
            [Query.equal('name', tag)]
          );

          if (existing.documents.length > 0) {
            // Update count
            const doc = existing.documents[0];
            await databases.updateDocument(
              appwriteConfig.databaseId,
              'hashtags',
              doc.$id,
              { count: (doc.count || 0) + 1, last_used_at: new Date().toISOString() }
            );
          } else {
            // Create new
            await databases.createDocument(
              appwriteConfig.databaseId,
              'hashtags',
              ID.unique(),
              { name: tag, count: 1, created_at: new Date().toISOString(), last_used_at: new Date().toISOString(), is_banned: false }
            );
          }
        } catch (innerErr) {
          console.warn(`Could not process hashtag ${tag}:`, innerErr);
        }
      }
    } catch (err) {
      console.error("CentralManager: Failed to register hashtags", err);
    }
  }

  /**
   * Fetch trending hashtags
   */
  static async getTrendingHashtags(limit = 10) {
    try {
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        'hashtags',
        [
          Query.equal('is_banned', false),
          Query.orderDesc('count'),
          Query.limit(limit)
        ]
      );
      return response.documents;
    } catch (err) {
      console.warn("CentralManager: Could not fetch trending hashtags. Returning mock data.");
      return [
        { name: 'trending', count: 1204 },
        { name: 'viral', count: 980 },
        { name: 'seenly', count: 850 }
      ];
    }
  }

  // ==========================================
  // USERNAME MANAGEMENT
  // ==========================================

  /**
   * Check if a username is globally available
   */
  static async checkUsernameAvailability(username, currentUserId = null) {
    if (!username || username.length < 3) {
      return { available: false, reason: "Username too short" };
    }
    
    const cleanUsername = username.toLowerCase().trim();
    const reserved = ['admin', 'root', 'support', 'help', 'seenly', 'official'];
    
    if (reserved.includes(cleanUsername)) {
      return { available: false, reason: "Reserved username" };
    }

    try {
      const response = await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.usersCollectionId,
        [Query.equal('username', cleanUsername)]
      );

      if (response.documents.length === 0) {
        return { available: true };
      }

      // If found, check if it belongs to the current user
      if (currentUserId && response.documents[0].$id === currentUserId) {
        return { available: true };
      }

      return { available: false, reason: "Username already taken" };
    } catch (err) {
      console.error("CentralManager: Error checking username", err);
      // Fail open for now so users aren't locked out if DB errors
      return { available: true, warn: true };
    }
  }
}

export default CentralManager;
