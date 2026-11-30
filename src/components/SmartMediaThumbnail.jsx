import React, { useState, useEffect } from 'react';
import { Play, Film, Music, Image as ImageIcon } from 'lucide-react';
import { generateOfflineAvatar } from './demoData';

// Singleton sequential video-frame thumbnail extractor (max 1 hidden decoder alive at any moment)
const extractedThumbCache = new Map();
const extractQueue = [];
let isExtracting = false;

const isVideoUrl = (url = '') => {
  if (!url || typeof url !== 'string') return false;
  const clean = url.split('#')[0].split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogv)$/i.test(clean) || clean.includes('/video') || clean.includes('/reels/videos/');
};

const computeCanvasLuma = (ctx, width, height) => {
  try {
    const data = ctx.getImageData(0, 0, width, height).data;
    let sum = 0;
    let samples = 0;
    for (let i = 0; i < data.length; i += 16) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      samples++;
    }
    return samples > 0 ? sum / samples : 255;
  } catch (_) {
    return 255;
  }
};

const runNextExtraction = () => {
  if (isExtracting || extractQueue.length === 0) return;
  const { videoUrl, cb } = extractQueue.shift();
  if (extractedThumbCache.has(videoUrl)) {
    cb(extractedThumbCache.get(videoUrl));
    runNextExtraction();
    return;
  }
  isExtracting = true;

  let finished = false;
  let seekRetryDone = false;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.crossOrigin = 'anonymous';

  const done = (result) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.remove();
    } catch (_) {}
    if (result) extractedThumbCache.set(videoUrl, result);
    cb(result || null);
    isExtracting = false;
    runNextExtraction();
  };

  const timer = setTimeout(() => done(null), 5500);

  video.onloadedmetadata = () => {
    try {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 2.5;
      video.currentTime = Math.min(1.4, Math.max(0.55, dur * 0.28));
    } catch (_) {
      done(null);
    }
  };

  video.onseeked = () => {
    try {
      const w = video.videoWidth || 240;
      const h = video.videoHeight || 240;
      if (!w || !h) return done(null);
      const scale = Math.min(1, 220 / Math.max(w, h));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(80, Math.round(w * scale));
      canvas.height = Math.max(80, Math.round(h * scale));
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const avgLuma = computeCanvasLuma(ctx, canvas.width, canvas.height);

      // Avoid blank/black intro fade frames by sampling mid-clip once before falling back
      if (avgLuma < 18 && !seekRetryDone) {
        seekRetryDone = true;
        const dur = Number.isFinite(video.duration) && video.duration > 1.2 ? video.duration : 4;
        const deeperTime = Math.min(Math.max(1.8, dur * 0.55), Math.max(0.8, dur - 0.35));
        if (Math.abs(deeperTime - video.currentTime) > 0.25) {
          video.currentTime = deeperTime;
          return;
        }
      }
      if (avgLuma < 14) {
        return done(null);
      }

      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      done(dataUrl);
    } catch (_) {
      done(null);
    }
  };

  video.onerror = () => done(null);
  video.src = videoUrl;
};

const enqueueThumbnailExtraction = (videoUrl, cb) => {
  if (!videoUrl) return;
  if (extractedThumbCache.has(videoUrl)) {
    cb(extractedThumbCache.get(videoUrl));
    return;
  }
  if (extractQueue.length < 24) {
    extractQueue.push({ videoUrl, cb });
    runNextExtraction();
  }
};

/**
 * Crash-Proof Ultra-Lightweight SmartMediaThumbnail:
 * - Instant rendering with resilient fallbacks
 * - Sequential 1-at-a-time cached frame extraction when Reels have no cover_image_url
 * - Zero lingering GPU video decoders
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
  const rawImage = src && !isVideoUrl(src) ? src : '';
  const effectiveVideo = videoUrl || (src && isVideoUrl(src) ? src : '');
  const [capturedThumb, setCapturedThumb] = useState(() =>
    effectiveVideo && extractedThumbCache.has(effectiveVideo) ? extractedThumbCache.get(effectiveVideo) : null
  );

  useEffect(() => {
    setLoadError(false);
  }, [src, videoUrl]);

  useEffect(() => {
    const needsExtraction = (!rawImage || loadError) && Boolean(effectiveVideo);
    if (!needsExtraction) return;
    if (extractedThumbCache.has(effectiveVideo)) {
      setCapturedThumb(extractedThumbCache.get(effectiveVideo));
      return;
    }
    // Skip background video decoding on low-RAM / Save-Data phones to keep UI smooth
    if (typeof navigator !== 'undefined' && ((navigator.deviceMemory && navigator.deviceMemory <= 2) || navigator.connection?.saveData)) {
      return;
    }
    let active = true;
    enqueueThumbnailExtraction(effectiveVideo, (thumb) => {
      if (active && thumb) setCapturedThumb(thumb);
    });
    return () => { active = false; };
  }, [rawImage, effectiveVideo, loadError]);

  const mediaUrl = (!loadError && rawImage) || capturedThumb || '';
  const isVideo = Boolean(effectiveVideo);

  // Circle Shape Rendering (Clips / Stories)
  if (shape === 'circle') {
    if (mediaUrl) {
      return (
        <img
          src={mediaUrl}
          alt={alt}
          className="w-full h-full object-cover rounded-full block select-none bg-[#F3E8FF]"
          loading="eager"
          decoding="async"
          onError={() => {
            if (mediaUrl === rawImage) {
              setLoadError(true);
            } else {
              setCapturedThumb(null);
            }
          }}
        />
      );
    }

    if (fallbackAvatar) {
      return (
        <img 
          src={fallbackAvatar} 
          alt={creatorName || 'Avatar'} 
          className="w-full h-full object-cover rounded-full block select-none bg-[#F3E8FF]"
          loading="eager"
          decoding="async"
          onError={(e) => { 
            e.target.onerror = null;
            e.target.src = generateOfflineAvatar(creatorName || title || 'Clip');
          }}
        />
      );
    }

    return (
      <div className="flex items-center justify-center w-full h-full rounded-full bg-gradient-to-tr from-[#3A125E] to-[#FFD700]/40 select-none">
        <Film size={20} className="text-white opacity-90" />
      </div>
    );
  }

  // If it's a video without extracted thumbnail or missing image for card/banner, render an instant GPU-safe Seenly poster
  if (!mediaUrl || loadError) {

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
