import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, Mail, ShieldCheck, Globe, MessageSquare, Sparkles } from 'lucide-react';
import seenlyLogo from '../assets/seenly-logo.png';

export default function OfflineReachoutScreen({ onRetry, onBypassOffline }) {
  const [isChecking, setIsChecking] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      if (onRetry) onRetry();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [onRetry]);

  const handleCheckConnection = () => {
    setIsChecking(true);
    setTimeout(() => {
      setIsChecking(false);
      if (navigator.onLine && onRetry) {
        onRetry();
      }
    }, 1000);
  };

  const handleCopyEmail = () => {
    try {
      navigator.clipboard.writeText('vipno1official@gmail.com');
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (e) {}
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#FAF7EE] flex flex-col justify-between items-center p-6 font-sans relative overflow-x-hidden select-none">
      {/* Background Ambient Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-gradient-to-b from-purple-200/40 via-amber-100/30 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[350px] h-[350px] bg-gradient-to-tl from-purple-300/20 via-pink-200/20 to-transparent blur-3xl pointer-events-none" />

      {/* Top Header */}
      <div className="w-full max-w-lg flex items-center justify-between z-10 pt-2">
        <div className="flex items-center gap-2">
          <img src={seenlyLogo} alt="Seenly" className="h-8 object-contain mix-blend-multiply" />
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-600 text-xs font-bold shadow-xs">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span>Offline</span>
        </div>
      </div>

      {/* Center Main Card */}
      <div className="w-full max-w-lg my-auto py-8 z-10 flex flex-col items-center text-center">
        {/* Animated Icon Container */}
        <div className="relative mb-6">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-[#3A125E] to-[#6B21A8] flex items-center justify-center shadow-xl shadow-purple-900/15 border-2 border-white">
            <WifiOff size={44} className="text-amber-300 animate-pulse" strokeWidth={2.2} />
          </div>
          <div className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-white shadow-md border border-gray-100 flex items-center justify-center">
            <ShieldCheck size={20} className="text-emerald-500" strokeWidth={2.5} />
          </div>
        </div>

        {/* Headings */}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F0A33] tracking-tight mb-2">
          इंटरनेट कनेक्शन उपलब्ध नहीं है
        </h1>
        <p className="text-sm sm:text-base text-gray-600 max-w-md leading-relaxed mb-6 font-medium">
          Seenly Social ke 24h Velocity clips, creator routines aur encrypted messaging ko load karne ke liye internet connection zaroori hai.
        </p>

        {/* Action Button: Check & Reconnect */}
        <div className="w-full max-w-sm flex flex-col gap-3">
          <button
            onClick={handleCheckConnection}
            disabled={isChecking}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#3A125E] to-[#5B1A96] hover:from-[#4A1778] hover:to-[#6C1EB2] text-white font-extrabold text-[15px] shadow-lg shadow-purple-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw size={18} className={isChecking ? 'animate-spin' : ''} />
            <span>{isChecking ? 'Checking Connection...' : 'पुनः प्रयास करें (Check Connection)'}</span>
          </button>

          {onBypassOffline && (
            <button
              onClick={onBypassOffline}
              className="w-full py-2.5 px-4 rounded-xl bg-white/70 hover:bg-white text-gray-700 text-xs font-bold border border-gray-200 transition-all cursor-pointer"
            >
              📱 ऑफलाइन कैश्ड डेमो प्रीव्यू देखें (Cached Preview)
            </button>
          )}
        </div>

        {/* Reach Out / Support Card */}
        <div className="w-full max-w-sm mt-8 bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-gray-200/80 shadow-xs flex flex-col gap-3 text-left">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#3A125E]" />
            <span className="text-xs font-black uppercase text-[#3A125E] tracking-wider">
              Reach Out & Support
            </span>
          </div>

          <div className="flex flex-col gap-2 pt-1 border-t border-gray-100">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500 font-medium">Creator & Founder:</span>
              <span className="font-bold text-gray-900">Preetam Vidrohi</span>
            </div>
            
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500 font-medium">Official Email:</span>
              <button 
                onClick={handleCopyEmail}
                className="font-bold text-purple-700 hover:text-purple-900 underline flex items-center gap-1 cursor-pointer"
                title="Click to copy email"
              >
                <Mail size={12} />
                <span>{isCopied ? 'Copied!' : 'vipno1official@gmail.com'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500 font-medium">Online Live Portal:</span>
              <a 
                href="https://www.seenly.social" 
                target="_blank" 
                rel="noreferrer"
                className="font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                <Globe size={12} />
                <span>seenly.social</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer Info */}
      <div className="w-full max-w-lg text-center z-10 py-3 border-t border-gray-200/60 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] text-gray-500 font-medium">
        <span>Seenly Social • Zero-Knowledge E2EE</span>
        <span className="text-emerald-700 font-semibold flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
          Auto-reconnects when online
        </span>
      </div>
    </div>
  );
}
