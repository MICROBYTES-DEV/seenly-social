/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useRef, useEffect } from 'react';
import { renderTextWithTags } from '../utils/textParser';

const PostCaption = ({ content, onHashtagClick, onMentionClick }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTruncatable, setIsTruncatable] = useState(false);
  const contentRef = useRef(null);

  useEffect(() => {
    if (contentRef.current) {
      // Check if the content height is greater than 2 lines (approx 44px)
      if (contentRef.current.scrollHeight > 44) {
        setIsTruncatable(true);
      }
    }
  }, [content]);



  if (!content) return null;

  return (
    <div className="relative mt-2 mb-3">
      <div 
        ref={contentRef}
        className={`text-[#2B2315] text-[14px] leading-[22px] font-medium whitespace-pre-wrap transition-all duration-300 ease-in-out ${!isExpanded ? 'line-clamp-2' : ''}`}
      >
        {renderTextWithTags(content, onHashtagClick, onMentionClick)}
      </div>
      {isTruncatable && !isExpanded && (
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(true);
          }}
          className="text-gray-500 font-semibold text-[13px] hover:text-gray-700 mt-0.5"
        >
          ...more
        </button>
      )}
    </div>
  );
};

export default PostCaption;
