/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, RotateCcw, Loader2 } from 'lucide-react';

const AdvancedVideoPlayer = ({ src, poster, autoPlay = true, loop = false, muted = true, minimal = false, className = '' }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressContainerRef = useRef(null);
  const progressRef = useRef(null);
  const progressThumbRef = useRef(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showDoubleTapIndicator, setShowDoubleTapIndicator] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoadedSrc, setHasLoadedSrc] = useState(false);
  
  const controlsTimeoutRef = useRef(null);
  const playTimeoutRef = useRef(null);
  const lastTapRef = useRef({ time: 0, x: 0 });
  const isDraggingRef = useRef(false);
  const hasTriggeredLoadRef = useRef(false);

  const updateProgress = () => {
    if (videoRef.current && progressRef.current && !isDraggingRef.current) {
      const current = videoRef.current.currentTime;
      const duration = videoRef.current.duration;
      if (duration > 0) {
        const percent = (current / duration) * 100;
        progressRef.current.style.width = `${percent}%`;
        if (progressThumbRef.current) {
          progressThumbRef.current.style.left = `calc(${percent}% - 6px)`;
        }
      }
    }
  };

  // Load video source dynamically — only when visible
  const loadAndPlay = useCallback(() => {
    if (!videoRef.current || !src) return;
    
    if (!hasTriggeredLoadRef.current) {
      hasTriggeredLoadRef.current = true;
      setIsLoading(true);
      
      // Set the src dynamically so browser doesn't preload
      videoRef.current.src = src;
      videoRef.current.load();
      setHasLoadedSrc(true);
    }
    
    // Once enough data is available, play
    const tryPlay = () => {
      if (videoRef.current && videoRef.current.readyState >= 2) {
        setIsLoading(false);
        if (autoPlay) {
          const playPromise = videoRef.current.play();
          if (playPromise !== undefined) {
            playPromise.catch(err => console.log('Auto-play prevented:', err));
          }
        }
      }
    };

    // Check if already ready
    if (videoRef.current.readyState >= 2) {
      tryPlay();
    } else {
      // Listen for enough data
      const onCanPlay = () => {
        tryPlay();
        videoRef.current?.removeEventListener('canplay', onCanPlay);
      };
      videoRef.current.addEventListener('canplay', onCanPlay);
    }
  }, [src, autoPlay]);

  // Intersection Observer — TRUE lazy loading
  useEffect(() => {
    const options = {
      root: null,
      rootMargin: '200px', // Start loading 200px before entering viewport
      threshold: 0.1
    };

    const handleIntersection = (entries) => {
      entries.forEach(entry => {
        if (!videoRef.current) return;
        
        if (entry.isIntersecting) {
          setIsVisible(true);
          
          if (!isEnded) {
            if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);
            playTimeoutRef.current = setTimeout(() => {
              loadAndPlay();
            }, 100);
          }
        } else {
          setIsVisible(false);
          if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);
          
          // Pause when out of view
          if (videoRef.current && !videoRef.current.paused) {
            videoRef.current.pause();
          }
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, options);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      if (containerRef.current) observer.unobserve(containerRef.current);
      if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);
    };
  }, [isEnded, loadAndPlay]);

  const togglePlay = (e) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;
    
    if (isEnded) {
      videoRef.current.currentTime = 0;
      setIsEnded(false);
      videoRef.current.play().catch(err => console.log('Play prevented:', err));
    } else if (!hasTriggeredLoadRef.current) {
      // First click — load and play
      loadAndPlay();
    } else if (videoRef.current.paused) {
      videoRef.current.play().catch(err => console.log('Play prevented:', err));
    } else {
      videoRef.current.pause();
    }
  };

  const toggleMute = (e) => {
    if (e) e.stopPropagation();
    setIsMuted(!isMuted);
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
  };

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
      <div className="relative w-full h-full flex-1 flex items-center justify-center cursor-pointer" onClick={togglePlay}>
        <video
          ref={videoRef}
          poster={poster}
          className="w-full h-full block object-cover"
          preload="none"
          loop={minimal ? true : loop}
          muted={isMuted}
          playsInline
          webkit-playsinline="true"
          onTimeUpdate={updateProgress}
          onPlay={() => { setIsPlaying(true); setIsEnded(false); setIsLoading(false); }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => { setIsPlaying(false); setIsEnded(true); }}
          onWaiting={() => {
            // Optional: Debounce loading spinner so it doesn't flicker on short buffers
            if (!minimal && !isLoading) setIsLoading(true);
          }}
          onPlaying={() => setIsLoading(false)}
          onError={(e) => { console.error('Video load error:', e.target.error); setIsLoading(false); }}
        />

        {/* Loading Spinner */}
        {isLoading && !minimal && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none z-10">
            <Loader2 size={32} className="text-white animate-spin" />
          </div>
        )}

        {/* Play/Pause/Replay Center Indicator */}
        {!minimal && !isPlaying && !isLoading && isVisible && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity duration-300 pointer-events-none z-10">
            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-lg">
              {isEnded ? (
                <RotateCcw size={28} />
              ) : (
                <Play fill="currentColor" size={32} className="ml-1" />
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
            className={`absolute top-3 right-3 p-2 text-white/80 hover:text-white drop-shadow-md transition-all z-20 ${
              isVisible && (showControls || !isPlaying) ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        )}

        {/* Permanent Mute Icon (Bottom Right) */}
        {!minimal && (
          <button 
            onClick={toggleMute} 
            className="absolute bottom-3 right-3 p-2 text-white/80 hover:text-white drop-shadow-md transition-all z-20"
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        )}
      </div>

      {/* Progress Bar with dragging support */}
      {!minimal && (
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
