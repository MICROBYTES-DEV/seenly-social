/**
 * @project Seenly Social - Deep Structured User Settings Page
 * @license GPL-3.0
 * Deeply wired to Supabase (`user_account_settings`, `user_preferences_interests`, `ip_activity_chain`, `useAlgorithmMemory`).
 */

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, User, Shield, Bell, PlayCircle, Smartphone, LogOut,
  ChevronRight, Check, Lock, Eye, Globe, Sparkles, RefreshCw, Trash2, MapPin
} from 'lucide-react';
import { featureStorageService } from '../services/featureStorageService';
import { ipTrackerService } from '../services/ipTrackerService';

const SETTING_TABS = [
  { id: 'account', label: 'Account', icon: User },
  { id: 'privacy', label: 'Privacy & Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'playback', label: 'Playback & Feed', icon: PlayCircle }
];

export default function UserSettingsPage({
  open,
  onClose,
  userId,
  username,
  displayProfile,
  userSettings,
  onUpdateSettings,
  loginRecords = [],
  onOpenEditProfile,
  onLogout
}) {
  const [activeSection, setActiveSection] = useState('account');
  const [localSettings, setLocalSettings] = useState(userSettings || featureStorageService.getDefaultSettings());
  const [ipHistory, setIpHistory] = useState([]);
  const [savingKey, setSavingKey] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (userSettings) setLocalSettings(userSettings);
  }, [userSettings]);

  useEffect(() => {
    if (open && userId) {
      ipTrackerService.getUserIpHistory(userId, 10).then(setIpHistory).catch(() => {});
    }
  }, [open, userId]);

  if (!open) return null;

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const updateSetting = async (key, value, label = 'Setting') => {
    setSavingKey(key);
    const next = { ...localSettings, [key]: value };
    setLocalSettings(next);
    const ok = await featureStorageService.updateUserSettings(userId, next, username);
    if (onUpdateSettings) onUpdateSettings(next);
    await ipTrackerService.recordIpActivityChain({
      userId,
      username,
      feature: 'user_settings',
      action: `update_${key}`,
      details: { [key]: value }
    });
    setSavingKey('');
    notify(ok ? `${label} saved` : 'Saved locally');
  };

  const handleClearFeedCache = () => {
    try {
      localStorage.removeItem(`seenly_algo_memory_${userId}`);
      window.dispatchEvent(new CustomEvent('algorithmMemoryUpdated', { detail: { userId, data: { seenPosts: [], affinities: {} } } }));
      notify('Feed algorithm memory cleared');
    } catch (e) {}
  };

  return (
    <div className="fixed inset-0 z-[998] bg-[#FAF7EE] flex flex-col animate-in fade-in slide-in-from-right-4 duration-200">
      {/* Header */}
      <header className="bg-white border-b border-black/10 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#FAF7EE] hover:bg-black/5 flex items-center justify-center text-[#1F0A33] cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-base font-black text-[#1F0A33] leading-tight">Settings & Privacy</h1>
            <p className="text-[11px] text-[#5A4A6B] font-medium">@{username}</p>
          </div>
        </div>
        {toast && (
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold flex items-center gap-1">
            <Check size={12} strokeWidth={3} /> {toast}
          </span>
        )}
      </header>

      {/* Section Tabs */}
      <div className="bg-white border-b border-black/5 px-4 py-2.5 flex gap-2 overflow-x-auto scrollbar-hide shrink-0">
        {SETTING_TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[#3A125E] text-white shadow-xs'
                  : 'bg-[#FAF7EE] text-[#5A4A6B] hover:bg-black/5'
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-2xl w-full mx-auto space-y-5 pb-20">
        {/* 1. ACCOUNT */}
        {activeSection === 'account' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden">
              <button
                onClick={() => {
                  onClose();
                  onOpenEditProfile && onOpenEditProfile();
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-black/[0.02] transition text-left cursor-pointer"
              >
                <div>
                  <p className="text-sm font-bold text-[#1F0A33]">Edit Profile & Username</p>
                  <p className="text-xs text-[#5A4A6B]">Update your name, @handle, photo, bio & interests</p>
                </div>
                <ChevronRight size={16} className="text-gray-400" />
              </button>

              <div className="px-4 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#1F0A33]">Creator Interests</p>
                  <p className="text-xs text-[#5A4A6B]">
                    {Array.isArray(displayProfile?.tags) && displayProfile.tags.length > 0
                      ? displayProfile.tags.join(', ')
                      : 'No interests selected yet'}
                  </p>
                </div>
                <Sparkles size={16} className="text-[#3A125E]" />
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#1F0A33]">Language</p>
                  <p className="text-xs text-[#5A4A6B]">App display language</p>
                </div>
                <select
                  value={localSettings.language || 'en'}
                  onChange={(e) => updateSetting('language', e.target.value, 'Language')}
                  className="text-xs font-bold bg-[#FAF7EE] border border-black/10 rounded-lg px-2.5 py-1.5 text-[#1F0A33]"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
              </div>
            </div>

            {onLogout && (
              <button
                onClick={onLogout}
                className="w-full py-3 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut size={16} /> Log Out
              </button>
            )}
          </div>
        )}

        {/* 2. PRIVACY & SECURITY */}
        {activeSection === 'privacy' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden">
              <div className="px-4 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#1F0A33]">Account Visibility</p>
                  <p className="text-xs text-[#5A4A6B]">Choose who can view your posts and clips</p>
                </div>
                <select
                  value={localSettings.privacy_mode || 'public'}
                  onChange={(e) => updateSetting('privacy_mode', e.target.value, 'Visibility')}
                  className="text-xs font-bold bg-[#FAF7EE] border border-black/10 rounded-lg px-2.5 py-1.5 text-[#1F0A33]"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers Only</option>
                  <option value="private">Private</option>
                </select>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#1F0A33]">Direct Messages</p>
                  <p className="text-xs text-[#5A4A6B]">Control who can send you encrypted messages</p>
                </div>
                <select
                  value={localSettings.allow_messages_from || 'everyone'}
                  onChange={(e) => updateSetting('allow_messages_from', e.target.value, 'Message privacy')}
                  className="text-xs font-bold bg-[#FAF7EE] border border-black/10 rounded-lg px-2.5 py-1.5 text-[#1F0A33]"
                >
                  <option value="everyone">Everyone</option>
                  <option value="following">People you follow</option>
                  <option value="nobody">Nobody</option>
                </select>
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#1F0A33]">Show Activity Status</p>
                  <p className="text-xs text-[#5A4A6B]">Let others see when you were last active</p>
                </div>
                <button
                  onClick={() => updateSetting('show_activity_status', !(localSettings.show_activity_status ?? true), 'Activity status')}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                    (localSettings.show_activity_status ?? true) ? 'bg-[#3A125E]' : 'bg-gray-300'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white transition-transform ${(localSettings.show_activity_status ?? true) ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>

            {/* Active Login & IP Security History */}
            <div className="bg-white rounded-2xl border border-black/[0.07] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3A125E] flex items-center gap-1.5">
                  <Lock size={13} /> Recent Devices & Security Activity
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Protected</span>
              </div>

              <div className="divide-y divide-black/5">
                {(ipHistory.length > 0 ? ipHistory : loginRecords).slice(0, 6).map((item, idx) => (
                  <div key={item.id || idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Smartphone size={15} className="text-[#3A125E] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-[#1F0A33] truncate">
                          {item.device || item.device_info || 'Web Client'} • {item.action || 'login'}
                        </p>
                        <p className="text-[11px] text-[#5A4A6B] flex items-center gap-1 truncate">
                          <MapPin size={10} />
                          {item.ip_address ? `${item.ip_address}` : 'Verified session'}
                          {item.city || item.country ? ` (${[item.city, item.country].filter(Boolean).join(', ')})` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400 shrink-0">
                      {new Date(item.timestamp || item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
                {ipHistory.length === 0 && loginRecords.length === 0 && (
                  <p className="text-xs text-[#5A4A6B] py-2">Your current session is protected.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. NOTIFICATIONS */}
        {activeSection === 'notifications' && (
          <div className="bg-white rounded-2xl border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden">
            {[
              { key: 'notifications_enabled', label: 'Push Notifications', desc: 'Receive real-time alerts on this device' },
              { key: 'notify_likes_comments', label: 'Likes & Comments', desc: 'Notify when someone interacts with your posts or clips' },
              { key: 'notify_messages', label: 'Encrypted Messages', desc: 'Alert for new direct chat messages' },
              { key: 'notify_trending', label: 'Trending Clips Digest', desc: 'Daily highlights from creators matching your interests' }
            ].map(item => {
              const enabled = localSettings[item.key] ?? true;
              return (
                <div key={item.key} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#1F0A33]">{item.label}</p>
                    <p className="text-xs text-[#5A4A6B]">{item.desc}</p>
                  </div>
                  <button
                    disabled={savingKey === item.key}
                    onClick={() => updateSetting(item.key, !enabled, item.label)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${enabled ? 'bg-[#3A125E]' : 'bg-gray-300'}`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. PLAYBACK & FEED */}
        {activeSection === 'playback' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden">
              {[
                { key: 'auto_play_reels', label: 'Auto-Play Clips', desc: 'Automatically play short videos while scrolling' },
                { key: 'high_quality_media', label: 'HD Media Quality', desc: 'Stream clips and images in full resolution' },
                { key: 'data_saver', label: 'Data Saver Mode', desc: 'Reduce preload bandwidth on mobile networks' },
                { key: 'save_watch_history', label: 'Personalized Feed', desc: 'Use your interests & watch history to rank your feed' }
              ].map(item => {
                const enabled = Boolean(localSettings[item.key]);
                return (
                  <div key={item.key} className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#1F0A33]">{item.label}</p>
                      <p className="text-xs text-[#5A4A6B]">{item.desc}</p>
                    </div>
                    <button
                      disabled={savingKey === item.key}
                      onClick={() => updateSetting(item.key, !enabled, item.label)}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${enabled ? 'bg-[#3A125E]' : 'bg-gray-300'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleClearFeedCache}
              className="w-full py-3 rounded-2xl bg-white hover:bg-black/[0.02] text-[#3A125E] border border-black/10 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 size={14} /> Reset Feed Recommendation History
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
