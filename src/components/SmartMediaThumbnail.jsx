import React, { useState } from 'react';
import { Play, Film, Music, Image as ImageIcon } from 'lucide-react';
import { generateOfflineAvatar } from './demoData';

/**
 * Crash-Proof Ultra-Lightweight SmartMediaThumbnail:
 * - 0 off-screen video elements (prevents Chromium GPU media decoder crash)
 * - Instant rendering with resilient fallbacks
 * - Never leaves empty black or broken boxes
 */
export const SmartMediaThumbnail = ({
  src,
  videoUrl,
  alt = 'Media Thumbnail',
  className = 'w-full h-full object-cover',
  fallbackAvatar = null,
  title = '',
  creatorName = '',
  shape = 'circle', // 'circle' | 'card' | 'banner'
}) => {
  const [loadError, setLoadError] = useState(false);
  const mediaUrl = src || '';
  const isVideo = Boolean(
    videoUrl ||
    (mediaUrl && (
      mediaUrl.toLowerCase().endsWith('.mp4') ||
      mediaUrl.toLowerCase().endsWith('.webm') ||
      mediaUrl.toLowerCase().endsWith('.mov') ||
      mediaUrl.toLowerCase().includes('/video') ||
      mediaUrl.toLowerCase().includes('reel')
    ))
  );

  // Circle Shape Rendering (Clips / Stories)
  if (shape === 'circle') {
    const hasValidImage = mediaUrl && !loadError;

    return (
      <div 
        className="w-full h-full relative rounded-full aspect-square overflow-hidden bg-gradient-to-br from-[#1b052d] via-[#3A125E] to-[#0f0417] flex items-center justify-center select-none isolate"
        style={{
          WebkitMaskImage: '-webkit-radial-gradient(white, black)',
          maskImage: 'radial-gradient(white, black)',
          transform: 'translateZ(0)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
      >
        {hasValidImage ? (
          <img
            src={mediaUrl}
            alt={alt}
            className="w-full h-full object-cover rounded-full aspect-square"
            loading="lazy"
            onError={() => setLoadError(true)}
          />
        ) : fallbackAvatar ? (
          <img 
            src={fallbackAvatar} 
            alt={creatorName || 'Avatar'} 
            className="w-full h-full object-cover rounded-full aspect-square"
            loading="lazy"
            onError={(e) => { 
              e.target.onerror = null;
              e.target.src = generateOfflineAvatar(creatorName || title || 'Clip');
            }}
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full bg-gradient-to-tr from-[#3A125E] to-[#FFD700]/40">
            <Film size={20} className="text-white opacity-90" />
          </div>
        )}

        {/* Soft Ambient Overlay */}
        <div className="absolute inset-0 bg-black/10 pointer-events-none rounded-full" />
      </div>
    );
  }

  // If it's a video or missing image for card/banner, render an instant, GPU-safe Seenly poster
  if (isVideo || !mediaUrl || loadError) {

    // Card shape for Feed & Search
    return (
      <div className="w-full h-full min-h-[180px] relative overflow-hidden bg-gradient-to-br from-[#120320] via-[#240a38] to-[#0a0212] flex flex-col items-center justify-center p-4 select-none">
        <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/10 via-purple-600/15 to-pink-500/10 pointer-events-none" />
        
        {fallbackAvatar ? (
          <div className="relative z-10 flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-cyan-400 via-purple-500 to-pink-500 shadow-lg">
              <img 
                src={fallbackAvatar} 
                alt={creatorName || 'Creator'} 
                className="w-full h-full rounded-full object-cover bg-black"
                loading="lazy"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
            {creatorName && (
              <span className="text-xs font-bold text-white/90 tracking-wide lowercase">
                @{creatorName}
              </span>
            )}
          </div>
        ) : (
          <div className="relative z-10 w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10 shadow-lg">
            {isVideo ? <Film size={22} className="text-cyan-400" /> : <ImageIcon size={22} className="text-pink-400" />}
          </div>
        )}

        {title && (
          <span className="text-[11px] font-medium text-purple-200/80 text-center line-clamp-1 mt-2 relative z-10 px-2 max-w-full">
            {title}
          </span>
        )}

        {isVideo && (
          <div className="absolute bottom-3 right-3 z-10 bg-black/60 backdrop-blur-md px-2 py-1 rounded-full flex items-center gap-1 border border-white/10">
            <Play size={10} fill="white" className="text-white" />
            <span className="text-[9px] font-bold text-white uppercase tracking-wider">Clip</span>
          </div>
        )}
      </div>
    );
  }

  // Direct Image Rendering (0 GPU video decoder overhead)
  return (
    <img
      src={mediaUrl}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setLoadError(true)}
    />
  );
};

export default SmartMediaThumbnail;
