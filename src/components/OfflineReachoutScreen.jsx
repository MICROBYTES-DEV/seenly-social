import React, { useState, useEffect } from 'react';
import { WifiOff, Loader2 } from 'lucide-react';
import seenlyLogo from '../assets/seenly-logo.png';

/**
 * Minimal offline fallback screen with connection retry and cached preview bypass.
 */
export default function OfflineReachoutScreen({ onRetry, onBypassOffline }) {
  const [isChecking, setIsChecking] = useState(false);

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
    }, 800);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#FAF7EE] flex flex-col justify-between items-center px-6 py-8 font-sans select-none">
      {/* Brand mark */}
      <header className="w-full max-w-sm flex justify-center pt-2">
        <img src={seenlyLogo} alt="Seenly" className="h-7 object-contain mix-blend-multiply" />
      </header>

      {/* Core offline state */}
      <main className="w-full max-w-sm flex flex-col items-center text-center my-auto py-8">
        <WifiOff className="w-8 h-8 text-[#2B2315]/45 mb-5" strokeWidth={1.75} />

        <h1 className="text-[22px] font-semibold text-[#1E1910] tracking-tight mb-2">
          You're offline
        </h1>
        <p className="text-[14px] text-[#6E6659] leading-relaxed max-w-[270px] mb-7">
          Check your internet connection and try again.
        </p>

        <button
          type="button"
          onClick={handleCheckConnection}
          disabled={isChecking}
          className="w-full max-w-[240px] h-11 rounded-xl bg-[#1E1910] hover:bg-[#2F281C] active:scale-[0.99] text-white text-[14px] font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {isChecking && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{isChecking ? 'Checking...' : 'Try again'}</span>
        </button>

        {onBypassOffline && (
          <button
            type="button"
            onClick={onBypassOffline}
            className="mt-4 text-[13px] font-medium text-[#6E6659] hover:text-[#1E1910] underline underline-offset-4 transition-colors"
          >
            Continue in offline preview
          </button>
        )}
      </main>

      {/* Minimal support contact */}
      <footer className="w-full max-w-sm text-center pb-1">
        <p className="text-[12px] text-[#8E8577]">
          Need help?{' '}
          <a
            href="mailto:vipno1official@gmail.com"
            className="text-[#5C5447] hover:text-[#1E1910] underline underline-offset-2"
          >
            vipno1official@gmail.com
          </a>
        </p>
      </footer>
    </div>
  );
}
