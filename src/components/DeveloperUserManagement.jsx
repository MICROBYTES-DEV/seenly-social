/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * Live User Identity Verification, Role & Granular Permissions Manager (Supabase + API Synced)
 */

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, ShieldBan, RefreshCw, CheckCircle2, User, Key, Search, BadgeCheck
} from 'lucide-react';
import { featureStorageService } from '../services/featureStorageService';
import { generateOfflineAvatar } from './demoData';

const PERMISSION_KEYS = [
  { key: 'can_upload_reels', label: 'Upload Clips/Reels' },
  { key: 'can_post_news', label: 'Publish Posts' },
  { key: 'can_manage_pyq', label: 'Manage PYQ Archive' },
  { key: 'can_use_music_hub', label: 'Use Music Hub' },
  { key: 'can_edit_storage', label: 'Modify Storage' },
  { key: 'can_moderate_comments', label: 'Moderate Comments' }
];

const BADGE_OPTIONS = [
  { value: '', label: 'Unverified' },
  { value: 'blue', label: 'Verified (Blue)' },
  { value: 'gold', label: 'Founder / VIP (Gold)' },
  { value: 'creator', label: 'Creator Badge' },
  { value: 'official', label: 'Official Seenly' }
];

const ROLE_OPTIONS = ['superadmin', 'admin', 'moderator', 'creator', 'author', 'restricted'];

export default function DeveloperUserManagement({ token }) {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const data = await featureStorageService.getAllUsersWithPermissions();
      setUsers(data);
    } catch (e) {
      console.error('Failed to load users:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const applyUserUpdate = async (userId, updates, label) => {
    setSavingId(userId);
    const ok = await featureStorageService.updateUserVerificationAndPermissions({
      targetUserId: userId,
      updates
    });
    if (ok) {
      setStatusMsg(`Updated ${label} & recorded Admin Audit Log.`);
      setTimeout(() => setStatusMsg(''), 3000);
      await loadUsers();
    } else {
      alert('Failed to update user in Supabase.');
    }
    setSavingId(null);
  };

  const handleTogglePermission = async (user, permKey) => {
    const currentPerms = user.permissions || {};
    const nextPerms = { ...currentPerms, [permKey]: !currentPerms[permKey] };
    await applyUserUpdate(user.id, { permissions: nextPerms }, `@${user.username} (${permKey})`);
  };

  const filtered = users.filter(u => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${u.name} ${u.username} ${u.email} ${u.id} ${u.role}`.toLowerCase().includes(q);
  });

  return (
    <div className="max-w-6xl mx-auto space-y-5 animate-in fade-in duration-300">
      <div className="bg-white rounded-2xl border-2 border-slate-300 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck size={22} className="text-[#3A125E]" />
            Users, ID Verification & Granular Permissions ({users.length})
          </h2>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Verify identities, assign roles, and grant feature permissions. Every action is logged in Admin Audit.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, @handle, email..."
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-[#3A125E]"
            />
          </div>
          <button
            onClick={loadUsers}
            disabled={isLoading}
            className="px-3.5 py-2 bg-[#3A125E] hover:bg-[#250b3d] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={16} /> {statusMsg}
        </div>
      )}

      <div className="space-y-4">
        {filtered.map(u => {
          const avatarSrc = u.avatar_url && !/(ui-avatars|placeholder)/i.test(u.avatar_url)
            ? u.avatar_url
            : generateOfflineAvatar(u.name || u.username || 'U');

          return (
            <div key={u.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={avatarSrc}
                    alt={u.name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-[#3A125E]/20"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black text-slate-900">{u.name}</h3>
                      {u.badge_type && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold flex items-center gap-1">
                          <BadgeCheck size={12} /> {u.badge_type.toUpperCase()}
                        </span>
                      )}
                      {u.is_banned && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">BANNED</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-semibold">
                      @{u.username} {u.email ? `• ${u.email}` : ''} • <span className="font-mono text-[10px]">{u.id}</span>
                    </p>
                  </div>
                </div>

                {/* Role & Verification Selectors */}
                <div className="flex flex-wrap items-center gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block uppercase">Role</label>
                    <select
                      disabled={savingId === u.id}
                      value={u.role || 'author'}
                      onChange={(e) => applyUserUpdate(u.id, { role: e.target.value }, `@${u.username} role`)}
                      className="text-xs font-bold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#3A125E]"
                    >
                      {ROLE_OPTIONS.map(r => (
                        <option key={r} value={r}>{r.toUpperCase()}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block uppercase">ID Verification</label>
                    <select
                      disabled={savingId === u.id}
                      value={u.badge_type || ''}
                      onChange={(e) => {
                        const val = e.target.value || null;
                        applyUserUpdate(u.id, { badge_type: val, is_verified: Boolean(val) }, `@${u.username} verification`);
                      }}
                      className="text-xs font-bold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#3A125E]"
                    >
                      {BADGE_OPTIONS.map(b => (
                        <option key={b.value} value={b.value}>{b.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-3.5">
                    <button
                      disabled={savingId === u.id}
                      onClick={() => applyUserUpdate(u.id, { is_banned: !u.is_banned }, `@${u.username} ban status`)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        u.is_banned
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                      }`}
                    >
                      <ShieldBan size={13} />
                      {u.is_banned ? 'Unban' : 'Restrict'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Granular Permissions Grid */}
              <div className="pt-3 border-t border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Key size={11} /> Granted Feature Permissions
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {PERMISSION_KEYS.map(perm => {
                    const active = Boolean(u.permissions?.[perm.key]);
                    return (
                      <button
                        key={perm.key}
                        disabled={savingId === u.id}
                        onClick={() => handleTogglePermission(u, perm.key)}
                        className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all text-left flex items-center justify-between cursor-pointer ${
                          active
                            ? 'bg-purple-50 border-purple-300 text-[#3A125E]'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <span className="truncate pr-1">{perm.label}</span>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
