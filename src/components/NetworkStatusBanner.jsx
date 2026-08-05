import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

const NetworkStatusBanner = () => {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setIsRetrying(false);
    };
    
    const handleOffline = () => {
      setIsOffline(true);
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
    // Simulate checking network
    setTimeout(() => {
      if (navigator.onLine) {
        setIsOffline(false);
      }
      setIsRetrying(false);
    }, 1500);
  };

  if (!isOffline) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-red-500 text-white p-3 shadow-lg flex items-center justify-between animate-in slide-in-from-top duration-300">
      <div className="flex items-center space-x-3">
        <WifiOff size={20} className="animate-pulse" />
        <div className="flex flex-col">
          <span className="font-semibold text-sm">No Internet Connection</span>
          <span className="text-xs text-white/80">Check your connection and try again</span>
        </div>
      </div>
      <button 
        onClick={handleRetry}
        disabled={isRetrying}
        className="px-4 py-1.5 bg-white/20 hover:bg-white/30 rounded-full font-medium text-sm transition-all flex items-center space-x-2 disabled:opacity-50"
      >
        <RefreshCw size={14} className={isRetrying ? 'animate-spin' : ''} />
        <span>Retry</span>
      </button>
    </div>
  );
};

export default NetworkStatusBanner;
