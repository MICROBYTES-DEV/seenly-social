/**
 * @project Seenly Social - Modern Settings & Privacy Hub
 * @license GPL-3.0
 */

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, User, Shield, Bell, PlayCircle, Smartphone, LogOut,
  ChevronRight, Check, Lock, Sparkles, Trash2, MapPin, Search, Globe
} from 'lucide-react';
import { featureStorageService } from '../services/featureStorageService';
import { ipTrackerService } from '../services/ipTrackerService';
import { generateOfflineAvatar } from './demoData';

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
  const [activeSection, setActiveSection] = useState(null);
  const [search, setSearch] = useState('');
  const [localSettings, setLocalSettings] = useState(userSettings || featureStorageService.getDefaultSettings());
  const [ipHistory, setIpHistory] = useState([]);
  const [savingKey, setSavingKey] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (userSettings) setLocalSettings(userSettings);
  }, [userSettings]);

  useEffect(() => {
    if (open) {
      setActiveSection(null);
      setSearch('');
      if (userId) {
        ipTrackerService.getUserIpHistory(userId, 10).then(setIpHistory).catch(() => {});
      }
    }
  }, [open, userId]);

  if (!open) return null;

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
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
    notify(ok ? `${label} updated` : 'Saved locally');
  };

  const handleClearFeedCache = () => {
    try {
      localStorage.removeItem(`seenly_algo_memory_${userId}`);
      window.dispatchEvent(new CustomEvent('algorithmMemoryUpdated', { detail: { userId, data: { seenPosts: [], affinities: {} } } }));
      notify('Feed memory reset');
    } catch (e) {}
  };

  const avatarSrc = displayProfile?.avatar_url && !/(ui-avatars|placeholder)/i.test(displayProfile.avatar_url)
    ? displayProfile.avatar_url
    : generateOfflineAvatar(displayProfile?.name || username || 'U');

  const groups = [
    {
      title: 'Account',
      items: [
        {
          id: 'account',
          label: 'Account & Language',
          desc: 'Profile, interests & app language',
          badge: localSettings.language === 'hi' ? 'हिन्दी' : 'English',
          icon: User,
          iconBg: 'bg-purple-100 text-[#3A125E]'
        }
      ]
    },
    {
      title: 'Safety & Security',
      items: [
        {
          id: 'privacy',
          label: 'Privacy & Security',
          desc: 'Visibility, DMs, devices & IP activity',
          badge: (localSettings.privacy_mode || 'public').toUpperCase(),
          icon: Shield,
          iconBg: 'bg-emerald-100 text-emerald-700'
        }
      ]
    },
    {
      title: 'Preferences',
      items: [
        {
          id: 'notifications',
          label: 'Notifications',
          desc: 'Push alerts, likes, comments & chats',
          badge: (localSettings.notifications_enabled ?? true) ? 'On' : 'Paused',
          icon: Bell,
          iconBg: 'bg-amber-100 text-amber-700'
        },
        {
          id: 'playback',
          label: 'Playback & Feed',
          desc: 'Auto-play, HD media, data saver & algorithm',
          badge: localSettings.high_quality_media ? 'HD' : 'Auto',
          icon: PlayCircle,
          iconBg: 'bg-blue-100 text-blue-700'
        }
      ]
    }
  ];

  const sectionTitles = {
    account: 'Account & Language',
    privacy: 'Privacy & Security',
    notifications: 'Notifications',
    playback: 'Playback & Feed'
  };

  const q = search.trim().toLowerCase();

  return (
    <div className="fixed inset-0 z-[998] bg-[#F6F3EC] flex flex-col animate-in fade-in slide-in-from-right-4 duration-200">
      {/* Frosted Sticky Header */}
      <header className="bg-white/85 backdrop-blur-md border-b border-black/[0.06] px-4 py-3 flex items-center justify-between shrink-0 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => (activeSection ? setActiveSection(null) : onClose())}
            className="w-9 h-9 rounded-full bg-black/[0.04] hover:bg-black/[0.08] flex items-center justify-center text-[#1F0A33] transition-colors cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-[16px] font-black text-[#1F0A33] tracking-tight">
            {activeSection ? sectionTitles[activeSection] : 'Settings'}
          </h1>
        </div>
        {toast && (
          <span className="px-3 py-1 rounded-full bg-[#3A125E] text-[#FFD700] text-[11px] font-bold flex items-center gap-1 shadow-sm animate-in fade-in duration-150">
            <Check size={12} strokeWidth={3} /> {toast}
          </span>
        )}
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 sm:py-6 max-w-xl w-full mx-auto space-y-5 pb-24">
        {!activeSection && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Search Bar */}
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search settings, privacy, playback..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-black/[0.07] text-sm text-[#1F0A33] placeholder:text-gray-400 focus:outline-none focus:border-[#3A125E]/40 shadow-[0_2px_10px_rgba(0,0,0,0.02)]"
              />
            </div>

            {/* Compact Profile Anchor Strip */}
            <div className="bg-white rounded-2xl p-3.5 border border-black/[0.07] shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src={avatarSrc} alt={username} className="w-11 h-11 rounded-full object-cover border border-black/10 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#1F0A33] truncate">{displayProfile?.name || username}</p>
                  <p className="text-xs text-[#5A4A6B] truncate">@{username}</p>
                </div>
              </div>
              {onOpenEditProfile && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenEditProfile();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#3A125E]/8 hover:bg-[#3A125E]/15 text-[#3A125E] text-xs font-bold transition-colors shrink-0 cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>

            {/* Vertical Grouped List */}
            {groups.map((grp) => {
              const visibleItems = grp.items.filter(
                item => !q || `${item.label} ${item.desc}`.toLowerCase().includes(q)
              );
              if (visibleItems.length === 0) return null;

              return (
                <div key={grp.title} className="space-y-1.5">
                  <p className="px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#5A4A6B]/80">
                    {grp.title}
                  </p>
                  <div className="bg-white rounded-2xl border border-black/[0.07] shadow-[0_2px_12px_rgba(0,0,0,0.03)] divide-y divide-black/[0.05] overflow-hidden">
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => setActiveSection(item.id)}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/[0.02] active:bg-black/[0.04] transition text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                              <Icon size={17} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[14px] font-bold text-[#1F0A33]">{item.label}</p>
                              <p className="text-[11.5px] text-[#5A4A6B] truncate">{item.desc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2 py-0.5 rounded-full bg-black/[0.04] text-[#5A4A6B] text-[10px] font-bold">
                              {item.badge}
                            </span>
                            <ChevronRight size={16} className="text-gray-400" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Log Out */}
            {onLogout && (
              <button
                onClick={onLogout}
                className="w-full py-3.5 rounded-2xl bg-white hover:bg-red-50 text-red-600 border border-black/[0.07] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[0_2px_10px_rgba(0,0,0,0.02)]"
              >
                <LogOut size={16} /> Log Out
              </button>
            )}
          </div>
        )}

        {/* 1. ACCOUNT */}
        {activeSection === 'account' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-150">
            <div className="bg-white rounded-2xl border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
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

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1F0A33]">Creator Interests</p>
                  <p className="text-xs text-[#5A4A6B] truncate">
                    {Array.isArray(displayProfile?.tags) && displayProfile.tags.length > 0
                      ? displayProfile.tags.join(', ')
                      : 'No interests selected yet'}
                  </p>
                </div>
                <Sparkles size={16} className="text-[#3A125E] shrink-0" />
              </div>

              <div className="px-4 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Globe size={16} className="text-[#3A125E]" />
                  <div>
                    <p className="text-sm font-bold text-[#1F0A33]">Language</p>
                    <p className="text-xs text-[#5A4A6B]">App display language</p>
                  </div>
                </div>
                <select
                  value={localSettings.language || 'en'}
                  onChange={(e) => updateSetting('language', e.target.value, 'Language')}
                  className="text-xs font-bold bg-[#F6F3EC] border border-black/10 rounded-xl px-3 py-1.5 text-[#1F0A33]"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* 2. PRIVACY & SECURITY */}
        {activeSection === 'privacy' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-150">
            <div className="bg-white rounded-2xl border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
              <div className="px-4 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#1F0A33]">Account Visibility</p>
                  <p className="text-xs text-[#5A4A6B]">Choose who can view your posts and clips</p>
                </div>
                <select
                  value={localSettings.privacy_mode || 'public'}
                  onChange={(e) => updateSetting('privacy_mode', e.target.value, 'Visibility')}
                  className="text-xs font-bold bg-[#F6F3EC] border border-black/10 rounded-xl px-3 py-1.5 text-[#1F0A33]"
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
                  className="text-xs font-bold bg-[#F6F3EC] border border-black/10 rounded-xl px-3 py-1.5 text-[#1F0A33]"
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
            <div className="bg-white rounded-2xl border border-black/[0.07] p-4 space-y-3 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3A125E] flex items-center gap-1.5">
                  <Lock size={13} /> Recent Devices & IP Activity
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
                          <MapPin size={10} className="shrink-0" />
                          <span className="truncate">
                            {item.ip_address ? `${item.ip_address}` : 'Verified session'}
                            {item.city || item.country ? ` (${[item.city, item.country].filter(Boolean).join(', ')})` : ''}
                          </span>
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
          <div className="bg-white rounded-2xl border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.03)] animate-in fade-in slide-in-from-right-3 duration-150">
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
          <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-150">
            <div className="bg-white rounded-2xl border border-black/[0.07] divide-y divide-black/[0.06] overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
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
