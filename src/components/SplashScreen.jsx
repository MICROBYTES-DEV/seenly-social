import React from 'react';

const SplashScreen = ({ progress = 0, status = "Loading...", isFadingOut = false }) => {
  return (
    <div 
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#FAF7EE] transition-opacity duration-700 ease-in-out ${isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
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
        <div className="relative z-10 mt-8 w-64 h-1.5 bg-[#2B2315]/10 rounded-full overflow-hidden shadow-inner">
          <div 
            className="h-full bg-gradient-to-r from-[#9B51E0] via-[#D4AF37] to-[#00FFFF] rounded-full transition-all duration-300 ease-out shadow-[0_0_10px_rgba(212,175,55,0.6)]"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        
        {/* Dynamic Status Text */}
        <p className="relative z-10 mt-4 font-sans font-semibold text-xs tracking-wide text-[#2B2315]/80 transition-all duration-300">
          {status}
        </p>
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
