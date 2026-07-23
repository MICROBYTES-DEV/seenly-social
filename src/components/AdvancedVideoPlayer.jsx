import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize } from 'lucide-react';

const AdvancedVideoPlayer = ({ src, poster, autoPlay = true, loop = true, muted = true, className = '' }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);
  const [progress, setProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showDoubleTapIndicator, setShowDoubleTapIndicator] = useState(null); // 'left' | 'right' | null
  const [isVisible, setIsVisible] = useState(false);
  
  const controlsTimeoutRef = useRef(null);
  const lastTapRef = useRef({ time: 0, x: 0 });

  // Intersection Observer for Auto Play/Pause based on visibility
  useEffect(() => {
    const options = {
      root: null,
      rootMargin: '0px',
      threshold: 0.6 // Play when 60% of video is visible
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
      if (containerRef.current) {
        observer.unobserve(containerRef.current);
      }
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

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const duration = videoRef.current.duration;
      if (duration > 0) {
        setProgress((current / duration) * 100);
      }
    }
  };

  const handleProgressClick = (e) => {
    e.stopPropagation();
    if (videoRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const pos = (e.clientX - rect.left) / rect.width;
      videoRef.current.currentTime = pos * videoRef.current.duration;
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
      // It's a double tap
      const rect = containerRef.current.getBoundingClientRect();
      const touchX = touch.clientX - rect.left;
      const width = rect.width;
      
      if (videoRef.current) {
        if (touchX < width / 3) {
          // Double tap left side -> rewind 10s
          videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
          setShowDoubleTapIndicator('left');
        } else if (touchX > (width * 2) / 3) {
          // Double tap right side -> forward 10s
          videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 10);
          setShowDoubleTapIndicator('right');
        }
        
        setTimeout(() => setShowDoubleTapIndicator(null), 500);
      }
    }
    
    lastTapRef.current = { time: now, x: touch.clientX };
  };

  return (
    <div 
      ref={containerRef}
      className={`relative group bg-black overflow-hidden flex justify-center items-center ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onClick={togglePlay}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        className="w-full h-full object-contain block"
        preload="metadata"
        loop={loop}
        muted={isMuted}
        playsInline
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />

      {/* Play/Pause Center Indicator (visible briefly when toggled or paused) */}
      {!isPlaying && isVisible && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition-opacity duration-300">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white cursor-pointer hover:bg-white/30 transition-all scale-100 hover:scale-110 shadow-lg">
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

      {/* Bottom Controls Bar */}
      <div 
        className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-12 pb-4 px-4 transition-opacity duration-300 ${
          isVisible && (showControls || !isPlaying) ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={(e) => e.stopPropagation()} // Prevent toggling play when interacting with controls
      >
        {/* Progress Bar */}
        <div 
          className="w-full h-1.5 bg-white/30 rounded-full mb-4 cursor-pointer relative group/progress"
          onClick={handleProgressClick}
        >
          <div 
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
          {/* Thumb */}
          <div 
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-md opacity-0 group-hover/progress:opacity-100 transition-opacity"
            style={{ left: `calc(${progress}% - 6px)` }}
          />
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-4">
            <button onClick={togglePlay} className="hover:text-blue-400 transition-colors focus:outline-none">
              {isPlaying ? <Pause fill="currentColor" size={20} /> : <Play fill="currentColor" size={20} />}
            </button>
            <button onClick={toggleMute} className="hover:text-blue-400 transition-colors focus:outline-none">
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
          </div>
          
          <div className="flex items-center gap-4">
            <button onClick={toggleFullscreen} className="hover:text-blue-400 transition-colors focus:outline-none">
              {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedVideoPlayer;
