/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';
import { X, Activity, Server, Users, Smartphone, Globe, Shield, AlertTriangle } from 'lucide-react';

const AnalyticsDashboard = ({ onClose }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem('seen.ly_token');
      if (!token) throw new Error("Authentication required");
      
      const res = await fetch('/api/analytics/logs', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      
      if (res.ok) {
        setLogs(data.data || []);
      } else {
        throw new Error(data.error || "Failed to fetch logs");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-[#070b19] text-white flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-black/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-[0_0_15px_rgba(139,92,246,0.5)]">
            <Activity size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">Advanced Analytics Engine</h1>
            <p className="text-xs text-white/40 tracking-wider uppercase font-medium">Real-time Visitor Intelligence</p>
          </div>
        </div>
        
        <button 
          onClick={onClose}
          className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        
        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard icon={<Users className="text-blue-400"/>} title="Total Visits" value={logs.length} />
          <StatCard icon={<Globe className="text-green-400"/>} title="Unique IPs" value={new Set(logs.map(l => l.ip_address)).size} />
          <StatCard icon={<Smartphone className="text-pink-400"/>} title="Mobile Devices" value={logs.filter(l => l.device_model && l.device_model !== 'Unknown Device').length} />
          <StatCard icon={<Server className="text-yellow-400"/>} title="System Status" value="Online" glow="rgba(250, 204, 21, 0.5)" />
        </div>

        {/* Logs Table Area */}
        <div className="bg-black/40 border border-white/5 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-sm flex flex-col h-[calc(100vh-250px)]">
          <div className="px-6 py-4 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Shield size={18} className="text-indigo-400" />
              Raw Connection Logs
            </h2>
            <button onClick={fetchLogs} className="text-xs px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-md border border-white/10 transition-all">
              Refresh Data
            </button>
          </div>
          
          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex items-center justify-center h-full text-white/50">
                <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center h-full text-red-400/80 gap-3">
                <AlertTriangle size={32} />
                <p>{error}</p>
                {error.includes('Permission') && <p className="text-xs text-white/40">You must be logged in as an Admin.</p>}
              </div>
            ) : logs.length === 0 ? (
              <div className="flex items-center justify-center h-full text-white/40">
                No logs recorded yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead className="sticky top-0 bg-[#0c1222] text-white/50 text-xs uppercase tracking-widest z-10">
                  <tr>
                    <th className="px-6 py-4 font-medium border-b border-white/5">Time</th>
                    <th className="px-6 py-4 font-medium border-b border-white/5">IP Address</th>
                    <th className="px-6 py-4 font-medium border-b border-white/5">Device / Model</th>
                    <th className="px-6 py-4 font-medium border-b border-white/5">Browser & OS</th>
                    <th className="px-6 py-4 font-medium border-b border-white/5">Path</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-white/80">
                  {logs.map((log, i) => (
                    <tr key={i} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="px-6 py-4 whitespace-nowrap text-white/40">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 font-mono text-cyan-400/90 group-hover:text-cyan-300">
                        {log.ip_address}
                        {log.user_id && <span className="ml-2 px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px]">Auth</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Smartphone size={14} className="text-white/30" />
                          {log.device_model}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-white/90">{log.browser}</div>
                        <div className="text-white/40 text-xs">{log.os}</div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-white/50 truncate max-w-[150px]">
                        {log.path || '/'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, title, value, glow }) => (
  <div className="bg-white/5 border border-white/10 p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden group hover:border-white/20 transition-all">
    <div 
      className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500" 
      style={{ background: glow ? `radial-gradient(circle at right, ${glow}, transparent)` : 'radial-gradient(circle at right, rgba(255,255,255,0.2), transparent)'}} 
    />
    <div className="p-3 bg-black/30 rounded-xl border border-white/5 shadow-inner">
      {icon}
    </div>
    <div>
      <p className="text-white/40 text-xs font-semibold uppercase tracking-wider">{title}</p>
      <p className="text-2xl font-bold mt-1 text-white/90">{value}</p>
    </div>
  </div>
);

export default AnalyticsDashboard;
