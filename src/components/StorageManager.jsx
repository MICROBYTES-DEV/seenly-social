/**
 * @project Seenly Social - Enterprise Feature Storage & Activity Management Dashboard
 * @license GPL-3.0
 * Connects Supabase Database + Cloudflare R2 Storage with full Admin modification tools and activity audit logs.
 */

import React, { useState, useEffect } from 'react';
import { Database, HardDrive, ShieldCheck, Activity, RefreshCw, Save, CheckCircle, Server, Music, Video, Archive, Users, Key } from 'lucide-react';
import { featureStorageService } from '../services/featureStorageService';

export default function StorageManager({ open, onClose, adminToken }) {
  if (!open) return null;

  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'modify', 'activity'
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [config, setConfig] = useState({
    active_storage_provider: 'cloudflare_r2',
    r2_bucket: 'videostories',
    r2_public_url: 'https://pub-08619822795846bca32d9bb9bf054717.r2.dev',
    max_clip_size_mb: 50,
    max_music_size_mb: 15,
    max_image_size_mb: 10,
    storage_quotas: {
      reels_allocated_gb: 100,
      music_allocated_gb: 50,
      posts_allocated_gb: 50
    }
  });
  const [activityLogs, setActivityLogs] = useState([]);
  const [filterFeature, setFilterFeature] = useState('all');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    loadAllData();
  }, [open]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [statsData, configData, logsData] = await Promise.all([
        featureStorageService.getFeatureStorageStats(),
        featureStorageService.getStorageManagementConfig(),
        featureStorageService.getAllFeatureActivityLogs(80)
      ]);
      if (statsData) setStats(statsData);
      if (configData) setConfig(configData);
      if (logsData) setActivityLogs(logsData);
    } catch (e) {
      console.warn('Failed to load storage admin data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    setLoading(true);
    try {
      const ok = await featureStorageService.updateStorageManagementConfig(config);
      if (ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
        await featureStorageService.logFeatureActivity({
          userId: 'admin_master',
          username: 'admin',
          featureName: 'storage',
          action: 'modify_storage_config',
          details: { provider: config.active_storage_provider, bucket: config.r2_bucket }
        });
        loadAllData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = activityLogs.filter(log => {
    if (filterFeature === 'all') return true;
    return log.feature_name === filterFeature;
  });

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[9999] flex items-center justify-center p-3 animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-[#0f0e17] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-white">
        
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-[#151424]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#9333ea] to-[#d97706] flex items-center justify-center shadow-lg">
              <Database size={18} className="text-white" />
            </div>
            <div>
              <h3 className="font-bold text-[16px] text-white flex items-center gap-2">
                Cloud Storage & Feature Database Engine
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono border border-emerald-500/30">
                  Supabase + R2 Live
                </span>
              </h3>
              <p className="text-[11px] text-white/50">Manage feature storage allocations, modify targets & audit user identity records</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-white/10 bg-[#12111f] px-4 gap-2 pt-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'overview' ? 'border-[#9333ea] text-white' : 'border-transparent text-white/50 hover:text-white/80'
            }`}
          >
            <HardDrive size={14} />
            Feature Storage
          </button>
          <button
            onClick={() => setActiveTab('modify')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'modify' ? 'border-[#9333ea] text-white' : 'border-transparent text-white/50 hover:text-white/80'
            }`}
          >
            <Server size={14} />
            Modify Storage & CDN
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'activity' ? 'border-[#9333ea] text-white' : 'border-transparent text-white/50 hover:text-white/80'
            }`}
          >
            <Activity size={14} />
            User Identity & Activity Records
            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-purple-500/30 text-purple-200 ml-1">
              {activityLogs.length}
            </span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-4 text-sm">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-4">
              {/* Storage Provider Status Card */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-purple-900/30 via-indigo-900/20 to-amber-900/20 border border-white/10 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-white/60 uppercase font-mono tracking-wider">Active Storage Target</div>
                  <div className="text-[17px] font-black text-amber-300 flex items-center gap-2 mt-0.5">
                    Cloudflare R2 Bucket ({config.r2_bucket})
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  </div>
                  <div className="text-[11px] text-white/50 font-mono mt-1 truncate max-w-[420px]">
                    CDN: {config.r2_public_url}
                  </div>
                </div>
                <button 
                  onClick={loadAllData} 
                  disabled={loading}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>

              {/* Feature Storage Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10 flex flex-col">
                  <div className="flex items-center justify-between text-purple-400 mb-1.5">
                    <Video size={16} />
                    <span className="text-[10px] font-mono uppercase bg-purple-500/20 px-1.5 py-0.5 rounded">Reels / Clips</span>
                  </div>
                  <div className="text-xl font-black text-white">{stats?.saved_reels_count ?? '0'}</div>
                  <div className="text-[10px] text-white/50 mt-1">Saved User Reels in DB</div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10 flex flex-col">
                  <div className="flex items-center justify-between text-pink-400 mb-1.5">
                    <Music size={16} />
                    <span className="text-[10px] font-mono uppercase bg-pink-500/20 px-1.5 py-0.5 rounded">Music Audio</span>
                  </div>
                  <div className="text-xl font-black text-white">{stats?.saved_music_count ?? '0'}</div>
                  <div className="text-[10px] text-white/50 mt-1">Saved Audio Tracks</div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10 flex flex-col">
                  <div className="flex items-center justify-between text-amber-400 mb-1.5">
                    <Archive size={16} />
                    <span className="text-[10px] font-mono uppercase bg-amber-500/20 px-1.5 py-0.5 rounded">Archived</span>
                  </div>
                  <div className="text-xl font-black text-white">{stats?.archived_posts_count ?? '0'}</div>
                  <div className="text-[10px] text-white/50 mt-1">Safely Archived Posts</div>
                </div>

                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10 flex flex-col">
                  <div className="flex items-center justify-between text-emerald-400 mb-1.5">
                    <Users size={16} />
                    <span className="text-[10px] font-mono uppercase bg-emerald-500/20 px-1.5 py-0.5 rounded">Logins</span>
                  </div>
                  <div className="text-xl font-black text-white">{stats?.login_sessions_recorded ?? '0'}</div>
                  <div className="text-[10px] text-white/50 mt-1">Verified User Sessions</div>
                </div>
              </div>

              {/* Feature Storage Integrity Info */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-2">
                <h4 className="font-bold text-xs text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-400" />
                  Anti-Corruption & Identity Integrity
                </h4>
                <p className="text-xs text-white/70 leading-relaxed">
                  Every user feature (Saved Reels, Liked Media, Saved Audio, Post Archives, Feature Settings) is linked immutably to the verified user ID. Database transactions use unique compound indexes (`user_id + feature_id`) preventing data corruption, cross-user bleed, or duplicate entries.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: MODIFY STORAGE */}
          {activeTab === 'modify' && (
            <div className="flex flex-col gap-4">
              <div className="text-xs text-white/70 bg-white/5 p-3 rounded-xl border border-white/10">
                Modify the default storage provider, Cloudflare R2 bucket connection, and upload limits for all platform media.
              </div>

              {savedSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <CheckCircle size={15} />
                  Storage configuration updated and persisted to database!
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-white/70 uppercase">Storage Provider Engine</label>
                  <select
                    value={config.active_storage_provider}
                    onChange={(e) => setConfig({ ...config, active_storage_provider: e.target.value })}
                    className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs outline-none focus:border-purple-400"
                  >
                    <option value="cloudflare_r2">Cloudflare R2 Object Storage (Recommended)</option>
                    <option value="supabase_storage">Supabase Storage Buckets</option>
                    <option value="hybrid">Hybrid (R2 for Video/Audio + Supabase for Avatars)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-white/70 uppercase">Cloudflare R2 Bucket Name</label>
                  <input
                    type="text"
                    value={config.r2_bucket}
                    onChange={(e) => setConfig({ ...config, r2_bucket: e.target.value })}
                    className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs font-mono outline-none focus:border-purple-400"
                    placeholder="videostories"
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-[11px] font-bold text-white/70 uppercase">Public CDN Delivery URL</label>
                  <input
                    type="text"
                    value={config.r2_public_url}
                    onChange={(e) => setConfig({ ...config, r2_public_url: e.target.value })}
                    className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs font-mono outline-none focus:border-purple-400"
                    placeholder="https://pub-....r2.dev"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-white/70 uppercase">Max Clip/Reel Size (MB)</label>
                  <input
                    type="number"
                    value={config.max_clip_size_mb}
                    onChange={(e) => setConfig({ ...config, max_clip_size_mb: Number(e.target.value) })}
                    className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs font-mono outline-none focus:border-purple-400"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-white/70 uppercase">Max Music Audio Size (MB)</label>
                  <input
                    type="number"
                    value={config.max_music_size_mb}
                    onChange={(e) => setConfig({ ...config, max_music_size_mb: Number(e.target.value) })}
                    className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs font-mono outline-none focus:border-purple-400"
                  />
                </div>
              </div>

              <div className="flex justify-end mt-2">
                <button
                  onClick={handleSaveConfig}
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-amber-600 hover:from-purple-500 hover:to-amber-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer active:scale-95 transition-transform"
                >
                  <Save size={14} />
                  Save & Apply Storage Settings
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: USER ACTIVITY & IDENTITY RECORDS */}
          {activeTab === 'activity' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs text-white/70">
                  Live record of user logins and feature interactions (Anti-Corruption Audit):
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-white/50 uppercase font-mono">Filter:</span>
                  <select
                    value={filterFeature}
                    onChange={(e) => setFilterFeature(e.target.value)}
                    className="p-1.5 rounded-lg bg-black/50 border border-white/20 text-white text-[11px]"
                  >
                    <option value="all">All Features</option>
                    <option value="auth_security">Logins & Auth</option>
                    <option value="reels">Reels / Clips</option>
                    <option value="music">Music Activity</option>
                    <option value="posts">Posts & Archive</option>
                    <option value="account_settings">Settings</option>
                  </select>
                </div>
              </div>

              {filteredLogs.length > 0 ? (
                <div className="border border-white/10 rounded-xl overflow-hidden divide-y divide-white/5 bg-black/20">
                  {filteredLogs.map((log) => (
                    <div key={log.id} className="p-2.5 flex items-start justify-between gap-3 hover:bg-white/5 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0 text-xs font-bold uppercase">
                          {log.feature_name?.[0] || 'A'}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white truncate">@{log.username}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-white/70 font-mono">
                              {log.action}
                            </span>
                          </div>
                          <div className="text-[10px] text-white/50 truncate font-mono">
                            ID: {log.user_id} • Device: {log.device || 'Web'}
                          </div>
                        </div>
                      </div>
                      <div className="text-[10px] text-white/40 font-mono shrink-0 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-white/40 text-xs font-mono">
                  No activity logs found for this filter.
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
