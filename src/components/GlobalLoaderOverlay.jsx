import React from 'react';
import { Loader2 } from 'lucide-react';

export default function GlobalLoaderOverlay({ isVisible, message = "Connecting to Secure Server..." }) {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="flex flex-col items-center gap-4 p-8 rounded-[32px] bg-white/5 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
        <Loader2 size={40} className="text-white animate-spin drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]" />
        <span className="text-white/90 text-[11px] font-black tracking-[0.2em] uppercase">
          {message}
        </span>
      </div>
    </div>
  );
}
