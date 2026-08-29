/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';
import { Shield } from 'lucide-react';
import seenlyLogoHd from '../assets/seenly-logo-hd.png';

const terminalMessages = [
  "Connecting to Seenly High-Speed CDN...",
  "Synchronizing Personalized Feed & Reels...",
  "Loading Verified Dancer Profiles...",
  "Calibrating Smooth 60FPS Video Engine...",
  "Preparing Studio & Audio Hub...",
  "Everything is Ready..."
];

const SplashScreen = ({ progress = 0, status = "Connecting to Seenly Network...", isFadingOut = false }) => {
  const [flavorIndex, setFlavorIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setFlavorIndex(prev => (prev + 1) % terminalMessages.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const visualProgress = Math.max(10, Math.min(100, Math.round(progress)));

  return (
    <div 
      className={`fixed inset-0 z-[99999] flex flex-col items-center justify-between bg-[#080210] p-6 text-white select-none touch-none transition-all duration-500 ease-out ${
        isFadingOut ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <style>{`
        @keyframes ambientGlowPulse {
          0%, 100% { transform: scale(1); opacity: 0.35; filter: blur(40px); }
          50% { transform: scale(1.15); opacity: 0.55; filter: blur(55px); }
        }
        @keyframes shimmerLaser {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        @keyframes logoFloat {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-4px) scale(1.02); }
        }
      `}</style>

      {/* Ambient Radial Background Glows */}
      <div 
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[340px] h-[340px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(155,81,224,0.35) 0%, rgba(212,175,55,0.2) 40%, rgba(6,182,212,0.15) 70%, transparent 85%)',
          animation: 'ambientGlowPulse 5s infinite ease-in-out'
        }}
      />

      {/* Top Status Badge */}
      <div className="w-full flex items-center justify-center pt-4 z-10">
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md shadow-inner">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-[10px] font-bold text-white/80 tracking-wider uppercase">
            Seenly Live Cloud
          </span>
        </div>
      </div>

      {/* Center Hero: Logo, Title & Progress */}
      <div className="relative z-10 flex flex-col items-center justify-center max-w-sm w-full -mt-4">
        
        {/* Floating HD Logo with Aura Ring */}
        <div 
          className="relative w-24 h-24 rounded-3xl p-1 bg-gradient-to-tr from-[#9B51E0] via-[#D4AF37] to-[#00FFFF] shadow-[0_0_35px_rgba(155,81,224,0.45)] flex items-center justify-center mb-5"
          style={{ animation: 'logoFloat 3s infinite ease-in-out' }}
        >
          <div className="w-full h-full rounded-[22px] bg-[#0c0418] flex items-center justify-center overflow-hidden p-3 border border-white/10">
            <img 
              src={seenlyLogoHd} 
              alt="Seen.Ly" 
              className="w-full h-full object-contain drop-shadow-[0_2px_12px_rgba(0,255,255,0.4)]"
            />
          </div>
        </div>

        {/* Brand Typography */}
        <h1 
          className="font-serif font-black italic text-4xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-white via-[#F4ECD8] to-white/90 drop-shadow-[0_4px_16px_rgba(255,255,255,0.2)]"
        >
          Seen.Ly
        </h1>
        
        <p className="mt-1.5 font-sans font-extrabold text-xs tracking-[0.25em] text-[#D4AF37] uppercase drop-shadow-sm">
          Elevate Your Rhythm
        </p>

        {/* Modern Glassmorphic Progress Container */}
        <div className="w-full mt-8 bg-white/5 border border-white/10 backdrop-blur-xl p-4 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.4)] flex flex-col gap-2.5">
          
          {/* Progress Header Row: Status text + Percentage */}
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-white/90 truncate max-w-[200px]">
              {status}
            </span>
            <span className="font-mono font-black text-[#00FFFF] tracking-wider shrink-0 ml-2">
              {visualProgress}%
            </span>
          </div>

          {/* Glowing Track Bar with Laser Shimmer */}
          <div className="relative w-full h-2.5 bg-black/50 rounded-full overflow-hidden border border-white/10 p-0.5 shadow-inner">
            <div 
              className="h-full rounded-full transition-all duration-300 ease-out relative overflow-hidden"
              style={{ 
                width: `${visualProgress}%`,
                background: 'linear-gradient(90deg, #9B51E0 0%, #D4AF37 50%, #00FFFF 100%)',
                boxShadow: '0 0 14px rgba(6,182,212,0.6)'
              }}
            >
              {/* Laser Shimmer Animation Overlay */}
              <div 
                className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent skew-x-[-20deg]"
                style={{ animation: 'shimmerLaser 1.5s infinite linear' }}
              />
            </div>
          </div>

          {/* Sub-status terminal ticker */}
          <div className="flex items-center gap-1.5 text-[10px] text-white/50 font-mono mt-0.5 truncate">
            <span className="text-cyan-400 font-bold">&gt;</span>
            <span className="truncate">{terminalMessages[flavorIndex]}</span>
          </div>
        </div>
      </div>

      {/* Clean Modern Footer with Team Microbyte */}
      <div className="relative z-10 flex flex-col items-center text-center pb-4">
        <span className="text-[10px] text-white/40 tracking-[0.25em] font-semibold uppercase mb-0.5">
          crafted by
        </span>
        <span 
          className="text-base font-black tracking-[0.18em] text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] via-white to-[#00FFFF] uppercase drop-shadow-sm"
        >
          Team Microbyte
        </span>
        <div className="flex items-center gap-1.5 mt-2 text-[10px] text-white/60 font-semibold bg-white/5 px-3 py-1 rounded-full border border-white/5">
          <Shield size={11} className="text-cyan-400" />
          <span>100% Encrypted &amp; Secure Cloud</span>
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
