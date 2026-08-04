import React, { useEffect } from 'react';
import { X, Download } from 'lucide-react';

export default function FullScreenAvatarModal({ avatarUrl, userName, onClose }) {
  useEffect(() => {
    // Prevent background scrolling when modal is open
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, []);

  const handleDownload = (e) => {
    e.stopPropagation();
    // Create a temporary link to trigger download
    const link = document.createElement('a');
    link.href = avatarUrl;
    link.download = `${userName || 'avatar'}_dp.jpg`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center animate-in fade-in duration-300"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)'
      }}
      onClick={onClose}
    >
      {/* Top Bar */}
      <div className="absolute top-0 left-0 w-full p-4 flex items-center justify-between z-10 bg-gradient-to-b from-black/60 to-transparent">
        <span className="text-white font-medium tracking-wide drop-shadow-md">
          {userName || 'Profile Picture'}
        </span>
        <div className="flex items-center gap-4">
          <button 
            onClick={handleDownload}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white backdrop-blur-md transition-all active:scale-95"
          >
            <Download size={20} />
          </button>
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white backdrop-blur-md transition-all active:scale-95"
          >
            <X size={24} />
          </button>
        </div>
      </div>

      {/* Image Container with Scale In Animation */}
      <div className="relative w-full max-w-sm aspect-square px-4 sm:px-0 animate-in zoom-in-75 duration-300 ease-out">
        <div className="w-full h-full rounded-full overflow-hidden shadow-2xl ring-4 ring-white/10 relative group">
          <img 
            src={avatarUrl} 
            alt="Full Avatar"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on the image itself
          />
          {/* Subtle inner glow */}
          <div className="absolute inset-0 rounded-full shadow-[inset_0_0_40px_rgba(255,255,255,0.1)] pointer-events-none" />
        </div>
      </div>
    </div>
  );
}
