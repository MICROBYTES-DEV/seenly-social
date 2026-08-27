import React, { useState, useEffect, useRef } from 'react';
import { Play, Film, Music, Image as ImageIcon } from 'lucide-react';

// In-memory memory-efficient thumbnail cache for instant zero-cpu frame reuse
const THUMB_CACHE = new Map();

/**
 * SmartMediaThumbnail:
 * - Instant frame capture from video without heavy processing
 * - Caches extracted thumbnails in memory so video decoders are freed immediately
 * - 100% resilient fallback: never shows broken/black/blank cards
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
  const mediaUrl = src || videoUrl || '';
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

  const [cachedPoster, setCachedPoster] = useState(() => THUMB_CACHE.get(mediaUrl) || null);
  const [loadError, setLoadError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(Boolean(THUMB_CACHE.get(mediaUrl)));
  const videoRef = useRef(null);

  useEffect(() => {
    if (!mediaUrl) {
      setLoadError(true);
      return;
    }

    if (THUMB_CACHE.has(mediaUrl)) {
      setCachedPoster(THUMB_CACHE.get(mediaUrl));
      setIsLoaded(true);
      return;
    }

    setLoadError(false);
    setIsLoaded(false);

    // If it's a video, capture the first frame cleanly using an off-screen lightweight video element
    if (isVideo && !cachedPoster) {
      let isMounted = true;
      const v = document.createElement('video');
      v.crossOrigin = 'anonymous';
      v.src = mediaUrl + (mediaUrl.includes('#') ? '' : '#t=0.2');
      v.muted = true;
      v.playsInline = true;
      v.preload = 'metadata';

      const handleLoadedData = () => {
        try {
          // If video dimensions are available, extract frame
          if (v.videoWidth > 0 && v.videoHeight > 0) {
            const canvas = document.createElement('canvas');
            // Scale down thumbnail to save memory (max 320px)
            const scale = Math.min(1, 320 / Math.max(v.videoWidth, v.videoHeight));
            canvas.width = Math.max(64, Math.floor(v.videoWidth * scale));
            canvas.height = Math.max(64, Math.floor(v.videoHeight * scale));
            const ctx = canvas.getContext('2d', { willReadFrequently: false });
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

            THUMB_CACHE.set(mediaUrl, dataUrl);
            if (isMounted) {
              setCachedPoster(dataUrl);
              setIsLoaded(true);
            }
          }
        } catch (err) {
          // CORS or decoding fallback: will render direct lightweight video element
          if (isMounted) setIsLoaded(true);
        } finally {
          v.src = '';
          v.remove();
        }
      };

      const handleError = () => {
        if (isMounted) {
          // Allow native poster / video element to attempt direct playback or fallback
          setIsLoaded(true);
        }
        v.remove();
      };

      v.addEventListener('loadeddata', handleLoadedData, { once: true });
      v.addEventListener('error', handleError, { once: true });

      // Fallback timer in case video metadata takes too long
      const timeout = setTimeout(() => {
        if (isMounted && !isLoaded) {
          setIsLoaded(true);
        }
        v.remove();
      }, 3000);

      return () => {
        isMounted = false;
        clearTimeout(timeout);
        v.removeEventListener('loadeddata', handleLoadedData);
        v.removeEventListener('error', handleError);
        v.src = '';
        v.remove();
      };
    }
  }, [mediaUrl, isVideo]);

  // Fallback Vibrant Seenly Placeholder (Never blank!)
  const renderFallback = () => (
    <div className={`w-full h-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-br from-[#1a0826] via-[#2d0b42] to-[#0f0417] ${className}`}>
      {/* Background ambient glow */}
      <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/10 via-purple-500/20 to-pink-500/15" />
      
      {fallbackAvatar ? (
        <img 
          src={fallbackAvatar} 
          alt={creatorName || 'Seenly'} 
          className="w-10 h-10 rounded-full object-cover border border-white/20 shadow-md relative z-10 opacity-90"
          onError={(e) => { e.target.style.display = 'none'; }}
        />
      ) : (
        <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center relative z-10 backdrop-blur-xs border border-white/10 shadow-xs">
          {isVideo ? <Film size={18} className="text-cyan-400" /> : <ImageIcon size={18} className="text-pink-400" />}
        </div>
      )}

      {title && shape === 'card' && (
        <span className="text-[10px] font-semibold text-white/80 line-clamp-1 px-2 mt-1 relative z-10 text-center">
          {title}
        </span>
      )}
    </div>
  );

  if (loadError || !mediaUrl) {
    return renderFallback();
  }

  // 1. Cached frame snapshot (Fastest, 0 CPU / 0 Video Decoders)
  if (cachedPoster) {
    return (
      <img
        src={cachedPoster}
        alt={alt}
        className={className}
        loading="lazy"
        onError={() => setLoadError(true)}
      />
    );
  }

  // 2. Direct Image
  if (!isVideo) {
    return (
      <img
        src={mediaUrl}
        alt={alt}
        className={className}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onError={() => setLoadError(true)}
      />
    );
  }

  // 3. Lightweight Native Video Element for Video Preview (before frame is cached)
  return (
    <div className="w-full h-full relative overflow-hidden bg-[#0d0216]">
      <video
        ref={videoRef}
        src={`${mediaUrl}#t=0.2`}
        preload="metadata"
        muted
        playsInline
        className={`${className} pointer-events-none`}
        onLoadedData={() => setIsLoaded(true)}
        onError={() => setLoadError(true)}
      />
      {!isLoaded && (
        <div className="absolute inset-0 bg-[#120320] animate-pulse flex items-center justify-center">
          <Film size={16} className="text-purple-400/40" />
        </div>
      )}
    </div>
  );
};

export default SmartMediaThumbnail;
