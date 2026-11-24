/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';
import { useAlgorithmMemory } from '../hooks/useAlgorithmMemory';
import { Activity, Trash2, RefreshCw, Eye, ThumbsUp, MessageCircle } from 'lucide-react';

export default function AlgorithmTracker({ adminId }) {
  const { getMemory, clearMemory } = useAlgorithmMemory();
  const [memory, setMemory] = useState({ seenPosts: [], affinities: {} });
  const [lastUpdated, setLastUpdated] = useState(Date.now());

  const refreshData = () => {
    if (adminId) {
      setMemory(getMemory(adminId));
      setLastUpdated(Date.now());
    }
  };

  useEffect(() => {
    refreshData();
    
    // Listen for cross-component memory updates
    const handleUpdate = (e) => {
      if (e.detail && e.detail.userId === adminId) {
        setMemory(e.detail.data || { seenPosts: [], affinities: {} });
        setLastUpdated(Date.now());
      }
    };
    
    window.addEventListener('algorithmMemoryUpdated', handleUpdate);
    return () => window.removeEventListener('algorithmMemoryUpdated', handleUpdate);
  }, [adminId]);

  const handleClear = () => {
    if (window.confirm("Clear algorithm memory for this user?")) {
      clearMemory(adminId);
      refreshData();
    }
  };

  return (
    <div className="bg-gray-900 rounded-xl p-5 border border-purple-500/30 shadow-lg text-white my-4">
      <div className="flex items-center justify-between mb-4 border-b border-gray-700 pb-3">
        <h3 className="text-lg font-bold flex items-center gap-2 text-purple-400">
          <Activity size={20} />
          Algorithm Memory Tracker
        </h3>
        <div className="flex gap-2">
          <button 
            onClick={refreshData}
            className="p-1.5 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 transition-colors"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
          <button 
            onClick={handleClear}
            className="p-1.5 bg-red-900/50 hover:bg-red-800 rounded-lg text-red-300 transition-colors"
            title="Wipe Memory"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
          <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Seen Posts (Filtered)</div>
          <div className="text-2xl font-black text-white">{memory.seenPosts?.length || 0}</div>
        </div>
        <div className="bg-gray-800 p-3 rounded-lg border border-gray-700">
          <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Author Affinities</div>
          <div className="text-2xl font-black text-white">{Object.keys(memory.affinities || {}).length}</div>
        </div>
      </div>

      <div className="bg-gray-950 p-3 rounded-lg border border-gray-800 max-h-[500px] overflow-y-auto">
        <h4 className="text-xs text-gray-400 uppercase tracking-wider mb-2 sticky top-0 bg-gray-950">Affinity Scores (Boosts)</h4>
        {Object.keys(memory.affinities || {}).length === 0 ? (
          <div className="text-sm text-gray-600 italic">No affinities recorded yet. Like or view posts to build algorithm memory.</div>
        ) : (
          <ul className="space-y-1">
            {Object.entries(memory.affinities || {})
              .sort((a, b) => b[1] - a[1])
              .map(([author, score]) => (
                <li key={author} className="flex justify-between items-center text-sm p-1 hover:bg-gray-800 rounded">
                  <span className="text-gray-300 truncate w-32" title={author}>{author}</span>
                  <span className="font-mono text-green-400 bg-green-900/30 px-2 py-0.5 rounded text-xs">+{score} pts</span>
                </li>
            ))}
          </ul>
        )}
      </div>
      
      <div className="mt-3 text-[10px] text-gray-500 flex justify-between">
        <span>Updates in real-time</span>
        <span>Last synced: {new Date(lastUpdated).toLocaleTimeString()}</span>
      </div>
    </div>
  );
}
