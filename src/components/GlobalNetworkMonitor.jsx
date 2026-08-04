import React, { useState, useEffect } from 'react';
import { RotateCw, WifiOff } from 'lucide-react';

export default function GlobalNetworkMonitor() {
  const [hasError, setHasError] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      setHasError(false); // reset on reconnect
      window.location.reload(); // optionally reload to fetch fresh data
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    // Intercept fetch globally to catch ANY failed load on the site
    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
      try {
        const response = await originalFetch.apply(this, args);
        if (!response.ok && response.status >= 500) {
          // Server error
          setHasError(true);
        }
        return response;
      } catch (error) {
        // Network error
        setHasError(true);
        throw error;
      }
    };

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.fetch = originalFetch; // restore
    };
  }, []);

  if (!hasError && !isOffline) return null;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[9999] bg-zinc-900 dark:bg-zinc-800 text-white rounded-full px-4 py-2 flex items-center gap-3 shadow-xl border border-zinc-700/50 animate-in fade-in slide-in-from-bottom-4">
      <div className="w-6 h-6 rounded-full bg-zinc-800 dark:bg-zinc-700 flex items-center justify-center">
        {isOffline ? (
          <WifiOff size={12} className="text-red-400" />
        ) : (
          <RotateCw size={12} className="text-gray-300" />
        )}
      </div>
      <div className="flex flex-col">
        <span className="text-[11px] font-semibold tracking-wide">
          {isOffline ? "NO INTERNET CONNECTION" : "DATA LOAD FAILED"}
        </span>
        <span className="text-[10px] text-gray-400 cursor-pointer hover:text-white" onClick={() => window.location.reload()}>
          Tap to retry
        </span>
      </div>
    </div>
  );
}
