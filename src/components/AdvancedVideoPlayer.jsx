import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize } from 'lucide-react';

const AdvancedVideoPlayer = ({ src, poster, autoPlay = true, loop = true, muted = true, className = '' }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressRef = useRef(null);
  const progressThumbRef = useRef(null);
  const animationRef = useRef(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showDoubleTapIndicator, setShowDoubleTapIndicator] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  
  const controlsTimeoutRef = useRef(null);
  const lastTapRef = useRef({ time: 0, x: 0 });

  // requestAnimationFrame loop for buttery smooth progress bar (no React re-renders!)
  const updateProgress = () => {
    if (videoRef.current && progressRef.current) {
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
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(updateProgress);
    }
  };

  useEffect(() => {
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(updateProgress);
    } else if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying]);

  // Intersection Observer for Auto Play/Pause based on visibility
  useEffect(() => {
    const options = {
      root: null,
      rootMargin: '0px',
      threshold: 0.6
    };

    const handleIntersection = (entries) => {
      entries.forEach(entry => {
        if (!videoRef.current) return;
        
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (autoPlay) {
            videoRef.current.play().catch(err => console.log('Auto-play prevented:', err));
          }
        } else {
          setIsVisible(false);
          if (!videoRef.current.paused) {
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
    };
  }, [autoPlay]);

  const togglePlay = (e) => {
    if (e) e.stopPropagation();
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(err => console.log('Play prevented:', err));
      } else {
        videoRef.current.pause();
      }
    }
  };

  const toggleMute = (e) => {
    if (e) e.stopPropagation();
    setIsMuted(!isMuted);
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
  };

  const handleProgressClick = (e) => {
    e.stopPropagation();
    if (videoRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const pos = (e.clientX - rect.left) / rect.width;
      videoRef.current.currentTime = pos * videoRef.current.duration;
      updateProgress(); // immediately update visual state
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
    handleMouseMove();
    
    // Double tap to seek logic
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
      {/* Video Element Wrapper for maintaining clicks */}
      <div className="relative w-full h-full flex-1 flex items-center justify-center cursor-pointer" onClick={togglePlay}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          className="w-full h-full block object-cover"
          preload="metadata"
          loop={loop}
          muted={isMuted}
          playsInline
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
        />

        {/* Play/Pause Center Indicator */}
        {!isPlaying && isVisible && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity duration-300">
            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/30 transition-all scale-100 hover:scale-110 shadow-lg">
              <Play fill="currentColor" size={32} className="ml-1" />
            </div>
          </div>
        )}

        {/* Double Tap Indicators */}
        {showDoubleTapIndicator === 'left' && (
          <div className="absolute left-8 top-1/2 -translate-y-1/2 flex flex-col items-center animate-pulse text-white bg-black/40 p-4 rounded-full backdrop-blur-sm">
            <span className="text-2xl font-bold">-10s</span>
          </div>
        )}
        {showDoubleTapIndicator === 'right' && (
          <div className="absolute right-8 top-1/2 -translate-y-1/2 flex flex-col items-center animate-pulse text-white bg-black/40 p-4 rounded-full backdrop-blur-sm">
            <span className="text-2xl font-bold">+10s</span>
          </div>
        )}

        {/* Fullscreen Icon (Top Right) */}
        <button 
          onClick={toggleFullscreen} 
          className={`absolute top-3 right-3 p-2 rounded-full bg-black/40 backdrop-blur-sm text-white hover:bg-black/60 transition-all z-20 ${
            isVisible && (showControls || !isPlaying) ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>

        {/* Permanent Mute Icon (Bottom Right) */}
        <button 
          onClick={toggleMute} 
          className="absolute bottom-3 right-3 p-2 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition-all z-20 shadow-md"
        >
          {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      {/* Progress Bar (Bottom Edge, outside the video overlay on the card) */}
      <div 
        className="w-full h-1.5 bg-gray-200 cursor-pointer relative group/progress z-30"
        onClick={handleProgressClick}
      >
        <div 
          ref={progressRef}
          className="absolute top-0 left-0 h-full bg-[#ee2a7b] transition-none"
          style={{ width: '0%' }}
        />
        {/* Thumb */}
        <div 
          ref={progressThumbRef}
          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-[#ee2a7b] rounded-full shadow-md opacity-0 group-hover/progress:opacity-100 transition-opacity"
          style={{ left: '-6px' }}
        />
      </div>
    </div>
  );
};

export default AdvancedVideoPlayer;
