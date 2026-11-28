/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, RotateCcw, Film } from 'lucide-react';

// Global mute state shared across all advanced video players
let globalMutedState = true;

const isVideoAssetUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const clean = url.split('#')[0].split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogv)$/i.test(clean) || clean.includes('/video') || clean.includes('/reels/videos/');
};

const AdvancedVideoPlayer = ({
  src,
  poster,
  autoPlay = true,
  loop = false,
  muted = true,
  minimal = false,
  gifPreview = false,
  gifDuration = 6,
  objectFit = "cover",
  className = '',
  filterCss = 'none',
  musicUrl = '',
  musicStartTime = 0,
  musicVolume = 0.8,
  videoVolume = 1,
}) => {
  const playerIdRef = useRef(Math.random().toString(36).substring(2, 9));
  const videoRef = useRef(null);
  const bgMusicRef = useRef(null);
  const containerRef = useRef(null);
  const progressContainerRef = useRef(null);
  const progressRef = useRef(null);
  const progressThumbRef = useRef(null);

  const safePoster = poster && !isVideoAssetUrl(poster) ? poster : undefined;
  const effectiveSrc = src && !safePoster && !src.includes('#') ? `${src}#t=0.05` : src;

  const [isPlaying, setIsPlaying] = useState(false);
  const [userActivated, setUserActivated] = useState(!gifPreview);
  const [isMuted, setIsMuted] = useState(gifPreview ? true : globalMutedState);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showDoubleTapIndicator, setShowDoubleTapIndicator] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hasFirstFrame, setHasFirstFrame] = useState(Boolean(safePoster));
  const [isEnded, setIsEnded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const controlsTimeoutRef = useRef(null);
  const playTimeoutRef = useRef(null);
  const lastTapRef = useRef({ time: 0, x: 0 });
  const isDraggingRef = useRef(false);
  const hasSeekedForPoster = useRef(false);
  const hasAutoPlayedInViewRef = useRef(false);
  const isGifModeRef = useRef(Boolean(gifPreview));

  const isGifMode = Boolean(gifPreview && !userActivated);
  isGifModeRef.current = isGifMode;

  const updateProgress = () => {
    if (videoRef.current && progressRef.current && !isDraggingRef.current) {
      const current = videoRef.current.currentTime;
      const duration = videoRef.current.duration;
      if (isGifMode && gifDuration > 0 && current >= gifDuration) {
        videoRef.current.currentTime = 0;
        return;
      }
      if (duration > 0) {
        const percent = (current / duration) * 100;
        progressRef.current.style.width = `${percent}%`;
        if (progressThumbRef.current) {
          progressThumbRef.current.style.left = `calc(${percent}% - 6px)`;
        }
      }
    }
  };

  // Intersection Observer — auto-play muted GIF glimpse when visible; pause immediately off-screen
  useEffect(() => {
    const options = {
      root: null,
      rootMargin: '0px',
      threshold: gifPreview ? 0.45 : 0.25
    };

    const handleIntersection = (entries) => {
      entries.forEach(entry => {
        if (!videoRef.current) return;

        if (entry.isIntersecting) {
          setIsVisible(true);

          if (!isEnded && (autoPlay || isGifMode) && !hasAutoPlayedInViewRef.current) {
            if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);
            playTimeoutRef.current = setTimeout(() => {
              if (!videoRef.current) return;
              hasAutoPlayedInViewRef.current = true;
              if (isGifModeRef.current) {
                videoRef.current.muted = true;
              }
              videoRef.current.play().catch(() => {});
            }, 90);
          }
        } else {
          setIsVisible(false);
          hasAutoPlayedInViewRef.current = false;
          if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);

          if (videoRef.current && !videoRef.current.paused) {
            videoRef.current.pause();
          }
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, options);
    const node = containerRef.current;
    if (node) observer.observe(node);

    return () => {
      if (node) observer.unobserve(node);
      if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    };
  }, [isEnded, autoPlay, gifPreview, isGifMode]);

  const activateFullPlayback = (e) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;
    setUserActivated(true);
    setIsEnded(false);
    setIsMuted(false);
    globalMutedState = false;
    videoRef.current.muted = false;
    window.dispatchEvent(new CustomEvent('sync-video-mute', { detail: { muted: false } }));
    window.dispatchEvent(new CustomEvent('sync-video-play', { detail: { id: playerIdRef.current } }));
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
    }
  };

  const togglePlay = (e) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;

    if (isGifMode) {
      activateFullPlayback(e);
      return;
    }

    const unmuteIfPaused = () => {
      if (isMuted || videoRef.current.muted) {
        setIsMuted(false);
        globalMutedState = false;
        videoRef.current.muted = false;
        window.dispatchEvent(new CustomEvent('sync-video-mute', { detail: { muted: false } }));
      }
    };

    if (isEnded) {
      videoRef.current.currentTime = 0;
      setIsEnded(false);
      unmuteIfPaused();
      videoRef.current.play().catch(err => console.log('Play prevented:', err));
    } else if (videoRef.current.paused) {
      unmuteIfPaused();
      videoRef.current.play().catch(err => console.log('Play prevented:', err));
    } else {
      videoRef.current.pause();
    }
  };

  const toggleMute = (e) => {
    if (e) e.stopPropagation();
    if (isGifMode) {
      activateFullPlayback(e);
      return;
    }
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    globalMutedState = newMutedState;
    if (videoRef.current) {
      videoRef.current.muted = newMutedState;
    }
    window.dispatchEvent(new CustomEvent('sync-video-mute', { detail: { muted: newMutedState } }));
  };

  // Sync attached post musicUrl with video play/pause & mute state
  useEffect(() => {
    if (!musicUrl) return;
    if (!bgMusicRef.current) {
      bgMusicRef.current = new Audio(musicUrl);
      bgMusicRef.current.loop = true;
    } else if (bgMusicRef.current.src !== musicUrl) {
      bgMusicRef.current.src = musicUrl;
    }
    const audio = bgMusicRef.current;
    audio.volume = Math.max(0, Math.min(1, Number(musicVolume) || 0.8));

    if (videoRef.current) {
      videoRef.current.volume = Math.max(0, Math.min(1, Number(videoVolume) ?? 1));
    }

    if (isPlaying && !isMuted && !isGifMode) {
      if (audio.paused) {
        try {
          if (Math.abs((audio.currentTime || 0) - Number(musicStartTime || 0)) > 15) {
            audio.currentTime = Number(musicStartTime) || 0;
          }
        } catch {}
        audio.play().catch(() => {});
      }
    } else {
      if (!audio.paused) audio.pause();
    }
  }, [musicUrl, musicStartTime, musicVolume, videoVolume, isPlaying, isMuted, isGifMode]);

  useEffect(() => {
    return () => {
      if (bgMusicRef.current) {
        bgMusicRef.current.pause();
        bgMusicRef.current.removeAttribute('src');
        bgMusicRef.current = null;
      }
    };
  }, []);

  // Sync mute state across all video instances
  useEffect(() => {
    const handleSyncMute = (e) => {
      const shouldMute = e.detail.muted;
      setIsMuted(shouldMute);
      globalMutedState = shouldMute;
      if (videoRef.current && !isGifModeRef.current) {
        videoRef.current.muted = shouldMute;
      }
    };

    // Sync play state to ensure only one video plays at a time
    const handleSyncPlay = (e) => {
      if (e.detail.id !== playerIdRef.current && videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    };
    
    // Pause when app goes to background or tab is hidden
    const handleVisibilityChange = () => {
      if (document.hidden && videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    };

    window.addEventListener('sync-video-mute', handleSyncMute);
    window.addEventListener('sync-video-play', handleSyncPlay);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      window.removeEventListener('sync-video-mute', handleSyncMute);
      window.removeEventListener('sync-video-play', handleSyncPlay);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Dragging logic for progress bar
  const handlePointerDown = (e) => {
    e.stopPropagation();
    isDraggingRef.current = true;
    if (videoRef.current) videoRef.current.pause();
    handlePointerMove(e);
    
    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerup', handlePointerUp);
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current || !progressContainerRef.current || !videoRef.current) return;
    
    const rect = progressContainerRef.current.getBoundingClientRect();
    let pos = (e.clientX - rect.left) / rect.width;
    pos = Math.max(0, Math.min(1, pos));
    
    const percent = pos * 100;
    if (progressRef.current) progressRef.current.style.width = `${percent}%`;
    if (progressThumbRef.current) progressThumbRef.current.style.left = `calc(${percent}% - 6px)`;
    
    videoRef.current.currentTime = pos * videoRef.current.duration;
  };

  const handlePointerUp = (e) => {
    isDraggingRef.current = false;
    document.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerup', handlePointerUp);
    
    if (videoRef.current && isVisible) {
      if (videoRef.current.currentTime >= videoRef.current.duration) {
        setIsEnded(true);
      } else {
        setIsEnded(false);
        videoRef.current.play().catch(err => console.log('Play prevented:', err));
      }
    }
  };

  const toggleFullscreen = (e) => {
    if (e) e.stopPropagation();
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleMouseMove = () => {
    if (minimal) return;
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 2500);
  };

  const handleMouseLeave = () => {
    if (isPlaying) {
      setShowControls(false);
    }
  };

  const handleTouchStart = (e) => {
    if (minimal) return;
    handleMouseMove();
    
    const touch = e.touches[0];
    const now = Date.now();
    const timeSinceLastTap = now - lastTapRef.current.time;
    
    if (timeSinceLastTap < 300) {
      const rect = containerRef.current.getBoundingClientRect();
      const touchX = touch.clientX - rect.left;
      const width = rect.width;
      
      if (videoRef.current) {
        if (touchX < width / 3) {
          videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
          setShowDoubleTapIndicator('left');
          updateProgress();
        } else if (touchX > (width * 2) / 3) {
          videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 10);
          setShowDoubleTapIndicator('right');
          updateProgress();
        }
        
        setTimeout(() => setShowDoubleTapIndicator(null), 500);
      }
    }
    
    lastTapRef.current = { time: now, x: touch.clientX };
  };

  return (
    <div 
      ref={containerRef}
      className={`relative group bg-black overflow-hidden flex flex-col justify-center items-center w-full ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
    >
      <div className="relative w-full flex items-center justify-center cursor-pointer min-h-[220px] bg-black" onClick={togglePlay}>
        {!hasFirstFrame && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#170926] via-[#1f0e33] to-black pointer-events-none z-10">
            <Film size={26} className="text-purple-300/60 animate-pulse mb-1.5" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-purple-200/50">Loading Video Preview...</span>
          </div>
        )}

        <video
          ref={videoRef}
          src={effectiveSrc}
          poster={safePoster}
          style={filterCss && filterCss !== 'none' ? { filter: filterCss } : undefined}
          className={`w-full block select-none transition-opacity duration-200 ${
            objectFit === 'contain' ? 'max-h-[62vh] min-h-[220px] object-contain mx-auto' : `h-full object-${objectFit}`
          } ${hasFirstFrame ? 'opacity-100' : 'opacity-0'}`}
          controlsList="nodownload nofullscreen noremoteplayback"
          disablePictureInPicture
          disableRemotePlayback
          onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); return false; }}
          preload={isVisible || userActivated ? 'auto' : 'auto'}
          loop={minimal || isGifMode || loop}
          muted={isGifMode ? true : isMuted}
          playsInline
          webkit-playsinline="true"
          onTimeUpdate={updateProgress}
          onLoadedMetadata={() => {
            setIsLoading(false);
            if (!safePoster && videoRef.current && videoRef.current.currentTime === 0 && !isPlaying && !isGifMode) {
              try {
                videoRef.current.currentTime = 0.25;
                hasSeekedForPoster.current = true;
              } catch (_) {}
            }
          }}
          onLoadedData={() => {
            setHasFirstFrame(true);
            setIsLoading(false);
          }}
          onCanPlay={() => {
            setHasFirstFrame(true);
            setIsLoading(false);
            if (isVisible && (autoPlay || isGifMode) && !hasAutoPlayedInViewRef.current && videoRef.current && videoRef.current.paused && !isEnded) {
              hasAutoPlayedInViewRef.current = true;
              videoRef.current.play().catch(() => {});
            }
          }}
          onSeeked={() => {
            setHasFirstFrame(true);
          }}
          onPlay={() => { 
            if (hasSeekedForPoster.current && videoRef.current && !isGifMode) {
              videoRef.current.currentTime = 0;
              hasSeekedForPoster.current = false;
            }
            setHasFirstFrame(true);
            setIsPlaying(true); 
            setIsEnded(false); 
            setIsLoading(false); 
            window.dispatchEvent(new CustomEvent('sync-video-play', { detail: { id: playerIdRef.current } }));
          }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => { setIsPlaying(false); setIsEnded(true); }}
          onPlaying={() => { setHasFirstFrame(true); setIsLoading(false); }}
          onError={(e) => { console.error('Video load error:', e.target.error); setIsLoading(false); }}
        />

        {/* Play/Pause/Replay Center Indicator (visible whenever paused or ended) */}
        {!minimal && (!isPlaying || isEnded) && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/15 transition-opacity duration-300 pointer-events-none z-10">
            <div className="w-14 h-14 rounded-full bg-black/50 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shadow-lg">
              {isEnded ? (
                <RotateCcw size={26} />
              ) : (
                <Play fill="currentColor" size={28} className="ml-0.5" />
              )}
            </div>
          </div>
        )}

        {/* Double Tap Indicators */}
        {!minimal && showDoubleTapIndicator === 'left' && (
          <div className="absolute left-8 top-1/2 -translate-y-1/2 flex flex-col items-center animate-pulse text-white bg-black/40 p-4 rounded-full backdrop-blur-sm pointer-events-none z-10">
            <span className="text-2xl font-bold">-10s</span>
          </div>
        )}
        {!minimal && showDoubleTapIndicator === 'right' && (
          <div className="absolute right-8 top-1/2 -translate-y-1/2 flex flex-col items-center animate-pulse text-white bg-black/40 p-4 rounded-full backdrop-blur-sm pointer-events-none z-10">
            <span className="text-2xl font-bold">+10s</span>
          </div>
        )}

        {/* Fullscreen Icon (Top Right) */}
        {!minimal && (
          <button 
            onClick={toggleFullscreen} 
            className={`absolute top-3 right-3 p-2 rounded-full bg-black/45 backdrop-blur-sm text-white/90 hover:text-white drop-shadow-md transition-all z-20 ${
              isVisible && (showControls || !isPlaying || isGifMode) ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>
        )}

        {/* Mute / Unmute Button (Bottom Right) */}
        {!minimal && (
          <button 
            type="button"
            onClick={toggleMute} 
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            className="absolute bottom-3 right-3 p-2 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white/95 hover:text-white flex items-center justify-center drop-shadow-md transition-all z-20 cursor-pointer"
          >
            {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        )}
      </div>

      {/* Progress Bar with dragging support (hidden during silent GIF glimpse, active once tapped) */}
      {!minimal && !isGifMode && (
        <div 
          ref={progressContainerRef}
          className="w-full h-1.5 bg-gray-200 cursor-pointer relative group/progress z-30 touch-none"
          onPointerDown={handlePointerDown}
        >
          <div 
            ref={progressRef}
            className="absolute top-0 left-0 h-full bg-[#9b62ff] transition-none"
            style={{ width: '0%' }}
          />
          {/* Thumb */}
          <div 
            ref={progressThumbRef}
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-[#9b62ff] rounded-full shadow-md opacity-0 group-hover/progress:opacity-100 transition-opacity"
            style={{ left: '-6px' }}
          />
        </div>
      )}
    </div>
  );
};

export default AdvancedVideoPlayer;
