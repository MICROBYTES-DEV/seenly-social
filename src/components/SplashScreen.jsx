/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';

const terminalMessages = [
  "Reticulating splines...",
  "Warming up the servers...",
  "Tuning the algorithms...",
  "Fetching some cool reels...",
  "Pixel-perfecting the UI...",
  "Bribing the database...",
  "Bypassing the mainframe...",
  "Synthesizing your perfect feed...",
  "Deploying microbytes...",
  "Aligning div tags centrally...",
  "Polishing the verified badges...",
  "Checking the vibe check protocols...",
  "Routing through proxy servers..."
];

const SplashScreen = ({ progress = 0, status = "Loading...", isFadingOut = false }) => {
  const [flavorText, setFlavorText] = useState(terminalMessages[0]);

  useEffect(() => {
    const interval = setInterval(() => {
      setFlavorText(terminalMessages[Math.floor(Math.random() * terminalMessages.length)]);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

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
              width: `${progress}%`,
              background: 'linear-gradient(to right, #9B51E0, #D4AF37, #00FFFF)',
              boxShadow: '0 0 12px rgba(155, 81, 224, 0.4), 0 0 12px rgba(0, 255, 255, 0.4)'
            }}
          ></div>
        </div>
        
        {/* Dynamic Status Text */}
        <p className="relative z-10 mt-4 font-sans font-bold text-xs tracking-wide text-[#2B2315]/90 transition-all duration-300">
          {status}
        </p>

        {/* Terminal Flavor Text */}
        <div className="relative z-10 mt-6 min-h-[20px] font-mono text-[10px] text-[#2B2315]/60 flex items-center justify-center gap-1.5 opacity-80 uppercase tracking-widest">
           <span className="text-[#9B51E0] font-bold">&gt;_</span>
           <span className="w-[200px] text-center truncate">{flavorText}</span>
           <span className="w-1.5 h-3 bg-[#2B2315]/40 animate-pulse"></span>
        </div>
      </div>
      
      {/* Footer Branding like Meta */}
      <div className="absolute bottom-10 flex flex-col items-center">
        <span className="text-[11px] text-[#2B2315]/50 tracking-widest font-medium uppercase mb-0.5">from</span>
        <span className="text-lg font-bold tracking-widest text-[#2B2315] opacity-80" style={{ letterSpacing: "0.2em" }}>
          Microbyte
        </span>
      </div>
    </div>
  );
};

export default SplashScreen;
