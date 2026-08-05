import React, { useState, useEffect } from 'react';
import { RotateCw, WifiOff, AlertTriangle } from 'lucide-react';

export default function GlobalNetworkMonitor() {
  const [hasError, setHasError] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    // Polling as a fallback because sometimes offline/online events are flaky in PWAs
    const interval = setInterval(() => {
      if (navigator.onLine !== !isOffline) {
        setIsOffline(!navigator.onLine);
      }
    }, 2000);

    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      setHasError(false);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
      try {
        const response = await originalFetch.apply(this, args);
        // If we get a 5xx error or a specific custom error from backend
        if (!response.ok && response.status >= 500) {
          setHasError(true);
        }
        return response;
      } catch (error) {
        // Network error - but note that Workbox PWA will catch offline requests
        // and return 200 OK from cache, so this might not always fire when offline.
        setHasError(true);
        throw error;
      }
    };

    return () => {
      clearInterval(interval);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.fetch = originalFetch;
    };
  }, [isOffline]);

  if (!hasError && !isOffline) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] bg-[#1a1a1a]/95 backdrop-blur-md text-white rounded-full px-5 py-2.5 flex items-center gap-4 shadow-2xl border border-white/10 animate-in slide-in-from-top-6 duration-300">
      <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
        {isOffline ? (
          <WifiOff size={16} className="text-red-400 animate-pulse" />
        ) : (
          <AlertTriangle size={16} className="text-orange-400" />
        )}
      </div>
      <div className="flex flex-col">
        <span className="text-[12px] font-black uppercase tracking-widest text-white/90">
          {isOffline ? "You are Offline" : "Connection Issue"}
        </span>
        <span className="text-[10px] text-gray-400 font-medium">
          {isOffline ? "Showing cached data" : "Failed to load fresh data"}
        </span>
      </div>
      <button 
        onClick={() => window.location.reload()}
        className="ml-2 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all active:scale-90"
      >
        <RotateCw size={14} className="text-white" />
      </button>
    </div>
  );
}
