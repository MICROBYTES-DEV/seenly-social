import React from 'react';
import { RotateCw } from 'lucide-react';

export default function RetryLoader({ onRetry, message = "Tap to retry" }) {
  return (
    <div 
      onClick={onRetry}
      className="flex flex-col items-center justify-center w-full min-h-[150px] cursor-pointer group active:opacity-70 transition-opacity"
    >
      <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-zinc-800 flex items-center justify-center mb-2 shadow-sm border border-gray-200 dark:border-zinc-700">
        <RotateCw className="text-gray-500 dark:text-gray-400 group-hover:rotate-180 transition-transform duration-500 ease-out" size={18} />
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
        {message}
      </p>
    </div>
  );
}
