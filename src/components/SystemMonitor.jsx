/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import { Activity, Database, CheckCircle2, Server, Trash2, ShieldAlert } from 'lucide-react';

export default function SystemMonitor() {
  const [logs, setLogs] = useState([]);
  const logsEndRef = useRef(null);

  const addLog = (type, message, data = null) => {
    setLogs(prev => {
      const newLogs = [...prev, {
        id: Date.now() + Math.random(),
        time: new Date().toLocaleTimeString(),
        type, // 'INSERT', 'UPDATE', 'DELETE', 'SYSTEM'
        message,
        data
      }];
      if (newLogs.length > 200) newLogs.shift();
      return newLogs;
    });
  };

  useEffect(() => {
    addLog('SYSTEM', 'Connecting to Supabase Realtime Telemetry...');

    // Subscribe to Profiles changes
    const profilesSub = supabase.channel('schema-db-changes-profiles')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, (payload) => {
        addLog(payload.eventType, `Profile ${payload.eventType}: ${payload.new?.username || payload.old?.id}`, payload.new || payload.old);
      })
      .subscribe();

    // Subscribe to Messages changes
    const messagesSub = supabase.channel('schema-db-changes-messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        addLog(payload.eventType, `Message ${payload.eventType} from ${payload.new?.sender_id || 'unknown'}`, payload.new);
      })
      .subscribe();
      
    // Subscribe to Chats changes
    const chatsSub = supabase.channel('schema-db-changes-chats')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, (payload) => {
        addLog(payload.eventType, `Chat ${payload.eventType}: ${payload.new?.id || payload.old?.id}`, payload.new);
      })
      .subscribe();

    addLog('SYSTEM', 'Realtime Telemetry Active. Listening for DB inserts...');

    return () => {
      supabase.removeChannel(profilesSub);
      supabase.removeChannel(messagesSub);
      supabase.removeChannel(chatsSub);
    };
  }, []);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const getLogColor = (type) => {
    switch(type) {
      case 'INSERT': return 'text-green-400';
      case 'UPDATE': return 'text-blue-400';
      case 'DELETE': return 'text-red-400';
      case 'SYSTEM': return 'text-yellow-400';
      default: return 'text-gray-300';
    }
  };

  return (
    <div className="bg-[#0D1117] rounded-2xl border border-gray-800 shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 h-[600px] flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-[#161B22] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Activity size={20} className="text-[#00FFFF] animate-pulse" />
          <div>
            <h3 className="text-sm font-black text-white tracking-tight">Live DB Telemetry</h3>
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">End-to-End System Monitor</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setLogs([])} className="p-2 text-gray-500 hover:text-red-400 transition-colors rounded-lg bg-[#010409]">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      
      {/* Terminal View */}
      <div className="flex-1 overflow-y-auto p-4 bg-[#010409] font-mono text-xs space-y-2">
        {logs.map(log => (
          <div key={log.id} className="border-l-2 border-gray-800 pl-3 py-1 hover:bg-gray-900/50 transition-colors">
            <div className="flex items-center gap-2 mb-1 opacity-70">
              <span className="text-gray-500">{log.time}</span>
              <span className={`font-bold ${getLogColor(log.type)}`}>[{log.type}]</span>
            </div>
            <div className="text-gray-200">
              {log.message}
            </div>
            {log.data && (
              <pre className="mt-1 text-[10px] text-gray-500 overflow-x-auto bg-black p-2 rounded">
                {JSON.stringify(log.data, null, 2)}
              </pre>
            )}
          </div>
        ))}
        <div ref={logsEndRef} />
      </div>
    </div>
  );
}
