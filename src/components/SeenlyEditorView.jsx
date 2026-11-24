import React, { useEffect, useState, useRef } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import seenlyLogoHd from '../assets/seenly-logo-hd.png';

const SeenlyEditorView = ({ onClose, onExportComplete }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(15);
  const iframeRef = useRef(null);

  useEffect(() => {
    // Smooth progress bar increment
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 92) {
          clearInterval(interval);
          return 92;
        }
        return prev + Math.floor(Math.random() * 18 + 8);
      });
    }, 220);

    // Minimum display timer for premium cinematic feel, then reveal
    const minTimer = setTimeout(() => {
      setProgress(100);
      setTimeout(() => {
        setIsLoading(false);
      }, 400);
    }, 1800);

    // Listen for messages from the iframe (the embedded OpenReel/Seenly Editor)
    const handleMessage = (event) => {
      // Security check: ensure the message comes from our own origin
      if (event.origin !== window.location.origin) return;

      const { type, payload } = event.data;
      if (type === 'SEENLY_EDITOR_EXPORT') {
        console.log('Received exported video from Seenly Editor:', payload);
        if (onExportComplete) {
          onExportComplete(payload);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      clearInterval(interval);
      clearTimeout(minTimer);
      window.removeEventListener('message', handleMessage);
    };
  }, [onExportComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-[#080210] flex flex-col w-full h-full overflow-hidden select-none">
      <style>{`
        @keyframes ambientPulse {
          0%, 100% { transform: scale(1); opacity: 0.45; filter: blur(40px); }
          50% { transform: scale(1.18); opacity: 0.75; filter: blur(55px); }
        }
        @keyframes floatLogo {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-8px) scale(1.02); }
        }
        @keyframes shimmerLine {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .animate-ambient-pulse {
          animation: ambientPulse 3.5s ease-in-out infinite;
        }
        .animate-float-logo {
          animation: floatLogo 3s ease-in-out infinite;
        }
        .shimmer-progress {
          background: linear-gradient(90deg, #06b6d4 0%, #8b5cf6 50%, #ec4899 100%);
          background-size: 200% 100%;
          animation: shimmerLine 2s linear infinite;
        }
      `}</style>

      {/* Floating Sleek Back Button & Fix Layout (Minimalist, Zero Vertical Screen Waste) */}
      <div className="absolute top-3.5 left-4 z-40 flex items-center gap-3">
        <button
          onClick={onClose}
          className="group flex items-center gap-2 bg-[#15052A]/85 hover:bg-[#15052A] backdrop-blur-xl border border-white/15 hover:border-purple-500/50 px-3.5 py-1.5 rounded-full text-white/80 hover:text-white shadow-[0_4px_20px_rgba(0,0,0,0.5)] transition-all duration-200 transform hover:scale-105"
          title="Back to Seenly Social"
        >
          <ArrowLeft size={16} className="text-purple-400 group-hover:text-cyan-300 group-hover:-translate-x-0.5 transition-all" />
          <span className="text-xs font-semibold tracking-wide text-white/90 group-hover:text-white">Back</span>
        </button>
        
        <button
          onClick={() => {
            if (iframeRef.current) {
              iframeRef.current.src = "/seenly-editor/index.html?mode=social&reset=true";
              setIsLoading(true);
              setProgress(15);
              setTimeout(() => { setProgress(100); setTimeout(() => setIsLoading(false), 400); }, 1800);
            }
          }}
          className="group flex items-center gap-1.5 bg-red-900/40 hover:bg-red-800/60 backdrop-blur-xl border border-red-500/30 hover:border-red-400 px-3 py-1.5 rounded-full text-red-200 hover:text-white shadow-[0_4px_20px_rgba(0,0,0,0.5)] transition-all duration-200 transform hover:scale-105"
          title="Fix Editor Layout Glitch"
        >
          <span className="text-[10px] font-bold tracking-wide uppercase">Fix Layout</span>
        </button>
      </div>

      {/* Cinematic Startup Splash Screen */}
      <div 
        className={`absolute inset-0 z-30 bg-[#080210] flex flex-col items-center justify-center transition-opacity duration-700 ease-out ${
          isLoading ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Ambient Glowing Orbs */}
        <div className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-cyan-500/25 via-purple-600/30 to-pink-500/20 animate-ambient-pulse pointer-events-none" />
        <div className="absolute w-96 h-96 rounded-full bg-purple-900/15 filter blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center px-4 max-w-sm">
          {/* Glowing 3D Logo */}
          <div className="relative mb-6">
            <div className="absolute inset-0 bg-cyan-400/20 rounded-full filter blur-xl scale-125 animate-pulse" />
            <img 
              src={seenlyLogoHd} 
              alt="Seenly Logo" 
              className="w-24 h-24 sm:w-28 sm:h-28 object-contain relative z-10 animate-float-logo drop-shadow-[0_10px_25px_rgba(6,182,212,0.35)]" 
            />
          </div>

          {/* Title & Slogan */}
          <div className="flex items-center gap-2 mb-1.5">
            <Sparkles size={16} className="text-cyan-400 animate-spin" style={{ animationDuration: '4s' }} />
            <h1 className="text-xl sm:text-2xl font-black tracking-[0.2em] uppercase text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-purple-200 to-pink-400">
              Seenly Editor
            </h1>
            <Sparkles size={16} className="text-pink-400 animate-spin" style={{ animationDuration: '4s' }} />
          </div>

          <p className="text-xs font-medium text-purple-300/70 tracking-widest uppercase mb-8">
            Next-Gen Video Studio
          </p>

          {/* Sleek Neon Loading Bar */}
          <div className="w-56 h-1.5 bg-white/10 rounded-full overflow-hidden p-0.5 border border-white/10 shadow-inner">
            <div 
              className="h-full rounded-full shimmer-progress transition-all duration-300 ease-out shadow-[0_0_12px_rgba(139,92,246,0.8)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          <span className="text-[11px] font-mono text-white/40 mt-3 tracking-wider">
            Loading studio engines...
          </span>
        </div>
      </div>

      {/* Main Video Editor iframe (Direct 100% Fullscreen Absolute Layout) */}
      <div className="absolute inset-0 w-full h-full overflow-hidden bg-[#0b0314]">
        <iframe 
          ref={iframeRef}
          src="/seenly-editor/index.html?mode=social" 
          title="Seenly Editor"
          className="w-full h-full border-0 block"
          style={{ width: '100vw', height: '100vh', position: 'absolute', top: 0, left: 0 }}
          onLoad={() => {
            try {
              if (iframeRef.current && iframeRef.current.contentWindow) {
                iframeRef.current.contentWindow.dispatchEvent(new Event('resize'));
              }
            } catch (e) {}
          }}
          allow="cross-origin-isolated; autoplay; camera; microphone; display-capture"
        />
      </div>
    </div>
  );
};

export default SeenlyEditorView;
