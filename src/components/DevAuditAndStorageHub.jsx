/**
 * @project Seenly Social - Enterprise Audit, Secure Connection & Separate Libraries Hub
 * @license GPL-3.0
 */

import React, { useState, useEffect } from 'react';
import {
  Database, HardDrive, ShieldCheck, Activity, RefreshCw, Save, CheckCircle,
  Music, Video, Archive, FileText, Settings, Key, Trash2, Search, Lock, Globe, MapPin
} from 'lucide-react';
import { featureStorageService } from '../services/featureStorageService';
import { ipTrackerService } from '../services/ipTrackerService';

const LIBRARIES = [
  { id: 'saved_reels', label: 'Saved Reels Library', icon: Video, color: 'text-purple-600 bg-purple-50 border-purple-200' },
  { id: 'saved_music', label: 'Saved & Applied Music', icon: Music, color: 'text-pink-600 bg-pink-50 border-pink-200' },
  { id: 'archived_posts', label: 'Archived Posts Library', icon: Archive, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { id: 'pyq_documents', label: 'DU PYQ Archive Library', icon: FileText, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { id: 'user_account_settings', label: 'Account Settings & Permissions', icon: Settings, color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { id: 'storage_management_configs', label: 'R2 Storage Configs', icon: HardDrive, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' }
];

export default function DevAuditAndStorageHub() {
  const [subTab, setSubTab] = useState('libraries'); // 'libraries' | 'connections' | 'admin_audit' | 'activity_audit'
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [selectedLib, setSelectedLib] = useState('saved_reels');
  const [libRows, setLibRows] = useState([]);
  const [loginRecords, setLoginRecords] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);
  const [featureLogs, setFeatureLogs] = useState([]);
  const [ipChain, setIpChain] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [storageConfig, setStorageConfig] = useState(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const loadHub = async () => {
    setLoading(true);
    try {
      const [st, cfg, logins, admins, feats, rows, ips] = await Promise.all([
        featureStorageService.getFeatureStorageStats(),
        featureStorageService.getStorageManagementConfig(),
        featureStorageService.getAllLoginRecords(100),
        featureStorageService.getAdminAuditLogs(100),
        featureStorageService.getAllFeatureActivityLogs(100),
        featureStorageService.getLibraryTableData(selectedLib, 60),
        ipTrackerService.getIpActivityChain(120)
      ]);
      setStats(st);
      if (cfg) setStorageConfig(cfg);
      setLoginRecords(logins);
      setAdminLogs(admins);
      setFeatureLogs(feats.filter(l => l.feature_name !== 'admin_audit'));
      setLibRows(rows);
      setIpChain(ips);
    } catch (e) {
      console.warn('Error loading Audit & Storage Hub:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
  }, [selectedLib]);

  const handleSaveQuota = async () => {
    if (!storageConfig) return;
    setLoading(true);
    const ok = await featureStorageService.updateStorageManagementConfig(storageConfig);
    if (ok) {
      await featureStorageService.logAdminAudit({
        actionType: 'modify_r2_storage_quota',
        targetType: 'storage_management_configs',
        targetId: 'main_storage_config',
        details: {
          provider: storageConfig.active_storage_provider,
          r2_bucket: storageConfig.r2_bucket,
          max_clip_size_mb: storageConfig.max_clip_size_mb
        }
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
      loadHub();
    }
    setLoading(false);
  };

  const handleDeleteRow = async (tableName, id) => {
    if (!window.confirm(`Delete record ${id} from ${tableName}?`)) return;
    const ok = await featureStorageService.deleteLibraryRecord(tableName, id);
    if (ok) loadHub();
  };

  const q = searchQuery.trim().toLowerCase();

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="bg-white rounded-2xl border-2 border-slate-300 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#3A125E] to-[#9333ea] flex items-center justify-center text-[#00FFFF] shadow-md">
            <Database size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              Separate Storage Libraries, Connection Records & Audit
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold uppercase">
                Live DB + R2
              </span>
            </h2>
            <p className="text-xs text-slate-500 font-semibold">
              Every feature library, user login connection, and immutable admin audit record in one place.
            </p>
          </div>
        </div>
        <button
          onClick={loadHub}
          disabled={loading}
          className="px-4 py-2 bg-[#3A125E] hover:bg-[#250b3d] text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Sync Live Data
        </button>
      </div>

      {/* Live Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Saved Reels', val: stats?.saved_reels_count ?? 0, color: 'text-purple-700' },
          { label: 'Saved Music', val: stats?.saved_music_count ?? 0, color: 'text-pink-700' },
          { label: 'Archived Posts', val: stats?.archived_posts_count ?? 0, color: 'text-amber-700' },
          { label: 'PYQ Docs', val: stats?.pyq_documents_count ?? 0, color: 'text-emerald-700' },
          { label: 'Login Records', val: stats?.login_sessions_recorded ?? 0, color: 'text-blue-700' },
          { label: 'Audit Events', val: stats?.total_feature_activities ?? 0, color: 'text-indigo-700' }
        ].map((item, idx) => (
          <div key={idx} className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500 uppercase">{item.label}</p>
            <p className={`text-2xl font-black mt-1 ${item.color}`}>{item.val}</p>
          </div>
        ))}
      </div>

      {/* Sub-Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'libraries', label: '📚 Separate Libraries & R2' },
            { id: 'ip_chain', label: `🌐 IP Address & Chain (${ipChain.length})` },
            { id: 'connections', label: `🔐 Secure Connections (${loginRecords.length})` },
            { id: 'admin_audit', label: `🛡️ Admin Audit Logs (${adminLogs.length})` },
            { id: 'activity_audit', label: `⚡ Saved Feature Activity (${featureLogs.length})` }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                subTab === t.id
                  ? 'bg-[#3A125E] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by user, action, ID..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-[#3A125E]"
          />
        </div>
      </div>

      {/* 1. SEPARATE LIBRARIES & R2 STORAGE */}
      {subTab === 'libraries' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Library Selector + R2 Config */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-2">Select Feature Library</h3>
              {LIBRARIES.map(lib => {
                const Icon = lib.icon;
                const active = selectedLib === lib.id;
                return (
                  <button
                    key={lib.id}
                    onClick={() => setSelectedLib(lib.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#3A125E] text-white border-[#3A125E] shadow-sm'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Icon size={16} className={active ? 'text-[#00FFFF]' : 'text-[#3A125E]'} />
                    <span className="text-xs font-bold">{lib.label}</span>
                  </button>
                );
              })}
            </div>

            {storageConfig && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-700 uppercase">Cloudflare R2 Storage</h3>
                  {savedBanner && <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1"><CheckCircle size={12} /> Saved</span>}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Bucket Name</label>
                  <input
                    type="text"
                    value={storageConfig.r2_bucket || ''}
                    onChange={e => setStorageConfig({ ...storageConfig, r2_bucket: e.target.value })}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-slate-50 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Public CDN URL</label>
                  <input
                    type="text"
                    value={storageConfig.r2_public_url || ''}
                    onChange={e => setStorageConfig({ ...storageConfig, r2_public_url: e.target.value })}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-slate-50 font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">Max Clip (MB)</label>
                    <input
                      type="number"
                      value={storageConfig.max_clip_size_mb || 50}
                      onChange={e => setStorageConfig({ ...storageConfig, max_clip_size_mb: Number(e.target.value) })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">Max Music (MB)</label>
                    <input
                      type="number"
                      value={storageConfig.max_music_size_mb || 15}
                      onChange={e => setStorageConfig({ ...storageConfig, max_music_size_mb: Number(e.target.value) })}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-slate-50"
                    />
                  </div>
                </div>
                <button
                  onClick={handleSaveQuota}
                  className="w-full py-2 bg-[#3A125E] hover:bg-[#250b3d] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} /> Update R2 Storage Config
                </button>
              </div>
            )}
          </div>

          {/* Right: Live Rows Inspector */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <h3 className="text-sm font-black text-slate-900">
                Table: <span className="font-mono text-[#3A125E]">{selectedLib}</span> ({libRows.length} rows)
              </h3>
            </div>
            <div className="space-y-2.5 overflow-y-auto max-h-[520px] pr-1">
              {libRows.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400 font-semibold">
                  No records stored in {selectedLib} yet.
                </div>
              ) : (
                libRows
                  .filter(r => !q || JSON.stringify(r).toLowerCase().includes(q))
                  .map((row, idx) => (
                    <div key={row.id || row.user_id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-slate-900">
                            {row.username || row.title || row.subject || row.user_id || row.id}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                            {row.id || row.user_id}
                          </span>
                          {(row.created_at || row.updated_at) && (
                            <span className="text-[10px] text-slate-400">
                              {new Date(row.created_at || row.updated_at).toLocaleString()}
                            </span>
                          )}
                        </div>
                        <pre className="text-[10.5px] font-mono text-slate-600 bg-white p-2 rounded-lg border border-slate-200 overflow-x-auto max-h-28">
                          {JSON.stringify(row, null, 2)}
                        </pre>
                      </div>
                      {['saved_reels', 'saved_music', 'archived_posts', 'pyq_documents'].includes(selectedLib) && row.id && (
                        <button
                          onClick={() => handleDeleteRow(selectedLib, row.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg shrink-0 cursor-pointer"
                          title="Delete Record"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2B. IP ADDRESS & ACTIVITY CHAIN */}
      {subTab === 'ip_chain' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Globe size={16} className="text-[#3A125E]" />
              Live IP Address → User ID → Full Activity Chain ({ipChain.length})
            </h3>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-[#3A125E]">
              Supabase Linked Chain
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                  <th className="py-2 px-3">IP Address</th>
                  <th className="py-2 px-3">Location / ISP</th>
                  <th className="py-2 px-3">Linked User</th>
                  <th className="py-2 px-3">User ID</th>
                  <th className="py-2 px-3">Feature / Action</th>
                  <th className="py-2 px-3">Device</th>
                  <th className="py-2 px-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ipChain
                  .filter(item => !q || JSON.stringify(item).toLowerCase().includes(q))
                  .map((item, idx) => (
                    <tr key={item.id || idx} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#3A125E]">{item.ip_address || 'masked'}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        <span className="flex items-center gap-1">
                          <MapPin size={11} className="text-slate-400 shrink-0" />
                          {[item.city, item.country].filter(Boolean).join(', ') || 'Unknown'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">@{item.username || 'guest'}</td>
                      <td className="py-2.5 px-3 font-mono text-[10.5px] text-slate-500">{item.user_id}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          String(item.action || '').includes('unauthorized')
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {item.feature}: {item.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{item.device || 'Web'}</td>
                      <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap">
                        {item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {ipChain.length === 0 && (
              <p className="text-xs text-slate-400 py-8 text-center">No IP chain activity recorded yet.</p>
            )}
          </div>
        </div>
      )}

      {/* 2. SECURE CONNECTION RECORDS */}
      {subTab === 'connections' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-2">
            <Lock size={16} className="text-blue-600" /> Live Secure User Login & Device Connection Records
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                  <th className="py-2 px-3">User</th>
                  <th className="py-2 px-3">User ID</th>
                  <th className="py-2 px-3">Device</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loginRecords
                  .filter(r => !q || `${r.username} ${r.user_id} ${r.device_info}`.toLowerCase().includes(q))
                  .map((r, i) => (
                    <tr key={r.id || i} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-900">@{r.username || 'user'}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{r.user_id}</td>
                      <td className="py-2.5 px-3 text-slate-700">{r.device_info || 'Web Client'}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          {r.login_status || 'success'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{new Date(r.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. ADMIN AUDIT LOGS */}
      {subTab === 'admin_audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-2">
            <ShieldCheck size={16} className="text-[#3A125E]" /> Immutable Admin Action & Permission Audit Logs
          </h3>
          {adminLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No admin audit logs recorded yet. Every setting, verification, and permission change is logged here.</p>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {adminLogs
                .filter(l => !q || JSON.stringify(l).toLowerCase().includes(q))
                .map((log, i) => (
                  <div key={log.id || i} className="p-3 rounded-xl bg-purple-50/50 border border-purple-200 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#3A125E] text-white text-[10px] font-bold uppercase">{log.action}</span>
                        <span className="text-xs font-bold text-slate-900">{log.username}</span>
                        <span className="text-[10px] font-mono text-slate-500">({log.user_id})</span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-600 mt-1 break-all">
                        {JSON.stringify(log.details || {})}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* 4. USER SAVED FEATURE ACTIVITY AUDIT */}
      {subTab === 'activity_audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-2">
            <Activity size={16} className="text-emerald-600" /> User Feature & Saved Activity Audit Trail
          </h3>
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {featureLogs
              .filter(l => !q || JSON.stringify(l).toLowerCase().includes(q))
              .map((log, i) => (
                <div key={log.id || i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">{log.feature_name}</span>
                      <span className="text-xs font-bold text-slate-900">{log.action}</span>
                      <span className="text-xs text-slate-600">by @{log.username}</span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 mt-1 break-all">
                      {JSON.stringify(log.details || {})}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">{new Date(log.created_at).toLocaleString()}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
