/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';
import { Hash, AtSign, Search, ShieldBan, TrendingUp, CheckCircle, Trash2 } from 'lucide-react';

const HashtagManager = () => {
  const [activeTab, setActiveTab] = useState('hashtags'); // 'hashtags' or 'mentions'
  const [searchQuery, setSearchQuery] = useState('');
  
  // Mock data representing what the DB query would return
  const [hashtags, setHashtags] = useState([
    { id: 1, tag: 'viral', count: 12450, status: 'active', trending: true },
    { id: 2, tag: 'dance', count: 8300, status: 'active', trending: true },
    { id: 3, tag: 'comedy', count: 5120, status: 'active', trending: false },
    { id: 4, tag: 'spamlink', count: 120, status: 'banned', trending: false },
  ]);
  
  const [mentions, setMentions] = useState([
    { id: 1, username: 'preetam', mentions: 342, verified: true },
    { id: 2, username: 'seenly_official', mentions: 890, verified: true },
    { id: 3, username: 'user123', mentions: 12, verified: false },
  ]);

  const toggleHashtagStatus = (id) => {
    setHashtags(hashtags.map(h => {
      if (h.id === id) {
        return { ...h, status: h.status === 'active' ? 'banned' : 'active' };
      }
      return h;
    }));
  };

  const toggleVerification = (id) => {
    setMentions(mentions.map(m => {
      if (m.id === id) {
        return { ...m, verified: !m.verified };
      }
      return m;
    }));
  };

  const filteredHashtags = hashtags.filter(h => h.tag.includes(searchQuery.toLowerCase()));
  const filteredMentions = mentions.filter(m => m.username.includes(searchQuery.toLowerCase()));

  return (
    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden mt-6">
      {/* Header */}
      <div className="p-6 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Hash className="text-pink-500" /> Hashtag & Mention Control
          </h2>
          <p className="text-zinc-400 text-sm mt-1">Manage trending tags, ban abusive hashtags, and verify usernames globally.</p>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input 
            type="text" 
            placeholder="Search database..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full md:w-64 bg-black border border-zinc-800 rounded-full py-2 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-pink-500 transition-colors"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-800">
        <button 
          onClick={() => setActiveTab('hashtags')}
          className={`flex-1 py-4 text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${activeTab === 'hashtags' ? 'text-pink-500 border-b-2 border-pink-500' : 'text-zinc-400 hover:text-zinc-300'}`}
        >
          <Hash size={16} /> Trending Hashtags
        </button>
        <button 
          onClick={() => setActiveTab('mentions')}
          className={`flex-1 py-4 text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${activeTab === 'mentions' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-zinc-400 hover:text-zinc-300'}`}
        >
          <AtSign size={16} /> Tracked Mentions
        </button>
      </div>

      {/* Content */}
      <div className="p-0">
        {activeTab === 'hashtags' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-zinc-300">
              <thead className="bg-zinc-800/50 text-zinc-400">
                <tr>
                  <th className="px-6 py-4 font-medium">Hashtag</th>
                  <th className="px-6 py-4 font-medium">Usage Count</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filteredHashtags.map(h => (
                  <tr key={h.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 font-bold text-white flex items-center gap-2">
                      #{h.tag} 
                      {h.trending && <TrendingUp size={14} className="text-green-500" title="Trending" />}
                    </td>
                    <td className="px-6 py-4 font-mono text-zinc-400">{h.count.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      {h.status === 'active' ? (
                        <span className="px-2.5 py-1 rounded-full bg-green-500/10 text-green-500 text-xs font-semibold">Active</span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-red-500/10 text-red-500 text-xs font-semibold">Banned</span>
                      )}
                    </td>
                    <td className="px-6 py-4 flex justify-end gap-2">
                      <button 
                        onClick={() => toggleHashtagStatus(h.id)}
                        className={`p-2 rounded-lg transition-colors ${h.status === 'active' ? 'hover:bg-red-500/20 text-zinc-400 hover:text-red-500' : 'hover:bg-green-500/20 text-red-500 hover:text-green-500'}`}
                        title={h.status === 'active' ? "Ban Hashtag" : "Unban Hashtag"}
                      >
                        <ShieldBan size={18} />
                      </button>
                      <button className="p-2 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors">
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredHashtags.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-zinc-500">No hashtags found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-zinc-300">
              <thead className="bg-zinc-800/50 text-zinc-400">
                <tr>
                  <th className="px-6 py-4 font-medium">Username</th>
                  <th className="px-6 py-4 font-medium">Total Mentions</th>
                  <th className="px-6 py-4 font-medium">Verified Status</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filteredMentions.map(m => (
                  <tr key={m.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 font-bold text-white">@{m.username}</td>
                    <td className="px-6 py-4 font-mono text-zinc-400">{m.mentions.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      {m.verified ? (
                        <span className="flex items-center gap-1.5 text-blue-400 text-xs font-semibold">
                          <CheckCircle size={14} className="fill-blue-500 text-black" /> Verified
                        </span>
                      ) : (
                        <span className="text-zinc-500 text-xs font-semibold">Standard</span>
                      )}
                    </td>
                    <td className="px-6 py-4 flex justify-end gap-2">
                      <button 
                        onClick={() => toggleVerification(m.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${m.verified ? 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700' : 'bg-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-white'}`}
                      >
                        {m.verified ? 'Remove Badge' : 'Verify User'}
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredMentions.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-zinc-500">No mentions found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default HashtagManager;
