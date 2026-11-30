import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';
import { Bell, X, UserPlus, MessageSquare, GraduationCap, Film, CheckCheck, RefreshCw } from 'lucide-react';

export function getNotifReadStorageKey(userId) {
  return `seenly_notif_last_read_${userId || 'guest'}`;
}

export async function fetchUserNotifications(adminId) {
  const uid = String(adminId || '').trim();
  const items = [];

  try {
    const queries = [
      supabase
        .from('pyq_documents')
        .select('id, subject, dept, course, created_at')
        .order('created_at', { ascending: false })
        .limit(5)
    ];

    if (uid) {
      queries.push(
        supabase
          .from('collections')
          .select('id, document, updated_at')
          .eq('collection_name', 'user_follows')
          .eq('document->>following_id', uid)
          .order('updated_at', { ascending: false })
          .limit(15),
        supabase
          .from('chat_participants')
          .select('chat_id')
          .eq('user_id', uid)
      );
    }

    const [pyqRes, followsRes, chatsRes] = await Promise.all(queries);

    if (uid && followsRes?.data) {
      for (const row of followsRes.data) {
        const d = row.document || {};
        items.push({
          id: `follow-${row.id}`,
          type: 'follow',
          title: `${d.follower_name || d.follower_username || 'Someone'} started following you`,
          subtitle: d.follower_username ? `@${d.follower_username}` : 'Tap to view profile',
          createdAt: d.created_at || row.updated_at || new Date().toISOString(),
          targetTab: 'profile',
          payload: { userId: d.follower_id }
        });
      }
    }

    if (uid && chatsRes?.data?.length) {
      const chatIds = chatsRes.data
        .map((c) => c.chat_id)
        .filter((id) => id && id !== '7d376380-7e02-4cdd-aa8d-dd939342b489');
      if (chatIds.length > 0) {
        const { data: unreadMsgs } = await supabase
          .from('messages')
          .select('id, chat_id, sender_id, content, created_at')
          .in('chat_id', chatIds)
          .neq('sender_id', uid)
          .neq('sender_id', 'sys_visitor_log')
          .neq('status', 'read')
          .order('created_at', { ascending: false })
          .limit(10);

        for (const m of unreadMsgs || []) {
          const preview = String(m.content || '').startsWith('[')
            ? 'Sent an attachment'
            : String(m.content || '').slice(0, 60);
          items.push({
            id: `msg-${m.id}`,
            type: 'message',
            title: 'New unread message',
            subtitle: preview || 'Tap to open chat',
            createdAt: m.created_at || new Date().toISOString(),
            targetTab: 'messages',
            payload: { chatId: m.chat_id }
          });
        }
      }
    }

    for (const p of pyqRes?.data || []) {
      items.push({
        id: `pyq-${p.id}`,
        type: 'pyq',
        title: `New PYQ: ${String(p.subject || 'Question Paper').split('//SEO//')[0].trim()}`,
        subtitle: `${p.dept || 'DU'} • ${p.course || ''}`,
        createdAt: p.created_at || new Date().toISOString(),
        targetTab: 'pyq',
        payload: { paperId: p.id }
      });
    }
  } catch (err) {
    console.warn('fetchUserNotifications notice:', err);
  }

  items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return items;
}

export default function NotificationsModal({ adminId, onClose, onNavigate, onMarkAllRead }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await fetchUserNotifications(adminId);
    setItems(list);
    setLoading(false);
  }, [adminId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = () => {
    try {
      localStorage.setItem(getNotifReadStorageKey(adminId), new Date().toISOString());
    } catch (_) {}
    if (onMarkAllRead) onMarkAllRead();
  };

  const renderIcon = (type) => {
    if (type === 'follow') return <UserPlus size={15} className="text-emerald-600" />;
    if (type === 'message') return <MessageSquare size={15} className="text-indigo-600" />;
    if (type === 'pyq') return <GraduationCap size={15} className="text-amber-600" />;
    return <Film size={15} className="text-pink-600" />;
  };

  return (
    <div className="fixed inset-0 z-[1200] bg-black/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 pt-14 animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-md bg-[#FAF7EE] border border-[#e5d9c3] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#142a20] px-5 py-3.5 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-[#d4af37]" />
            <div>
              <h3 className="font-serif font-black text-base text-white">Notifications</h3>
              <p className="text-[11px] text-[#b7d4c2]">Live activity, messages &amp; new PYQs</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleMarkRead}
              className="px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold text-[#f3d678] flex items-center gap-1 cursor-pointer"
              title="Mark all as read"
            >
              <CheckCheck size={13} />
              Clear
            </button>
            <button
              type="button"
              onClick={load}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              title="Refresh"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#e5d9c3]/70">
          {loading ? (
            <div className="p-8 text-center text-xs font-bold text-gray-500">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Bell size={28} className="mx-auto text-gray-400" />
              <p className="text-sm font-bold text-[#2B2315]">All caught up!</p>
              <p className="text-xs text-gray-500">No new notifications right now.</p>
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  handleMarkRead();
                  if (onNavigate) onNavigate(item);
                  onClose();
                }}
                className="w-full text-left px-4 py-3 hover:bg-white transition-colors flex items-start gap-3 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-white border border-[#e5d9c3] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                  {renderIcon(item.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#2B2315] line-clamp-2">{item.title}</p>
                  <p className="text-[11px] text-[#5b4d37] truncate mt-0.5">{item.subtitle}</p>
                  <p className="text-[10px] text-gray-400 mt-1">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
