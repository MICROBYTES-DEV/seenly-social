/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React from 'react';

const SplashScreen = ({ progress = 0, status = "Loading...", isFadingOut = false }) => {
  const visualProgress = Math.max(8, Math.min(100, Math.round(progress)));

  return (
    <div 
      className={`fixed inset-0 z-[99999] flex flex-col items-center justify-between bg-[#FAF7EE] p-8 select-none touch-none transition-all duration-500 ease-out ${
        isFadingOut ? 'opacity-0 scale-[1.01] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Top Spacer for perfect vertical alignment */}
      <div className="w-full h-8" />

      {/* Center Brand Identity & Clean Minimal Progress */}
      <div className="relative flex flex-col items-center justify-center text-center max-w-xs w-full">
        
        {/* Soft Ambient Glow Behind Logo */}
        <div 
          className="absolute w-44 h-44 rounded-full pointer-events-none blur-3xl opacity-40 animate-pulse"
          style={{
            background: 'radial-gradient(circle, rgba(155,81,224,0.3) 0%, rgba(212,175,55,0.25) 50%, transparent 80%)',
            animationDuration: '3s'
          }}
        />

        {/* Main Logo Text */}
        <h1 
          className="relative z-10 font-serif font-black italic text-5xl md:text-6xl tracking-wider text-[#2B2315]"
          style={{ 
            textShadow: '0 4px 24px rgba(43, 35, 21, 0.12)'
          }}
        >
          Seen.Ly
        </h1>
        
        {/* Subtitle / Universal Relatable Tagline */}
        <p className="relative z-10 mt-2 font-sans font-bold text-xs tracking-[0.22em] text-[#2B2315]/55 uppercase">
          From Every Street, To Every Beat
        </p>

        {/* Minimal Clean Loading Bar */}
        <div className="relative z-10 mt-8 w-52 h-1.5 bg-[#2B2315]/10 rounded-full overflow-hidden shadow-inner">
          <div 
            className="h-full rounded-full transition-all duration-300 ease-out"
            style={{ 
              width: `${visualProgress}%`,
              background: 'linear-gradient(90deg, #3A125E 0%, #9B51E0 50%, #D4AF37 100%)',
              boxShadow: '0 0 10px rgba(155, 81, 224, 0.4)'
            }}
          />
        </div>
        
        {/* Clean Status Text */}
        <p className="relative z-10 mt-3.5 font-sans font-semibold text-xs text-[#2B2315]/75 transition-all duration-200">
          {status === "Initializing..." ? "Connecting to Seenly..." : status}
        </p>
      </div>
      
      {/* Clean, Elegant Footer with team Microbyte */}
      <div className="relative z-10 flex flex-col items-center text-center pb-4">
        <span className="text-[10px] text-[#2B2315]/40 tracking-[0.25em] font-medium uppercase mb-0.5">
          team
        </span>
        <span 
          className="text-base font-extrabold tracking-[0.2em] text-[#2B2315] opacity-85 uppercase"
        >
          Microbyte
        </span>
        <p className="text-[9px] text-[#2B2315]/40 tracking-wider font-semibold uppercase mt-1">
          100% Encrypted &amp; Secure Cloud
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;
