/**
 * @project Seenly Social - Native Settings & Privacy
 * @license GPL-3.0
 */

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, User, Shield, Bell, PlayCircle, Smartphone, LogOut,
  ChevronRight, Check, Trash2, Archive, RotateCw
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
  archivedPosts = [],
  onRestorePost,
  onOpenEditProfile,
  onLogout
}) {
  const [activeSection, setActiveSection] = useState(null);
  const [pickerSheet, setPickerSheet] = useState(null); // { key, title, value, options: [{ value, label, desc }] }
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
      if (userId) {
        ipTrackerService.getUserIpHistory(userId, 10).then(setIpHistory).catch(() => {});
      }
    }
  }, [open, userId]);

  if (!open) return null;

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 1800);
  };

  const updateSetting = async (key, value, label = 'Saved') => {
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
    notify(ok ? `${label} saved` : 'Saved');
  };

  const handleClearFeedCache = () => {
    try {
      localStorage.removeItem(`seenly_algo_memory_${userId}`);
      window.dispatchEvent(new CustomEvent('algorithmMemoryUpdated', { detail: { userId, data: { seenPosts: [], affinities: {} } } }));
      notify('Feed history cleared');
    } catch (e) {}
  };

  const avatarSrc = displayProfile?.avatar_url && !/(ui-avatars|placeholder)/i.test(displayProfile.avatar_url)
    ? displayProfile.avatar_url
    : generateOfflineAvatar(displayProfile?.name || username || 'U');

  const sectionTitles = {
    account: 'Account',
    privacy: 'Privacy & security',
    notifications: 'Notifications',
    playback: 'Playback & feed',
    archive: 'Archive'
  };

  const menuRows = [
    {
      id: 'account',
      label: 'Account',
      value: localSettings.language === 'hi' ? 'हिन्दी' : 'English',
      icon: User
    },
    {
      id: 'privacy',
      label: 'Privacy & security',
      value: localSettings.privacy_mode === 'private' ? 'Private' : localSettings.privacy_mode === 'followers' ? 'Followers' : 'Public',
      icon: Shield
    },
    {
      id: 'notifications',
      label: 'Notifications',
      value: (localSettings.notifications_enabled ?? true) ? 'On' : 'Off',
      icon: Bell
    },
    {
      id: 'playback',
      label: 'Playback & feed',
      value: localSettings.high_quality_media ? 'HD' : 'Standard',
      icon: PlayCircle
    },
    {
      id: 'archive',
      label: 'Archive',
      value: `${archivedPosts.length}`,
      icon: Archive
    }
  ];

  const Toggle = ({ checked, disabled, onClick }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer shrink-0 overflow-hidden ${
        checked ? 'bg-[#3A125E]' : 'bg-[#2B2315]/20'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="fixed inset-0 z-[998] bg-[#FAF7EE] text-[#2B2315] flex flex-col animate-in fade-in duration-150">
      {/* Clean Editorial Header */}
      <header className="px-4 h-14 border-b border-[#2B2315]/10 bg-[#FAF7EE] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => (activeSection ? setActiveSection(null) : onClose())}
            className="w-8 h-8 -ml-1 rounded-full hover:bg-[#2B2315]/5 flex items-center justify-center text-[#2B2315] transition-colors cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft size={19} strokeWidth={2} />
          </button>
          <h1 className="text-[16px] font-bold tracking-tight text-[#2B2315]">
            {activeSection ? sectionTitles[activeSection] : 'Settings'}
          </h1>
        </div>
        {toast && (
          <span className="text-xs font-semibold text-[#3A125E] flex items-center gap-1 animate-in fade-in duration-150">
            <Check size={13} strokeWidth={2.5} /> {toast}
          </span>
        )}
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto max-w-lg w-full mx-auto px-4 py-5 pb-24">
        {/* ROOT VERTICAL LIST */}
        {!activeSection && (
          <div className="space-y-6">
            {/* Profile Row */}
            <button
              type="button"
              onClick={() => {
                if (onOpenEditProfile) {
                  onClose();
                  onOpenEditProfile();
                } else {
                  setActiveSection('account');
                }
              }}
              className="w-full flex items-center justify-between gap-3 py-2 text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={avatarSrc}
                  alt={username}
                  className="w-12 h-12 rounded-full object-cover border border-[#2B2315]/15 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-[#2B2315] truncate">
                    {displayProfile?.name || username}
                  </p>
                  <p className="text-[13px] text-[#2B2315]/60 truncate">
                    @{username} • Edit profile
                  </p>
                </div>
              </div>
              <ChevronRight size={18} strokeWidth={1.75} className="text-[#2B2315]/40 group-hover:text-[#2B2315] transition-colors shrink-0" />
            </button>

            {/* Clean Hairline List */}
            <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.07] overflow-hidden">
              {menuRows.map((row) => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setActiveSection(row.id)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF7EE]/60 active:bg-[#2B2315]/[0.04] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Icon size={19} strokeWidth={1.75} className="text-[#2B2315]/75 shrink-0" />
                      <span className="text-[14.5px] font-semibold text-[#2B2315]">{row.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[13px] text-[#2B2315]/50 font-medium">{row.value}</span>
                      <ChevronRight size={17} strokeWidth={1.75} className="text-[#2B2315]/35" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Log Out */}
            {onLogout && (
              <div className="bg-white rounded-2xl border border-[#2B2315]/10 overflow-hidden">
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full px-4 py-3.5 flex items-center gap-3.5 text-red-600 hover:bg-red-50/60 active:bg-red-50 transition-colors text-left cursor-pointer"
                >
                  <LogOut size={18} strokeWidth={1.75} />
                  <span className="text-[14.5px] font-semibold">Log out</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 1. ACCOUNT */}
        {activeSection === 'account' && (
          <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.07] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEditProfile && onOpenEditProfile();
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#FAF7EE]/60 transition-colors text-left cursor-pointer"
            >
              <div>
                <p className="text-[14px] font-semibold text-[#2B2315]">Personal details & username</p>
                <p className="text-[12px] text-[#2B2315]/55">@{username}</p>
              </div>
              <ChevronRight size={17} strokeWidth={1.75} className="text-[#2B2315]/35" />
            </button>

            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[#2B2315]">Interests</p>
                <p className="text-[12px] text-[#2B2315]/55 truncate">
                  {Array.isArray(displayProfile?.tags) && displayProfile.tags.length > 0
                    ? displayProfile.tags.join(', ')
                    : 'None selected'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEditProfile && onOpenEditProfile();
                }}
                className="text-[13px] font-semibold text-[#3A125E] shrink-0 cursor-pointer"
              >
                Edit
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPickerSheet({
                key: 'language',
                title: 'App language',
                value: localSettings.language || 'en',
                options: [
                  { value: 'en', label: 'English', desc: 'Default interface language' },
                  { value: 'hi', label: 'Hindi (हिन्दी)', desc: 'हिन्दी भाषा इंटरफ़ेस' }
                ]
              })}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#FAF7EE]/60 transition-colors text-left cursor-pointer"
            >
              <p className="text-[14px] font-semibold text-[#2B2315]">Language</p>
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] font-semibold text-[#3A125E]">
                  {localSettings.language === 'hi' ? 'Hindi (हिन्दी)' : 'English'}
                </span>
                <ChevronRight size={16} strokeWidth={1.75} className="text-[#2B2315]/35" />
              </div>
            </button>
          </div>
        )}

        {/* 2. PRIVACY & SECURITY */}
        {activeSection === 'privacy' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.07] overflow-hidden">
              <button
                type="button"
                onClick={() => setPickerSheet({
                  key: 'privacy_mode',
                  title: 'Account visibility',
                  value: localSettings.privacy_mode || 'public',
                  options: [
                    { value: 'public', label: 'Public', desc: 'Anyone on Seenly can view your posts and clips' },
                    { value: 'followers', label: 'Followers', desc: 'Only people who follow you can view' },
                    { value: 'private', label: 'Private', desc: 'Only you can view your profile content' }
                  ]
                })}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#FAF7EE]/60 transition-colors text-left cursor-pointer"
              >
                <div>
                  <p className="text-[14px] font-semibold text-[#2B2315]">Account visibility</p>
                  <p className="text-[12px] text-[#2B2315]/55">Who can view your posts and clips</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[13px] font-semibold text-[#3A125E] capitalize">
                    {localSettings.privacy_mode || 'public'}
                  </span>
                  <ChevronRight size={16} strokeWidth={1.75} className="text-[#2B2315]/35" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPickerSheet({
                  key: 'allow_messages_from',
                  title: 'Direct messages',
                  value: localSettings.allow_messages_from || 'everyone',
                  options: [
                    { value: 'everyone', label: 'Everyone', desc: 'Anyone can send you encrypted messages' },
                    { value: 'following', label: 'Following', desc: 'Only people you follow can message you' },
                    { value: 'nobody', label: 'Nobody', desc: 'Turn off incoming direct messages' }
                  ]
                })}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#FAF7EE]/60 transition-colors text-left cursor-pointer"
              >
                <div>
                  <p className="text-[14px] font-semibold text-[#2B2315]">Direct messages</p>
                  <p className="text-[12px] text-[#2B2315]/55">Who can message you</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[13px] font-semibold text-[#3A125E] capitalize">
                    {localSettings.allow_messages_from || 'everyone'}
                  </span>
                  <ChevronRight size={16} strokeWidth={1.75} className="text-[#2B2315]/35" />
                </div>
              </button>

              <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-semibold text-[#2B2315]">Activity status</p>
                  <p className="text-[12px] text-[#2B2315]/55">Show when you were recently active</p>
                </div>
                <Toggle
                  checked={localSettings.show_activity_status ?? true}
                  disabled={savingKey === 'show_activity_status'}
                  onClick={() => updateSetting('show_activity_status', !(localSettings.show_activity_status ?? true), 'Activity status')}
                />
              </div>
            </div>

            <div>
              <p className="px-1 mb-2 text-[12px] font-semibold text-[#2B2315]/55">Privacy policy, E2EE & legal</p>
              <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.07] overflow-hidden">
                {[
                  { tab: 'privacy', title: 'Privacy Policy', desc: 'How Seenly collects, encrypts & protects your data' },
                  { tab: 'e2ee', title: 'End-to-End Encryption (E2EE)', desc: 'WebCrypto ECDH P-256 + AES-GCM-256 charter' },
                  { tab: 'terms', title: 'Terms & Conditions', desc: 'Community rules, GPL-3.0 client & usage terms' },
                  { tab: 'security', title: 'Security & Data Export', desc: 'Vulnerability disclosure & download your data' },
                  { tab: 'architecture', title: 'Platform Architecture', desc: 'Cloudflare Pages, Supabase & R2 infrastructure' }
                ].map((doc) => (
                  <button
                    key={doc.tab}
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('openSeenlyDocs', { detail: doc.tab }))}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#FAF7EE]/60 transition-colors text-left cursor-pointer"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-[14px] font-semibold text-[#2B2315]">{doc.title}</p>
                      <p className="text-[12px] text-[#2B2315]/55 truncate">{doc.desc}</p>
                    </div>
                    <ChevronRight size={16} strokeWidth={1.75} className="text-[#2B2315]/35 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="px-1 mb-2 text-[12px] font-semibold text-[#2B2315]/55">Where you're logged in</p>
              <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.07] overflow-hidden">
                {(ipHistory.length > 0 ? ipHistory : loginRecords).slice(0, 6).map((item, idx) => (
                  <div key={item.id || idx} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Smartphone size={17} strokeWidth={1.75} className="text-[#2B2315]/60 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[#2B2315] truncate">
                          {item.device || item.device_info || 'Web Browser'}
                        </p>
                        <p className="text-[11.5px] text-[#2B2315]/55 truncate">
                          {item.ip_address || 'Active session'}
                          {item.city || item.country ? ` · ${[item.city, item.country].filter(Boolean).join(', ')}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-[#2B2315]/45 shrink-0">
                      {new Date(item.timestamp || item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
                {ipHistory.length === 0 && loginRecords.length === 0 && (
                  <p className="px-4 py-3 text-[13px] text-[#2B2315]/55">This device is active now.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. NOTIFICATIONS */}
        {activeSection === 'notifications' && (
          <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.07] overflow-hidden">
            {[
              { key: 'notifications_enabled', label: 'Push notifications', desc: 'Alerts on this device' },
              { key: 'notify_likes_comments', label: 'Likes & comments', desc: 'Activity on your posts and clips' },
              { key: 'notify_messages', label: 'Messages', desc: 'New direct messages' },
              { key: 'notify_trending', label: 'Trending clips', desc: 'Highlights matching your interests' }
            ].map(item => {
              const enabled = localSettings[item.key] ?? true;
              return (
                <div key={item.key} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[14px] font-semibold text-[#2B2315]">{item.label}</p>
                    <p className="text-[12px] text-[#2B2315]/55">{item.desc}</p>
                  </div>
                  <Toggle
                    checked={enabled}
                    disabled={savingKey === item.key}
                    onClick={() => updateSetting(item.key, !enabled, item.label)}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* 4. PLAYBACK & FEED */}
        {activeSection === 'playback' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.07] overflow-hidden">
              {[
                { key: 'auto_play_reels', label: 'Auto-play clips', desc: 'Play videos automatically on scroll' },
                { key: 'high_quality_media', label: 'HD media quality', desc: 'Stream in full resolution' },
                { key: 'data_saver', label: 'Data saver', desc: 'Use less data on mobile networks' },
                { key: 'save_watch_history', label: 'Personalized feed', desc: 'Rank feed using your interests' }
              ].map(item => {
                const enabled = Boolean(localSettings[item.key]);
                return (
                  <div key={item.key} className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[14px] font-semibold text-[#2B2315]">{item.label}</p>
                      <p className="text-[12px] text-[#2B2315]/55">{item.desc}</p>
                    </div>
                    <Toggle
                      checked={enabled}
                      disabled={savingKey === item.key}
                      onClick={() => updateSetting(item.key, !enabled, item.label)}
                    />
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl border border-[#2B2315]/10 overflow-hidden">
              <button
                type="button"
                onClick={handleClearFeedCache}
                className="w-full px-4 py-3.5 flex items-center gap-3 text-[#3A125E] hover:bg-[#FAF7EE]/60 transition-colors text-left cursor-pointer"
              >
                <Trash2 size={17} strokeWidth={1.75} />
                <span className="text-[14px] font-semibold">Reset feed recommendation history</span>
              </button>
            </div>
          </div>
        )}

        {/* 5. ARCHIVE */}
        {activeSection === 'archive' && (
          <div className="space-y-3">
            {archivedPosts.length > 0 ? (
              <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.07] overflow-hidden">
                {archivedPosts.map((post, i) => (
                  <div key={post.id || post.post_id || i} className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-[#2B2315] line-clamp-2">
                        {post.content || post.excerpt || post.caption || 'Archived post'}
                      </p>
                      <p className="text-[11px] text-[#2B2315]/50 mt-0.5">
                        Archived · {new Date(post.created_at || Date.now()).toLocaleDateString()}
                      </p>
                    </div>
                    {onRestorePost && (
                      <button
                        type="button"
                        onClick={() => onRestorePost(post.id || post.post_id)}
                        className="px-3 py-1.5 rounded-xl bg-[#3A125E] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer hover:opacity-90"
                      >
                        <RotateCw size={12} /> Restore
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#2B2315]/10 p-8 text-center">
                <Archive size={26} strokeWidth={1.5} className="mx-auto text-[#2B2315]/30 mb-2" />
                <p className="text-[14px] font-semibold text-[#2B2315]">No archived posts</p>
                <p className="text-[12px] text-[#2B2315]/55 mt-1">
                  Posts you archive will be stored safely here in your account.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bespoke Seenly Option Picker Sheet (Replaces raw black browser <select>) */}
      {pickerSheet && (
        <div
          className="fixed inset-0 z-[9999] bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4 animate-in fade-in duration-150"
          onClick={() => setPickerSheet(null)}
        >
          <div
            className="w-full sm:max-w-sm bg-[#FAF7EE] rounded-t-[26px] sm:rounded-[24px] border border-[#2B2315]/10 shadow-2xl overflow-hidden animate-in slide-in-from-bottom-5 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5">
              <div className="w-9 h-1 rounded-full bg-[#2B2315]/15" />
            </div>
            <div className="px-5 py-3.5 border-b border-[#2B2315]/10 flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#2B2315]">{pickerSheet.title}</h3>
              <button
                type="button"
                onClick={() => setPickerSheet(null)}
                className="text-xs font-semibold text-[#2B2315]/60 hover:text-[#2B2315] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="bg-white rounded-2xl border border-[#2B2315]/10 divide-y divide-[#2B2315]/[0.06] overflow-hidden">
                {pickerSheet.options.map(opt => {
                  const selected = pickerSheet.value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        updateSetting(pickerSheet.key, opt.value, pickerSheet.title);
                        setPickerSheet(null);
                      }}
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF7EE]/60 transition-colors text-left cursor-pointer"
                    >
                      <div>
                        <p className={`text-[14px] font-semibold ${selected ? 'text-[#3A125E]' : 'text-[#2B2315]'}`}>
                          {opt.label}
                        </p>
                        {opt.desc && <p className="text-[11.5px] text-[#2B2315]/55 mt-0.5">{opt.desc}</p>}
                      </div>
                      {selected && <Check size={17} strokeWidth={2.5} className="text-[#3A125E] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
