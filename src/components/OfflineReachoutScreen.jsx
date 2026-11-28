import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, Mail, ShieldCheck, Globe, Copy, Check, Eye } from 'lucide-react';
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
    }, 900);
  };

  const handleCopyEmail = () => {
    try {
      navigator.clipboard.writeText('vipno1official@gmail.com');
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (_) {}
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#FAF7EE] flex flex-col justify-between items-center px-5 py-4 font-sans relative overflow-x-hidden select-none">
      {/* Top Bar */}
      <header className="w-full max-w-md flex items-center justify-between pt-1 pb-2 border-b border-[#2B2315]/10">
        <img src={seenlyLogo} alt="Seenly" className="h-7 object-contain mix-blend-multiply" />
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-500/[0.08] border border-red-500/20 text-red-700 text-[11px] font-mono font-semibold uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
          <span>Offline</span>
        </div>
      </header>

      {/* Main Enterprise Card */}
      <main className="w-full max-w-md my-auto py-4 flex flex-col items-center">
        <div className="w-full bg-white rounded-2xl border border-[#2B2315]/12 shadow-[0_4px_20px_rgba(30,24,14,0.05)] p-5 sm:p-6 flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-xl bg-[#3A125E] text-white flex items-center justify-center mb-4 shadow-sm">
            <WifiOff size={22} strokeWidth={2} />
          </div>

          <h1 className="text-lg sm:text-xl font-bold text-[#1E180E] tracking-tight">
            No Internet Connection
          </h1>
          <p className="text-[13px] text-[#2B2315]/65 leading-relaxed mt-1.5 max-w-sm">
            Unable to connect to Seenly services. Check your network connection to sync live feeds, clips, and encrypted messages.
          </p>

          {/* Primary & Secondary Actions */}
          <div className="w-full flex flex-col gap-2.5 mt-5">
            <button
              type="button"
              onClick={handleCheckConnection}
              disabled={isChecking}
              className="w-full h-11 px-4 rounded-xl bg-[#3A125E] hover:bg-[#4c197b] text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw size={15} className={isChecking ? 'animate-spin' : ''} />
              <span>{isChecking ? 'Checking Connection...' : 'Retry Connection'}</span>
            </button>

            {onBypassOffline && (
              <button
                type="button"
                onClick={onBypassOffline}
                className="w-full h-10 px-4 rounded-xl bg-[#FAF7EE] hover:bg-[#f2ede0] text-[#1E180E] text-xs font-semibold border border-[#2B2315]/15 transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Eye size={14} className="text-[#3A125E]" />
                <span>Continue in Cached Preview</span>
              </button>
            )}
          </div>
        </div>

        {/* Support & Service Details */}
        <div className="w-full mt-3.5 bg-white rounded-2xl border border-[#2B2315]/12 p-4 shadow-[0_2px_10px_rgba(30,24,14,0.03)]">
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#2B2315]/10">
            <div className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#3A125E]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E180E]">
                Service &amp; Support
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#2B2315]/50 uppercase">Seenly Social</span>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#2B2315]/55 font-medium shrink-0">Maintainer</span>
              <span className="font-semibold text-[#1E180E] truncate">Preetam Vidrohi</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[#2B2315]/55 font-medium shrink-0">Support Email</span>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="font-semibold text-[#3A125E] hover:underline flex items-center gap-1.5 cursor-pointer truncate"
                title="Copy support email"
              >
                <Mail size={12} className="shrink-0" />
                <span className="truncate">{isCopied ? 'Copied to clipboard' : 'vipno1official@gmail.com'}</span>
                {isCopied ? <Check size={12} className="text-emerald-600 shrink-0" /> : <Copy size={11} className="opacity-60 shrink-0" />}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[#2B2315]/55 font-medium shrink-0">Web Portal</span>
              <a
                href="https://www.seenly.social"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#3A125E] hover:underline flex items-center gap-1.5 shrink-0"
              >
                <Globe size={12} />
                <span>www.seenly.social</span>
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-md py-2.5 border-t border-[#2B2315]/10 flex items-center justify-between gap-2 text-[11px] text-[#2B2315]/55 font-medium">
        <span>Zero-Knowledge E2EE</span>
        <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
          Auto-reconnect active
        </span>
      </footer>
    </div>
  );
}
