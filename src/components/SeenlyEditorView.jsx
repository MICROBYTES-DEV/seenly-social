import React, { useEffect } from 'react';
import { X, Save } from 'lucide-react';

const SeenlyEditorView = ({ onClose, onExportComplete }) => {
  useEffect(() => {
    // Listen for messages from the iframe (the embedded OpenReel/Seenly Editor)
    const handleMessage = (event) => {
      // Security check: ensure the message comes from our own origin
      if (event.origin !== window.location.origin) return;

      const { type, payload } = event.data;
      if (type === 'SEENLY_EDITOR_EXPORT') {
        // payload should contain the Blob or Video URL
        console.log('Received exported video from Seenly Editor:', payload);
        if (onExportComplete) {
          onExportComplete(payload);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onExportComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-[#15052A] flex flex-col w-full h-full animate-in fade-in zoom-in-95 duration-300">
      <div className="h-14 bg-[#15052A] border-b border-white/10 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-white font-bold tracking-wide flex items-center gap-2">
            <span className="text-purple-400">●</span> Seenly Editor Studio
          </span>
        </div>
        <button 
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/70 hover:text-white"
        >
          <X size={20} />
        </button>
      </div>
      
      <div className="flex-1 w-full h-full relative">
        <iframe 
          src="/seenly-editor/index.html#editor" 
          title="Seenly Editor"
          className="w-full h-full border-0 bg-[#15052A]"
          allow="cross-origin-isolated"
          // We need cross-origin isolation for SharedArrayBuffer (FFmpeg WASM)
        />
      </div>
    </div>
  );
};

export default SeenlyEditorView;
