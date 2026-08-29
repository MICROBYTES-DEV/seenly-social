/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React from 'react';
import clipsIconImg from '../assets/clips-icon.png';
import clipsIconActiveImg from '../assets/clips-icon-active.png';

export const SeenlyClipsIcon = ({ 
  size = 24, 
  className = '', 
  isActive = false,
  style = {} 
}) => {
  return (
    <div 
      className={`relative inline-flex items-center justify-center shrink-0 transition-transform duration-200 ${
        isActive ? 'scale-110 drop-shadow-[0_3px_10px_rgba(255,0,0,0.5)]' : 'opacity-85 hover:opacity-100 hover:scale-105'
      } ${className}`}
      style={{ width: `${size}px`, height: `${size}px`, ...style }}
    >
      <img 
        src={isActive ? clipsIconActiveImg : clipsIconImg} 
        alt="Seenly Clips" 
        className="w-full h-full object-contain select-none pointer-events-none"
        draggable={false}
      />
    </div>
  );
};

export default SeenlyClipsIcon;
