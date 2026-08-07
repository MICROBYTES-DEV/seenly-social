/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';

const terminalMessages = [
  "Waking up the server...",
  "Fetching your personalized feed...",
  "Loading high-quality clips...",
  "Create your own clips and share...",
  "Connect with your friends...",
  "Preparing smooth video playback...",
  "Setting up your profile...",
  "Almost ready..."
];

const SplashScreen = ({ progress = 0, status = "Loading...", isFadingOut = false }) => {
  const [flavorText, setFlavorText] = useState(terminalMessages[0]);
  const [visualProgress, setVisualProgress] = useState(0);

  useEffect(() => {
    let currentIndex = 0;
    const interval = setInterval(() => {
      currentIndex = (currentIndex + 1) % terminalMessages.length;
      setFlavorText(terminalMessages[currentIndex]);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  // Smooth fake progress that catches up to real progress, but never stops entirely until 100
  useEffect(() => {
    const animationInterval = setInterval(() => {
      setVisualProgress(prev => {
        if (prev < progress) {
          return prev + (progress - prev) * 0.1; // Ease towards actual progress
        } else if (prev < 90 && progress < 100) {
          return prev + 0.2; // Slowly creep up while waiting for server
        }
        if (progress >= 100) return 100;
        return prev;
      });
    }, 50);
    return () => clearInterval(animationInterval);
  }, [progress]);

  return (
    <div 
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#FAF7EE] touch-none transition-opacity duration-700 ease-in-out ${isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      <div className="relative flex flex-col items-center justify-center">
        {/* Glowing Background Rings */}
        <div className="absolute w-[200px] h-[200px] rounded-full bg-gradient-to-tr from-[#9B51E0]/20 via-[#D4AF37]/20 to-[#00FFFF]/20 blur-2xl animate-pulse" style={{ animationDuration: '2s' }}></div>
        
        {/* Main Logo Text */}
        <h1 
          className="relative z-10 font-serif font-black italic text-5xl tracking-wider text-[#2B2315]"
          style={{ 
            textShadow: '0 4px 20px rgba(43, 35, 21, 0.15)'
          }}
        >
          Seen.Ly
        </h1>
        
        {/* Subtitle / Tagline */}
        <p className="relative z-10 mt-3 font-sans font-medium text-sm tracking-widest text-[#2B2315]/60 uppercase">
          Elevate Your Rhythm
        </p>

        {/* Loading Bar */}
        <div className="relative z-10 mt-8 w-64 h-2 bg-[#2B2315]/10 rounded-full overflow-hidden shadow-inner">
          <div 
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{ 
              width: `${Math.min(visualProgress, 100)}%`,
              background: 'linear-gradient(to right, #9B51E0, #D4AF37, #00FFFF)',
              boxShadow: '0 0 12px rgba(155, 81, 224, 0.4), 0 0 12px rgba(0, 255, 255, 0.4)'
            }}
          ></div>
        </div>
        
        {/* Dynamic Status Text */}
        <p className="relative z-10 mt-4 font-sans font-bold text-xs tracking-wide text-[#2B2315]/90 transition-all duration-300">
          {status === "Initializing..." ? "Waking up server..." : status}
        </p>

        {/* Terminal Flavor Text (Now Professional Messages) */}
        <div className="relative z-10 mt-6 min-h-[20px] font-mono text-[10px] text-[#2B2315]/60 flex items-center justify-center gap-1.5 opacity-80 uppercase tracking-widest">
           <span className="text-[#9B51E0] font-bold">&gt;_</span>
           <span className="w-[200px] text-center truncate">{flavorText}</span>
           <span className="w-1.5 h-3 bg-[#2B2315]/40 animate-pulse"></span>
        </div>
      </div>
      
      {/* Footer Branding and Privacy Note */}
      <div className="absolute bottom-8 flex flex-col items-center px-6 text-center">
        <span className="text-[11px] text-[#2B2315]/50 tracking-widest font-medium uppercase mb-0.5">from</span>
        <span className="text-lg font-bold tracking-widest text-[#2B2315] opacity-80 mb-3" style={{ letterSpacing: "0.2em" }}>
          Microbyte
        </span>
        <p className="text-[10px] leading-relaxed text-[#2B2315]/60 max-w-xs uppercase tracking-wider font-semibold">
          Your data is 100% secure & encrypted. We never track or share your private information.
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;
