/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React from 'react';

export const extractTags = (text) => {
  if (!text) return { hashtags: [], mentions: [] };
  const hashtagRegex = /#([\w\u0590-\u05ff\u0600-\u06ff\u0900-\u097f]+)/g;
  const mentionRegex = /@([a-zA-Z0-9_.]+)/g;
  
  const hashtags = [];
  const mentions = [];
  
  let match;
  while ((match = hashtagRegex.exec(text)) !== null) {
    hashtags.push(match[1].toLowerCase());
  }
  
  while ((match = mentionRegex.exec(text)) !== null) {
    mentions.push(match[1].toLowerCase());
  }
  
  return {
    hashtags: [...new Set(hashtags)],
    mentions: [...new Set(mentions)]
  };
};

export const renderTextWithTags = (text, onHashtagClick, onMentionClick) => {
  if (!text) return null;
  if (typeof text !== 'string') return text;
  
  // A comprehensive regex that matches URLs, Hashtags, and Mentions
  const parseRegex = /(https?:\/\/[^\s]+|#[\w\u0590-\u05ff\u0600-\u06ff\u0900-\u097f]+|@[a-zA-Z0-9_.]+)/g;
  
  return text.split(parseRegex).map((part, i) => {
    if (!part) return null;
    
    // Handle URLs
    if (part.match(/^https?:\/\/[^\s]+/)) {
      return (
        <a 
          key={i} 
          href={part} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="text-blue-500 hover:underline break-all"
          onClick={(e) => e.stopPropagation()}
        >
          {part.replace(/^https?:\/\/(www\.)?/, '')}
        </a>
      );
    }
    
    // Handle Hashtags
    if (part.startsWith('#')) {
      const slug = part.substring(1).toLowerCase();
      return (
        <span 
          key={i} 
          role="button"
          tabIndex={0}
          className="text-[#3A125E] hover:text-[#6b21a8] hover:underline font-bold cursor-pointer transition-colors"
          onClick={(e) => {
            e.stopPropagation();
            if (onHashtagClick) onHashtagClick(slug);
          }}
        >
          #{part.substring(1)}
        </span>
      );
    }
    
    // Handle Mentions
    if (part.startsWith('@')) {
      return (
        <span 
          key={i} 
          className="text-blue-600 hover:text-blue-800 font-semibold cursor-pointer transition-colors bg-blue-50 px-1 rounded-sm"
          onClick={(e) => {
            e.stopPropagation();
            if (onMentionClick) onMentionClick(part.substring(1));
          }}
        >
          {part}
        </span>
      );
    }
    
    // Normal text
    return <span key={i}>{part}</span>;
  });
};
