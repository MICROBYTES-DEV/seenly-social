/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';
import { Shield, Hash, Users, AlertTriangle, CheckCircle, Search, X } from 'lucide-react';
import CentralManager from '../utils/CentralManager';
import { databases, appwriteConfig } from '../utils/appwriteClient';
import { Query } from 'appwrite';

export default function CentralManagerDashboard({ adminData, onClose }) {
  const [activeTab, setActiveTab] = useState('hashtags');
  const [hashtags, setHashtags] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'hashtags') {
        // Fetch all hashtags, not just trending
        const response = await databases.listDocuments(
          appwriteConfig.databaseId,
          'hashtags',
          [Query.orderDesc('count'), Query.limit(50)]
        );
        setHashtags(response.documents);
      } else {
        // Fetch recent users
        const response = await databases.listDocuments(
          appwriteConfig.databaseId,
          appwriteConfig.usersCollectionId,
          [Query.orderDesc('$createdAt'), Query.limit(50)]
        );
        setUsers(response.documents);
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleHashtagBan = async (id, currentStatus) => {
    try {
      await databases.updateDocument(
        appwriteConfig.databaseId,
        'hashtags',
        id,
        { is_banned: !currentStatus }
      );
      fetchData();
    } catch (err) {
      alert("Failed to update hashtag: " + err.message);
    }
  };

  const handleBanUser = async (id) => {
    if(!window.confirm("Are you sure you want to ban this user?")) return;
    try {
      await databases.updateDocument(
        appwriteConfig.databaseId,
        appwriteConfig.usersCollectionId,
        id,
        { status: 'banned' }
      );
      fetchData();
    } catch (err) {
      alert("Failed to ban user: " + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-[999] flex flex-col animate-in fade-in zoom-in duration-300">
      {/* Header */}
      <div className="w-full bg-[#111] border-b border-white/10 p-4 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <Shield className="text-purple-500" size={24} />
          <div>
            <h1 className="text-white font-bold text-lg leading-tight">Central Control Center</h1>
            <p className="text-gray-400 text-[10px] uppercase tracking-wider">Hashtags & Usernames Engine</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors">
          <X className="text-white" size={20} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex w-full bg-[#0a0a0a] border-b border-white/5 shrink-0">
        <button 
          onClick={() => setActiveTab('hashtags')}
          className={`flex-1 py-4 flex justify-center items-center gap-2 font-bold text-[11px] uppercase tracking-wider transition-colors ${activeTab === 'hashtags' ? 'text-purple-400 border-b-2 border-purple-500 bg-purple-500/5' : 'text-gray-500'}`}
        >
          <Hash size={16} /> Global Hashtags
        </button>
        <button 
          onClick={() => setActiveTab('users')}
          className={`flex-1 py-4 flex justify-center items-center gap-2 font-bold text-[11px] uppercase tracking-wider transition-colors ${activeTab === 'users' ? 'text-blue-400 border-b-2 border-blue-500 bg-blue-500/5' : 'text-gray-500'}`}
        >
          <Users size={16} /> Username Matrix
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          
          {/* Search Bar */}
          <div className="relative mb-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder={`Search ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin w-8 h-8 border-t-2 border-purple-500 rounded-full"></div>
            </div>
          ) : (
            <div className="bg-[#111] border border-white/10 rounded-2xl overflow-hidden">
              {activeTab === 'hashtags' && (
                <table className="w-full text-left text-sm text-gray-300">
                  <thead className="bg-[#1a1a1a] text-gray-500 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Hashtag</th>
                      <th className="px-6 py-4">Total Usage</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {hashtags.filter(h => h.name?.toLowerCase().includes(searchQuery.toLowerCase())).map(tag => (
                      <tr key={tag.$id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-4 font-bold text-white flex items-center gap-2">
                          <span className="text-purple-500">#</span>{tag.name}
                        </td>
                        <td className="px-6 py-4 font-mono text-gray-400">{tag.count} posts</td>
                        <td className="px-6 py-4">
                          {tag.is_banned ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 text-red-400 text-[10px] font-bold uppercase">
                              <AlertTriangle size={12} /> Banned
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase">
                              <CheckCircle size={12} /> Active
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => toggleHashtagBan(tag.$id, tag.is_banned)}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${tag.is_banned ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-red-500/20 hover:bg-red-500/30 text-red-400'}`}
                          >
                            {tag.is_banned ? 'Restore' : 'Ban Tag'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {hashtags.length === 0 && (
                      <tr><td colSpan="4" className="text-center py-8 text-gray-500">No hashtags found in database.</td></tr>
                    )}
                  </tbody>
                </table>
              )}

              {activeTab === 'users' && (
                <table className="w-full text-left text-sm text-gray-300">
                  <thead className="bg-[#1a1a1a] text-gray-500 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Username</th>
                      <th className="px-6 py-4">Name</th>
                      <th className="px-6 py-4">Role / Status</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {users.filter(u => u.username?.toLowerCase().includes(searchQuery.toLowerCase()) || u.name?.toLowerCase().includes(searchQuery.toLowerCase())).map(user => (
                      <tr key={user.$id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-4 font-bold text-blue-400">@{user.username || user.email?.split('@')[0]}</td>
                        <td className="px-6 py-4 text-white">{user.name}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2 py-1 rounded-md text-[10px] font-bold uppercase ${user.role === 'admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-800 text-gray-400'}`}>
                            {user.role || 'User'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => handleBanUser(user.$id)}
                            disabled={user.role === 'admin'}
                            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-xs font-bold transition-all disabled:opacity-30"
                          >
                            Ban Handle
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
