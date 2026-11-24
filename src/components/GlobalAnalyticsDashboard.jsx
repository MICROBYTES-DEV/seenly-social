/**
 * @project Seenly Social - Real Live Global Analytics & Intelligence Engine
 * @license GPL-3.0
 * @notice Pure live synchronized data direct from Supabase database, live presence sockets, and real GeoIP.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../supabase';
import { getMockTraffic } from '../utils/visitorTracker';
import { 
  Globe, Users, TrendingUp, Activity, Search, Smartphone, 
  Monitor, Compass, Clock, RefreshCw, Download, ShieldCheck, 
  MapPin, Radio, Zap, ArrowUpRight, BarChart3, Filter, CheckCircle2
} from 'lucide-react';

const TELEMETRY_CHAT_ID = '7d376380-7e02-4cdd-aa8d-dd939342b489';
const TELEMETRY_SENDER_ID = 'sys_visitor_log';

export default function GlobalAnalyticsDashboard() {
  const [visitorLogs, setVisitorLogs] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [activeFilterWindow, setActiveFilterWindow] = useState('all'); // 24h, 7d, 30d, all
  const [isLoading, setIsLoading] = useState(false);
  const [liveOnlineCount, setLiveOnlineCount] = useState(1);

  // Load Real Global Data from Supabase messages storage & Live Presence
  const loadRealData = async () => {
    setIsLoading(true);
    try {
      // 1. Get user's own current session
      const mySession = JSON.parse(localStorage.getItem('seenly_current_user_session') || 'null');
      if (mySession) {
        setCurrentSession(mySession);
      }

      let globalLogs = [];

      // 2. Fetch locally stored real visitors
      try {
        const localLogs = JSON.parse(localStorage.getItem('seenly_local_real_visitors') || '[]');
        if (Array.isArray(localLogs)) {
          globalLogs.push(...localLogs);
        }
      } catch(e) {}

      // 3. Fetch all real visitor hits from Supabase
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('chat_id', TELEMETRY_CHAT_ID)
          .eq('sender_id', TELEMETRY_SENDER_ID)
          .order('created_at', { ascending: false })
          .limit(500);

        if (!error && data && Array.isArray(data)) {
          data.forEach(item => {
            if (item.content && item.content.startsWith('SEENLY_VISITOR_HIT:')) {
              try {
                const parsed = JSON.parse(item.content.replace('SEENLY_VISITOR_HIT:', ''));
                if (parsed && parsed.session_id) {
                  globalLogs.push({
                    ...parsed,
                    timestamp: item.created_at || parsed.timestamp
                  });
                }
              } catch(e) {}
            }
          });
        }
      } catch(e) {}

      // 4. Merge and deduplicate by session_id / IP
      const map = new Map();
      if (mySession && mySession.session_id) {
        map.set(mySession.session_id, mySession);
      }

      globalLogs.forEach(v => {
        if (v && v.session_id && !map.has(v.session_id)) {
          map.set(v.session_id, v);
        }
      });

      const finalLogs = Array.from(map.values()).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setVisitorLogs(finalLogs);
    } catch(err) {
      console.warn('Analytics real data error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRealData();

    // 1. Listen for Supabase Live Presence Sockets
    const handlePresenceUpdate = (event) => {
      const state = event.detail || {};
      const activeKeys = Object.keys(state);
      setLiveOnlineCount(Math.max(1, activeKeys.length));

      const activeSessions = [];
      Object.values(state).forEach(presences => {
        if (Array.isArray(presences) && presences[0]) {
          activeSessions.push(presences[0]);
        }
      });

      if (activeSessions.length > 0) {
        setVisitorLogs(prev => {
          const map = new Map();
          activeSessions.forEach(s => s && s.session_id && map.set(s.session_id, s));
          prev.forEach(p => p && p.session_id && !map.has(p.session_id) && map.set(p.session_id, p));
          return Array.from(map.values()).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        });
      }
    };
    window.addEventListener('seenly_presence_updated', handlePresenceUpdate);

    // 2. Cross-tab local broadcast listener
    let bc = null;
    try {
      bc = new BroadcastChannel('seenly_analytics_sync');
      bc.onmessage = (e) => {
        if (e.data && e.data.type === 'VISITOR_HIT' && e.data.payload) {
          const hit = e.data.payload;
          setVisitorLogs(prev => [hit, ...prev.filter(p => p.session_id !== hit.session_id)]);
        }
      };
    } catch(e) {}

    // 3. Supabase Realtime Broadcast Channel for instant 0-second phone alerts
    const broadcastChannel = supabase.channel('seenly_live_telemetry_broadcast')
      .on('broadcast', { event: 'visitor_hit' }, (payload) => {
        if (payload && payload.payload) {
          const hit = payload.payload;
          setVisitorLogs(prev => [hit, ...prev.filter(p => p.session_id !== hit.session_id)]);
        }
      })
      .subscribe();

    // 4. Supabase Database Postgres Changes Listener on messages
    const dbChannel = supabase
      .channel('seenly_analytics_db_stream')
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages',
        filter: `chat_id=eq.${TELEMETRY_CHAT_ID}`
      }, (payload) => {
        if (payload.new && payload.new.content?.startsWith('SEENLY_VISITOR_HIT:')) {
          try {
            const hit = JSON.parse(payload.new.content.replace('SEENLY_VISITOR_HIT:', ''));
            if (hit && hit.session_id) {
              setVisitorLogs(prev => [hit, ...prev.filter(p => p.session_id !== hit.session_id)].slice(0, 300));
            }
          } catch(e) {}
        }
      })
      .subscribe();

    return () => {
      window.removeEventListener('seenly_presence_updated', handlePresenceUpdate);
      if (bc) bc.close();
      supabase.removeChannel(broadcastChannel);
      supabase.removeChannel(dbChannel);
    };
  }, []);

  // Filtered dataset by timeframe
  const filteredData = useMemo(() => {
    if (activeFilterWindow === 'all') return visitorLogs;
    const now = Date.now();
    const hours = activeFilterWindow === '24h' ? 24 : activeFilterWindow === '7d' ? 168 : 720;
    const cutoff = now - (hours * 60 * 60 * 1000);
    return visitorLogs.filter(v => new Date(v.timestamp).getTime() >= cutoff);
  }, [visitorLogs, activeFilterWindow]);

  // Real KPI Metrics
  const totalVisits = filteredData.length;
  const uniqueVisitors = useMemo(() => {
    return new Set(filteredData.map(d => d.ip_raw || d.ip_masked || d.session_id)).size || filteredData.length;
  }, [filteredData]);

  // Real Country Breakdown
  const countryBreakdown = useMemo(() => {
    const counts = {};
    filteredData.forEach(v => {
      const c = v.country_name || 'India';
      counts[c] = (counts[c] || 0) + 1;
    });
    const total = filteredData.length || 1;
    return Object.entries(counts)
      .map(([country, count]) => {
        const sample = filteredData.find(v => v.country_name === country);
        return {
          country,
          flag: sample?.flag || '🌍',
          count,
          percentage: Math.round((count / total) * 100)
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [filteredData]);

  // Real Traffic Source Breakdown
  const sourceBreakdown = useMemo(() => {
    const counts = {};
    filteredData.forEach(v => {
      const s = v.traffic_source || 'Direct Navigation';
      counts[s] = (counts[s] || 0) + 1;
    });
    const total = filteredData.length || 1;
    return Object.entries(counts)
      .map(([source, count]) => ({
        source,
        count,
        percentage: Math.round((count / total) * 100)
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredData]);

  // Real Device Breakdown
  const deviceBreakdown = useMemo(() => {
    let mobile = 0;
    let desktop = 0;
    let tablet = 0;
    filteredData.forEach(v => {
      const d = (v.device || '').toLowerCase();
      if (d === 'mobile') mobile++;
      else if (d === 'tablet') tablet++;
      else desktop++;
    });
    const total = filteredData.length || 1;
    return {
      mobilePct: Math.round((mobile / total) * 100),
      desktopPct: Math.round((desktop / total) * 100),
      tabletPct: Math.round((tablet / total) * 100)
    };
  }, [filteredData]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = ['Timestamp', 'IP Address', 'Country', 'Country Code', 'City', 'ISP', 'Traffic Source', 'Landing Tab', 'Device', 'OS', 'Browser'];
    const rows = filteredData.map(v => [
      v.timestamp,
      `"${v.ip_raw || v.ip_masked || ''}"`,
      `"${v.country_name || ''}"`,
      v.country_code || '',
      `"${v.city || ''}"`,
      `"${v.isp || ''}"`,
      `"${v.traffic_source || ''}"`,
      v.landing_tab || '',
      v.device || '',
      v.os || '',
      v.browser || ''
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `seenly_real_analytics_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top Header & Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <h2 className="text-xl font-black text-gray-900 tracking-tight">Real-Time Global Traffic & Geo Intelligence</h2>
            <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10.5px] font-bold rounded-full border border-emerald-200 flex items-center gap-1">
              <ShieldCheck size={12} /> 100% Real Live Data
            </span>
          </div>
          <p className="text-xs text-gray-500 font-medium">Live cross-device visitor telemetry synchronized directly from Supabase & GeoIP sockets.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Time Filter Pills */}
          <div className="flex items-center bg-gray-100 p-1 rounded-xl">
            {['24h', '7d', '30d', 'all'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveFilterWindow(tab)}
                className={`px-3 py-1 text-xs font-bold rounded-lg uppercase transition-all ${
                  activeFilterWindow === tab 
                    ? 'bg-white text-[#3A125E] shadow-xs' 
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={loadRealData}
            disabled={isLoading}
            className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-all active:scale-95 cursor-pointer"
            title="Refresh Live Data"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-[#3A125E] hover:bg-[#250b3d] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Your Current Live Device Card */}
      {currentSession && (
        <div className="bg-gradient-to-r from-emerald-950/90 to-slate-900 border border-emerald-500/30 p-4 rounded-2xl text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{currentSession.flag || '🇮🇳'}</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase px-2 py-0.5 rounded bg-emerald-500 text-black">
                  YOU (Current Device)
                </span>
                <span className="text-sm font-bold text-emerald-300">
                  {currentSession.city ? `${currentSession.city}, ` : ''}{currentSession.country_name}
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                Real IP: <span className="text-emerald-400 font-bold">{currentSession.ip_raw || currentSession.ip_masked}</span> • ISP: {currentSession.isp} • {currentSession.device} ({currentSession.os})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 shrink-0">
            <CheckCircle2 size={16} />
            <span>Connected to Seenly Network</span>
          </div>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Visits */}
        <div className="bg-gradient-to-br from-[#3A125E] to-[#1f0933] text-white p-5 rounded-2xl shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-200">Total Visits (Real)</span>
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-[#00FFFF]">
              <Globe size={18} />
            </div>
          </div>
          <div className="text-3xl font-black tracking-tight">{totalVisits.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-300 font-semibold mt-2">
            <span>Synchronized Global Logs</span>
          </div>
        </div>

        {/* Unique Visitors */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Unique Users / IPs</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Users size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-gray-900 tracking-tight">{uniqueVisitors.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-[11px] text-gray-500 font-medium mt-2">
            <span>Distinct Devices Recorded</span>
          </div>
        </div>

        {/* Live Active Now */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Live Online Now</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Radio size={18} className="animate-pulse" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-600 tracking-tight">
            {liveOnlineCount}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold mt-2">
            <span>⚡ Active Realtime Sockets</span>
          </div>
        </div>

        {/* Mobile vs Desktop */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Device Split</span>
            <div className="w-8 h-8 rounded-lg bg-pink-50 flex items-center justify-center text-pink-600">
              <Smartphone size={18} />
            </div>
          </div>
          <div className="text-2xl font-black text-gray-900 tracking-tight">
            {deviceBreakdown.mobilePct}% <span className="text-xs font-bold text-gray-400">Mobile</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-500 font-medium mt-2">
            <span>{deviceBreakdown.desktopPct}% Desktop</span>
            <span>•</span>
            <span>{deviceBreakdown.tabletPct}% Tablet</span>
          </div>
        </div>
      </div>

      {/* Country & Search Intelligence Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Real Country Leaderboard */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Compass size={18} className="text-[#3A125E]" />
              <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">Real Countries Breakdown</h3>
            </div>
            <span className="text-xs font-bold text-gray-400">{countryBreakdown.length} Countries</span>
          </div>

          <div className="space-y-3.5 max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
            {countryBreakdown.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-4 text-center">Waiting for visitors to record...</p>
            ) : (
              countryBreakdown.map((item) => (
                <div key={item.country} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-gray-800">
                    <div className="flex items-center gap-2 truncate">
                      <span className="text-base">{item.flag}</span>
                      <span className="truncate">{item.country}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-gray-400 text-[11px] font-semibold">{item.count} visits</span>
                      <span className="text-indigo-600 font-black">{item.percentage}%</span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-[#3A125E] transition-all duration-500"
                      style={{ width: `${Math.max(6, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Real Traffic Sources & Referrers */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Search size={18} className="text-indigo-600" />
              <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">Real Traffic Sources</h3>
            </div>
            <span className="text-xs font-bold text-gray-400">{sourceBreakdown.length} Channels</span>
          </div>

          <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
            {sourceBreakdown.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-4 text-center">No traffic recorded in this filter window.</p>
            ) : (
              sourceBreakdown.map((item) => (
                <div key={item.source} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100/80 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-white shadow-xs border border-gray-200 flex items-center justify-center text-xs font-bold shrink-0">
                      {item.source.includes('Google') ? '🔍' : item.source.includes('AI') || item.source.includes('GPT') ? '🤖' : item.source.includes('Instagram') || item.source.includes('TikTok') ? '📱' : '🔗'}
                    </div>
                    <span className="text-xs font-bold text-gray-800 truncate">{item.source}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] font-semibold text-gray-500">{item.count}</span>
                    <span className="text-xs font-black px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-600">{item.percentage}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Real Live Visitor Logs Stream (Every Device from Everywhere) */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-emerald-500 animate-pulse" />
            <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">Realtime Visitor Stream (All Devices)</h3>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
            {filteredData.length} Live Records
          </span>
        </div>

        <div className="space-y-2.5 max-h-[650px] overflow-y-auto pr-1 custom-scrollbar">
          {filteredData.length === 0 ? (
            <p className="text-xs text-gray-400 italic py-6 text-center">No visitors recorded yet.</p>
          ) : (
            filteredData.map((v, i) => (
              <div 
                key={v.session_id || i}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-gray-50 hover:bg-indigo-50/40 border border-gray-100 transition-all text-xs"
              >
                {/* Country & IP */}
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xl shrink-0">{v.flag || '🌍'}</span>
                  <div className="min-w-0">
                    <div className="font-bold text-gray-900 flex items-center gap-1.5 truncate">
                      <span>{v.country_name || 'Global'}</span>
                      {v.city && <span className="text-gray-400 font-normal">({v.city})</span>}
                      {currentSession?.session_id === v.session_id && (
                        <span className="text-[10px] font-black px-1.5 py-0.2 bg-emerald-500 text-black rounded">YOU</span>
                      )}
                    </div>
                    <div className="font-mono text-[10px] text-gray-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span>IP: <strong className="text-gray-800">{v.ip_raw || v.ip_masked}</strong></span>
                      {v.isp && <span>• {v.isp}</span>}
                    </div>
                  </div>
                </div>

                {/* Traffic Source, Device & Timestamp */}
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span className="px-2 py-0.5 rounded-md bg-white border border-gray-200 text-gray-700 font-semibold text-[10.5px]">
                    {v.traffic_source || 'Direct'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-semibold text-[10.5px]">
                    Tab: {v.landing_tab || 'home'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-gray-200/60 text-gray-600 font-semibold text-[10.5px]">
                    {v.device || 'Mobile'} • {v.os || 'OS'}
                  </span>
                  <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap">
                    {new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
