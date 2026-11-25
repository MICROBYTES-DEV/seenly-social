/**
 * @project Seenly Social - Bespoke Global Notice, Error & Confirm UI System
 * @license GPL-3.0
 * Eliminates raw browser alert() popups across the entire site with Seenly-styled cards.
 */

import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export const showSeenlyNotice = (message, type = 'info', title = '') => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('seenly:notify', {
    detail: {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      message: String(message || ''),
      type,
      title
    }
  }));
};

export default function SeenlyGlobalNotifier() {
  const [notices, setNotices] = useState([]);

  useEffect(() => {
    const inferType = (msg) => {
      const m = String(msg || '').toLowerCase();
      if (/(fail|error|invalid|denied|unable|wrong|cannot|taken|unavailable)/i.test(m)) return 'error';
      if (/(warn|limit|caution|wait|already)/i.test(m)) return 'warning';
      if (/(success|saved|updated|copied|verified|synced|done|restored|uploaded|deleted)/i.test(m)) return 'success';
      return 'info';
    };

    const pushNotice = ({ id, message, type, title }) => {
      const resolvedType = type || inferType(message);
      const item = {
        id: id || `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        message,
        type: resolvedType,
        title: title || (
          resolvedType === 'error' ? 'Something went wrong' :
          resolvedType === 'warning' ? 'Notice' :
          resolvedType === 'success' ? 'Done' : 'Seenly'
        )
      };
      setNotices(prev => [item, ...prev].slice(0, 3));
      setTimeout(() => {
        setNotices(prev => prev.filter(n => n.id !== item.id));
      }, 3600);
    };

    const handleCustom = (e) => {
      if (e.detail?.message) pushNotice(e.detail);
    };

    window.addEventListener('seenly:notify', handleCustom);

    // Override native browser alert() globally so no raw OS/browser popup ever appears
    const originalAlert = window.alert;
    window.alert = (msg) => {
      pushNotice({ message: String(msg || '') });
    };

    return () => {
      window.removeEventListener('seenly:notify', handleCustom);
      window.alert = originalAlert;
    };
  }, []);

  if (notices.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] w-[92%] max-w-sm flex flex-col gap-2 pointer-events-none">
      {notices.map(n => {
        const styles = {
          success: {
            border: 'border-emerald-500/25',
            iconBg: 'bg-emerald-50 text-emerald-600',
            Icon: CheckCircle2
          },
          error: {
            border: 'border-red-500/25',
            iconBg: 'bg-red-50 text-red-600',
            Icon: XCircle
          },
          warning: {
            border: 'border-amber-500/30',
            iconBg: 'bg-amber-50 text-amber-600',
            Icon: AlertTriangle
          },
          info: {
            border: 'border-[#3A125E]/20',
            iconBg: 'bg-[#FAF7EE] text-[#3A125E]',
            Icon: Info
          }
        }[n.type] || {
          border: 'border-[#2B2315]/15',
          iconBg: 'bg-[#FAF7EE] text-[#3A125E]',
          Icon: Info
        };

        const Icon = styles.Icon;

        return (
          <div
            key={n.id}
            className={`pointer-events-auto bg-white/95 backdrop-blur-md border ${styles.border} rounded-2xl p-3.5 shadow-[0_14px_34px_rgba(21,4,36,0.16)] flex items-start gap-3 animate-in fade-in slide-in-from-top-3 duration-200`}
          >
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${styles.iconBg}`}>
              <Icon size={17} strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[12px] font-extrabold text-[#1F0A33] leading-tight">{n.title}</p>
              <p className="text-[12px] text-[#5A4A6B] font-medium mt-0.5 leading-snug break-words">{n.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setNotices(prev => prev.filter(x => x.id !== n.id))}
              className="text-gray-400 hover:text-gray-700 p-1 rounded-lg cursor-pointer shrink-0"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
