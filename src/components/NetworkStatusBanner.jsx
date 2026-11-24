import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, X } from 'lucide-react';

const NetworkStatusBanner = () => {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [isRetrying, setIsRetrying] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setIsRetrying(false);
      setDismissed(false);
    };
    
    const handleOffline = () => {
      setIsOffline(true);
      setDismissed(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetry = () => {
    setIsRetrying(true);
    setTimeout(() => {
      if (navigator.onLine) {
        setIsOffline(false);
      }
      setIsRetrying(false);
    }, 1200);
  };

  if (!isOffline || dismissed) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] pointer-events-auto animate-in slide-in-from-top-4 duration-300 max-w-[92vw]">
      <div className="px-4 py-2 bg-[#1A0A2E]/95 hover:bg-[#1A0A2E] border border-amber-500/40 backdrop-blur-xl rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.6)] flex items-center gap-3 text-white text-xs font-semibold">
        <span className="flex h-2 w-2 relative shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
        </span>
        <span className="flex items-center gap-1.5 text-amber-200 shrink-0">
          <WifiOff size={14} className="text-amber-400" />
          <span>Offline Mode</span>
        </span>
        <span className="text-gray-300 text-[11px] hidden sm:inline truncate max-w-[200px] md:max-w-none">
          • Browsing cached feed & clips
        </span>
        <button
          onClick={handleRetry}
          disabled={isRetrying}
          className="ml-1 px-3 py-1 bg-white/10 hover:bg-white/20 active:scale-95 rounded-full text-[11px] font-bold text-white transition-all flex items-center gap-1 disabled:opacity-50 cursor-pointer shrink-0"
        >
          <RefreshCw size={12} className={isRetrying ? 'animate-spin' : ''} />
          <span>{isRetrying ? 'Checking...' : 'Retry'}</span>
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="text-gray-400 hover:text-white p-1 rounded-full cursor-pointer shrink-0"
          title="Dismiss banner"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
};

export default NetworkStatusBanner;
