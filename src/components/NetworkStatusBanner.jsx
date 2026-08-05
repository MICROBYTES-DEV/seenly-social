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
    <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-[#111111] border border-white/10 p-8 rounded-3xl max-w-sm w-full shadow-[0_10px_40px_rgba(0,0,0,0.8)] flex flex-col items-center text-center animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
          <WifiOff size={40} className="text-red-500" />
        </div>
        
        <h2 className="text-xl font-bold text-white mb-2 tracking-wide">You're Offline</h2>
        <p className="text-gray-400 text-sm mb-8 leading-relaxed">
          Please check your internet connection. We are waiting to reconnect you to the servers.
        </p>
        
        <button 
          onClick={handleRetry}
          disabled={isRetrying}
          className="w-full py-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-xl text-white font-bold tracking-wider uppercase text-sm transition-all shadow-[0_0_20px_rgba(168,85,247,0.3)] disabled:opacity-50 flex justify-center items-center gap-2"
        >
          <RefreshCw size={18} className={isRetrying ? 'animate-spin' : ''} />
          {isRetrying ? 'Connecting...' : 'Try Again'}
        </button>
      </div>
    </div>
  );
};

export default NetworkStatusBanner;
