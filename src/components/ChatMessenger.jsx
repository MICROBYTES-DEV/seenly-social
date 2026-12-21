/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Send, Paperclip, Smile, Search, MoreVertical, Phone, Video, 
  Check, CheckCheck, ArrowLeft, Mic, Menu, Lock, Unlock, Plus, Camera,
  Play, Pause, Square, Trash2, Image as ImageIcon, Film, X, ExternalLink,
  Copy, Edit3, ShieldCheck, RefreshCw, AlertTriangle,
  Pin, BadgeCheck, Download, FileText
} from 'lucide-react';
import GlobalEmojiPicker from './GlobalEmojiPicker';
import { generateKeyPair, exportPublicKey, importPublicKey, deriveSharedSecret, encryptMessage, decryptMessage } from './cryptoHelper';
import { generateOfflineAvatar } from './demoData';
import './WebRTCVideoCall.js';
import { supabase } from '../supabase';
import { uploadMediaToAppwrite } from '../utils/appwriteClient';

// Helper to resolve media URLs
const resolveMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('http') || url.startsWith('blob:') || url.startsWith('data:')) return url;
  const API_URL = import.meta.env.VITE_GO_API_URL || import.meta.env.VITE_API_URL || 'https://seenly-go-engine.onrender.com';
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

// Helper to format last message snippet in chat list
const formatLastMessageSnippet = (content) => {
  if (!content || typeof content !== 'string') return 'No messages yet';
  if (content.startsWith('[VOICE_NOTE:')) return '🎙️ Voice message';
  if (content.startsWith('[IMAGE:')) return '📷 Photo';
  if (content.startsWith('[SHARED_POST:')) {
    try {
      const data = JSON.parse(content.slice(13, -1));
      return data.is_reel ? '🎬 Shared a Clip' : '📸 Shared a Post';
    } catch (e) {
      return '🎬 Shared content';
    }
  }
  return content.length > 35 ? content.slice(0, 35) + '...' : content;
};


// ── In-Chat Audio Voice Note Player ──────────────────────────────────────────
const AudioVoiceNote = React.memo(({ audioUrl, duration = 0, isMe = false }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(duration || 0);
  const audioRef = useRef(null);

  useEffect(() => {
    const audio = new Audio(resolveMediaUrl(audioUrl));
    audioRef.current = audio;

    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setTotalDuration(Math.round(audio.duration));
      }
    };

    const onTimeUpdate = () => {
      setCurrentTime(Math.round(audio.currentTime));
    };

    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
    };
  }, [audioUrl]);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(e => console.error("Audio playback error:", e));
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPct = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div className={`flex items-center gap-3 py-1 px-1 rounded-2xl min-w-[200px] max-w-[260px] ${
      isMe ? 'text-white' : 'text-gray-800'
    }`}>
      <button 
        type="button"
        onClick={togglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-md transition-transform active:scale-95 ${
          isMe 
            ? 'bg-white text-indigo-600 hover:bg-white/90' 
            : 'bg-indigo-500 text-white hover:bg-indigo-600'
        }`}
      >
        {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
      </button>

      <div className="flex-1 flex flex-col gap-1">
        {/* Animated Waveform Visualizer Bar */}
        <div 
          className="relative w-full h-3 flex items-center gap-0.5 cursor-pointer" 
          onClick={(e) => {
            if (!audioRef.current || !totalDuration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const clickPos = (e.clientX - rect.left) / rect.width;
            audioRef.current.currentTime = clickPos * totalDuration;
            setCurrentTime(Math.round(clickPos * totalDuration));
          }}
        >
          {Array.from({ length: 20 }).map((_, i) => {
            const barHeight = Math.sin(i * 0.8) * 5 + 8;
            const barPct = (i / 20) * 100;
            const isFilled = barPct <= progressPct;
            return (
              <div 
                key={i} 
                className={`flex-1 rounded-full transition-all duration-150 ${
                  isMe 
                    ? (isFilled ? 'bg-white' : 'bg-white/40') 
                    : (isFilled ? 'bg-indigo-500' : 'bg-gray-300')
                }`}
                style={{ 
                  height: `${barHeight}px`,
                  transform: isPlaying && isFilled ? 'scaleY(1.2)' : 'scaleY(1)'
                }}
              />
            );
          })}
        </div>

        <div className="flex justify-between items-center text-[10px] font-mono font-semibold opacity-85">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(totalDuration)}</span>
        </div>
      </div>
    </div>
  );
});

// ── Luxury Shared Post / Clip Card Preview ───────────────────────────────────
const SharedPostCard = React.memo(({ postData, isMe = false, onSendReaction }) => {
  if (!postData) return null;
  const { id, title, caption, cover_image_url, video_url, creator_name, creator_handle, is_reel, duration } = postData;
  const [imgError, setImgError] = useState(false);
  const [reactedEmoji, setReactedEmoji] = useState(null);

  const handleOpenContent = () => {
    if (is_reel) {
      window.dispatchEvent(new CustomEvent('open-reel-viewer', { detail: { id, reel: postData } }));
    } else {
      window.dispatchEvent(new CustomEvent('open-thread-post', { detail: postData }));
    }
  };

  const handleQuickReact = (emoji, e) => {
    e.stopPropagation();
    setReactedEmoji(emoji);
    if (navigator.vibrate) navigator.vibrate(30);
    if (onSendReaction) onSendReaction(emoji);
  };

  return (
    <div 
      onClick={handleOpenContent}
      className={`flex flex-col rounded-[22px] overflow-hidden border shadow-lg max-w-[260px] my-1.5 cursor-pointer transition-all duration-300 hover:scale-[1.02] active:scale-[0.99] ${
        isMe 
          ? 'bg-gradient-to-b from-indigo-950/80 to-purple-950/90 border-indigo-400/30 text-white shadow-indigo-950/50' 
          : 'bg-gradient-to-b from-[#180e29] to-[#0c0517] border-purple-500/25 text-white shadow-black/40'
      }`}
    >
      {/* Visual Media Showcase Frame */}
      <div className="w-full aspect-[4/3] bg-slate-950 overflow-hidden relative group">
        {cover_image_url && !imgError && !cover_image_url.endsWith('.mp4') ? (
          <img 
            src={resolveMediaUrl(cover_image_url)} 
            alt="Shared Content" 
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
          />
        ) : video_url ? (
          <video 
            src={`${resolveMediaUrl(video_url)}#t=0.1`} 
            preload="metadata" 
            muted 
            playsInline 
            className="w-full h-full object-cover pointer-events-none transition-transform duration-500 group-hover:scale-105" 
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-tr from-purple-950 via-indigo-900 to-pink-950 flex items-center justify-center">
            <span className="text-3xl animate-bounce">🎬</span>
          </div>
        )}

        {/* Floating Badges */}
        <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1.5 border border-white/20 shadow-md">
          {is_reel ? (
            <>
              <img src="/clips-icon.png" alt="Clip" className="w-3 h-3 object-contain" />
              <span>Clip • {duration || 15}s</span>
            </>
          ) : (
            <>
              <ImageIcon size={11} className="text-pink-400" />
              <span>Post</span>
            </>
          )}
        </div>

        {/* Center Glowing Play Overlay */}
        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
          <div className="w-11 h-11 rounded-full bg-white/25 backdrop-blur-md border border-white/50 flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.4)] group-hover:scale-110 transition-transform">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="white" className="ml-0.5 drop-shadow-md">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>

        {/* Bottom Dark Gradient Shadow */}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
      </div>

      {/* Info & Metadata */}
      <div className="px-3.5 pt-2.5 pb-2 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-black text-white/95 truncate">
            @{creator_handle || creator_name || 'dancer'}
          </span>
          <span className="text-[9px] font-bold text-indigo-300 uppercase tracking-wider bg-indigo-500/20 px-1.5 py-0.5 rounded border border-indigo-400/25">
            Seenly
          </span>
        </div>

        {(title || caption) && (
          <p className="text-[10px] leading-snug line-clamp-2 text-white/80 font-medium">
            {title || caption}
          </p>
        )}

        {/* 1-Tap Quick Emoji Reactions Bar */}
        <div className="flex items-center justify-between pt-1.5 border-t border-white/10 my-0.5">
          <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-wider">React</span>
          <div className="flex items-center gap-1">
            {['🔥', '❤️', '👏', '😂', '⚡'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={(e) => handleQuickReact(emoji, e)}
                className={`text-xs p-1 rounded-lg transition-transform hover:scale-125 active:scale-95 ${
                  reactedEmoji === emoji ? 'bg-white/20 scale-110 ring-1 ring-white/40' : 'hover:bg-white/10'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* Watch on Clips Action Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleOpenContent();
          }}
          className="mt-1 py-2 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-95 text-white shadow-md active:scale-95 cursor-pointer"
        >
          <span>▶ Watch on {is_reel ? 'Clips Feed' : 'Feed'}</span>
          <ExternalLink size={11} className="shrink-0" />
        </button>
      </div>
    </div>
  );
});

// ── Message Content Parser ────────────────────────────────────────────────────
const parseMessageContent = (content) => {
  if (!content || typeof content !== 'string') return { type: 'text', text: '' };

  if (content.startsWith('[VOICE_NOTE:') && content.endsWith(']')) {
    const inner = content.slice(12, -1);
    const [audioUrl, duration] = inner.split('|');
    return { type: 'audio', audioUrl, duration: parseInt(duration, 10) || 0 };
  }

  if (content.startsWith('[IMAGE:') && content.endsWith(']')) {
    const imageUrl = content.slice(7, -1);
    return { type: 'image', imageUrl };
  }

  if (content.startsWith('[SHARED_POST:') && content.endsWith(']')) {
    try {
      const postData = JSON.parse(content.slice(13, -1));
      return { type: 'post', postData };
    } catch (e) {
      return { type: 'text', text: content };
    }
  }

  return { type: 'text', text: content };
};

// ── Message List Component ───────────────────────────────────────────────────
const MessageList = React.memo(({ 
  messages, 
  activeContextMenu, 
  setActiveContextMenu, 
  setEditingMessageId, 
  setMessageText, 
  handleDeleteMessage, 
  chatEndRef,
  onImageClick 
}) => {
  return (
    <div 
      className="flex-1 overflow-y-auto px-4 py-6 space-y-4 custom-scrollbar bg-transparent relative z-10 overscroll-contain"
      onClick={() => { if (activeContextMenu) setActiveContextMenu(null); }}
    >
      {/* Invisible Fullscreen Backdrop to dismiss context menu on touch/tap outside */}
      {activeContextMenu && (
        <div 
          className="fixed inset-0 z-30 bg-transparent"
          onClick={(e) => {
            e.stopPropagation();
            setActiveContextMenu(null);
          }}
        />
      )}

      {messages.map((msg, idx) => {
        const isMe = msg.sender === 'me';
        const parsed = parseMessageContent(msg.text);

        // ── STANDALONE LUXURY POST / CLIP CARD (No outer redundant bubble) ──
        if (parsed.type === 'post') {
          return (
            <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-1 duration-150 relative`}>
              <div className="relative group select-none max-w-[275px]">
                {isMe && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveContextMenu(activeContextMenu === msg.id ? null : msg.id);
                    }}
                    className="absolute -left-7 top-3 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600 transition-all p-1 z-30 cursor-pointer"
                  >
                    <MoreVertical size={16} />
                  </button>
                )}

                {/* Context Menu for Shared Card */}
                {activeContextMenu === msg.id && (
                  <div 
                    className={`absolute ${isMe ? '-left-32' : 'right-0'} top-8 bg-white shadow-2xl rounded-2xl border border-gray-100 py-1.5 z-50 text-gray-700 w-36 animate-in fade-in zoom-in-95 duration-100`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button 
                      className="w-full text-left px-3.5 py-2 text-xs font-bold text-red-500 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                      onClick={() => {
                        handleDeleteMessage(msg.id, isMe);
                        setActiveContextMenu(null);
                      }}
                    >
                      <Trash2 size={13} />
                      <span>{isMe ? 'Delete Permanently' : 'Delete for me'}</span>
                    </button>
                  </div>
                )}

                {/* Clean Standalone Card */}
                <SharedPostCard 
                  postData={parsed.postData} 
                  isMe={isMe} 
                />

                {/* Subtle Card Footer Status */}
                <div className="text-[10px] px-1 flex items-center gap-1.5 justify-end text-gray-500 font-medium">
                  <span>{msg.time}</span>
                  {isMe && (
                    <span>
                      {msg.status === 'sending' && <div className="w-2.5 h-2.5 rounded-full border border-indigo-500 border-t-transparent animate-spin" />}
                      {msg.status === 'sent' && <Check size={12} className="text-indigo-400" />}
                      {msg.status === 'delivered' && <CheckCheck size={12} className="text-indigo-400" />}
                      {msg.status === 'read' && <CheckCheck size={12} className="text-blue-500 font-bold" />}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        }

        // ── STANDARD MESSAGE BUBBLE FOR TEXT, AUDIO, IMAGE ──
        return (
          <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-1 duration-150`}>
            <div 
              onClick={(e) => {
                e.stopPropagation();
                setActiveContextMenu(activeContextMenu === msg.id ? null : msg.id);
              }} 
              className={`max-w-[75%] rounded-[24px] px-4 py-3 relative group cursor-pointer select-text ${
                isMe 
                  ? 'bg-indigo-500 text-white rounded-tr-sm shadow-[0_8px_15px_rgba(99,102,241,0.25)]' 
                  : 'bg-white text-gray-700 rounded-tl-sm shadow-[5px_5px_15px_rgba(0,0,0,0.05),-5px_-5px_15px_rgba(255,255,255,0.8)]'
              }`}
            >
              {isMe && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveContextMenu(activeContextMenu === msg.id ? null : msg.id);
                  }}
                  className="absolute -left-6 top-2 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600 transition-all p-1"
                >
                  <MoreVertical size={16} />
                </button>
              )}
              
              {activeContextMenu === msg.id && (
                <div 
                  className={`absolute ${isMe ? '-left-32' : '-right-32'} top-6 bg-white shadow-2xl rounded-2xl border border-gray-100 py-1.5 z-50 text-gray-700 w-32 animate-in fade-in zoom-in-95 duration-100`}
                  onClick={(e) => e.stopPropagation()}
                >
                  {parsed.type === 'text' && isMe && (
                    <button 
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-gray-50 hover:text-indigo-600 flex items-center gap-2 transition-colors cursor-pointer"
                      onClick={() => {
                        setEditingMessageId(msg.id);
                        setMessageText(parsed.text);
                        setActiveContextMenu(null);
                      }}
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>
                  )}
                  <button 
                    className="w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-gray-50 hover:text-indigo-600 flex items-center gap-2 transition-colors cursor-pointer"
                    onClick={() => {
                      navigator.clipboard?.writeText(parsed.text || '');
                      setActiveContextMenu(null);
                    }}
                  >
                    <Copy size={13} />
                    <span>Copy</span>
                  </button>
                  <button 
                    className="w-full text-left px-3.5 py-2 text-xs font-bold text-red-500 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                    onClick={() => {
                      handleDeleteMessage(msg.id, isMe);
                      setActiveContextMenu(null);
                    }}
                  >
                    <Trash2 size={13} />
                    <span>{isMe ? 'Delete Permanently' : 'Delete for me'}</span>
                  </button>
                </div>
              )}
              
              {/* Plain Text Message */}
              {parsed.type === 'text' && (
                <p className="text-[14.5px] leading-relaxed font-medium whitespace-pre-wrap break-words">{parsed.text}</p>
              )}

              {/* Audio Voice Note Message */}
              {parsed.type === 'audio' && (
                <AudioVoiceNote 
                  audioUrl={parsed.audioUrl} 
                  duration={parsed.duration} 
                  isMe={isMe} 
                />
              )}

              {/* Image Message */}
              {parsed.type === 'image' && (
                <div className="rounded-xl overflow-hidden my-1 cursor-pointer max-w-[240px]" onClick={() => onImageClick && onImageClick(parsed.imageUrl)}>
                  <img 
                    src={resolveMediaUrl(parsed.imageUrl)} 
                    alt="Chat Attachment" 
                    loading="lazy"
                    className="w-full h-auto max-h-[260px] object-cover hover:scale-102 transition-transform duration-200" 
                  />
                </div>
              )}
              
              <div className={`text-[10px] mt-1 flex items-center gap-1 justify-end ${isMe ? 'text-indigo-100' : 'text-gray-400'}`}>
                <span>{msg.time}</span>
                {isMe && (
                  <span>
                    {msg.status === 'sending' && <div className="w-2.5 h-2.5 rounded-full border border-indigo-200 border-t-transparent animate-spin" />}
                    {msg.status === 'sent' && <Check size={12} className="text-indigo-200" />}
                    {msg.status === 'delivered' && <CheckCheck size={12} className="text-indigo-200" />}
                    {msg.status === 'read' && <CheckCheck size={12} className="text-blue-300 font-bold" />}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={chatEndRef}></div>
    </div>
  );
}, (prevProps, nextProps) => {
  return prevProps.messages === nextProps.messages && prevProps.activeContextMenu === nextProps.activeContextMenu;
});

// ── Seenly Assistant (official pinned chat) ──────────────────────────────────
// Pinned at the top of the Messages list only. Ask for any previous year
// question paper in plain words; the assistant replies in the user's own
// language with paper cards (View / Download) and suggestion chips.
const SEENLY_ASSISTANT_API = 'https://seenly-app-api.vipno1official.workers.dev/assistant';
const ASSISTANT_DEFAULT_SUGGESTIONS = ['Hindi Natak Sem 3 2025', 'GE Python Sem 1 PYQ', 'SEC Sem 3 paper'];
const ASSISTANT_WELCOME = {
  id: 'assistant-welcome',
  role: 'assistant',
  text: 'Hello, I am Seenly Assistant, the official Seenly account. Tell me the subject, semester and year, and I will find the previous year question paper for you.',
  papers: [],
  suggestions: ASSISTANT_DEFAULT_SUGGESTIONS,
};

const assistantAuthHeaders = (token) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

// History rows may arrive in a few shapes; normalise defensively and ignore
// anything unrecognised (the endpoint may not exist yet for every account).
const normaliseAssistantHistory = (data) => {
  const rows = Array.isArray(data) ? data : (data?.history || data?.messages || data?.items || []);
  if (!Array.isArray(rows)) return [];
  return rows.map((row, i) => {
    const role = (row?.role === 'user' || row?.sender === 'user' || row?.sender === 'me') ? 'user' : 'assistant';
    return {
      id: row?.id || `assistant-history-${i}`,
      role,
      text: String(row?.text || row?.message || row?.content || row?.reply || ''),
      papers: Array.isArray(row?.papers) ? row.papers : [],
      suggestions: Array.isArray(row?.suggestions) ? row.suggestions : [],
    };
  }).filter(m => m.text || m.papers.length);
};

const AssistantPaperCard = React.memo(({ paper }) => {
  if (!paper) return null;
  const meta = [
    paper.subject,
    paper.course,
    paper.dept,
    paper.semester ? `Sem ${paper.semester}` : null,
    paper.year || null,
    paper.upc ? `UPC ${paper.upc}` : null,
    paper.sr ? `Sr ${paper.sr}` : null,
  ].filter(Boolean).join(' • ');
  const viewUrl = paper.url || paper.download_url;
  const downloadUrl = paper.download_url || paper.url;
  return (
    <div className="mt-2 rounded-[20px] bg-white border border-indigo-100 shadow-sm p-3.5 max-w-[300px]">
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
          <FileText size={17} className="text-indigo-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12.5px] font-bold text-gray-800 leading-snug">{paper.title || paper.subject || 'Previous Year Question Paper'}</p>
          {meta && <p className="text-[10.5px] font-medium text-gray-500 leading-snug mt-0.5">{meta}</p>}
        </div>
      </div>
      {(viewUrl || downloadUrl) && (
        <div className="flex gap-2 mt-3">
          {viewUrl && (
            <a
              href={viewUrl}
              target="_blank"
              rel="noreferrer"
              className="flex-1 py-2 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <FileText size={13} />
              <span>View Paper</span>
            </a>
          )}
          {downloadUrl && (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noreferrer"
              download
              className="flex-1 py-2 px-3 rounded-xl bg-[#E8EBF2] shadow-[3px_3px_8px_#d1d4d9,_-3px_-3px_8px_#ffffff] text-gray-700 hover:text-indigo-600 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <Download size={13} />
              <span>Download</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
});

const SeenlyAssistantThread = ({ token, onBack, onClose }) => {
  const [assistantMessages, setAssistantMessages] = useState([ASSISTANT_WELCOME]);
  const [assistantInput, setAssistantInput] = useState('');
  const [isAssistantTyping, setIsAssistantTyping] = useState(false);
  const assistantEndRef = useRef(null);
  const assistantInputRef = useRef(null);
  const historyTriedRef = useRef(false);

  useEffect(() => {
    assistantEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [assistantMessages, isAssistantTyping]);

  // On open, signed-in users get their earlier assistant conversation back.
  // Guests (and any history failure) simply start from the welcome message.
  useEffect(() => {
    if (!token || historyTriedRef.current) return;
    historyTriedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${SEENLY_ASSISTANT_API}/history`, {
          method: 'GET',
          headers: assistantAuthHeaders(token),
        });
        if (!res.ok) return;
        const history = normaliseAssistantHistory(await res.json().catch(() => null));
        if (!cancelled && history.length) setAssistantMessages(history);
      } catch (e) {
        // History is best-effort; the chat itself works without it.
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  const sendAssistantMessage = useCallback(async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || isAssistantTyping) return;
    setAssistantInput('');
    setAssistantMessages(prev => [...prev, { id: `assistant-user-${Date.now()}`, role: 'user', text, papers: [], suggestions: [] }]);
    setIsAssistantTyping(true);
    try {
      const res = await fetch(`${SEENLY_ASSISTANT_API}/pyq-chat`, {
        method: 'POST',
        headers: assistantAuthHeaders(token),
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json().catch(() => null);
      const reply = data?.reply || 'Sorry, I could not complete that request. Please try again in a moment.';
      setAssistantMessages(prev => [...prev, {
        id: `assistant-reply-${Date.now()}`,
        role: 'assistant',
        text: reply,
        papers: Array.isArray(data?.papers) ? data.papers : [],
        suggestions: Array.isArray(data?.suggestions) && data.suggestions.length
          ? data.suggestions
          : ASSISTANT_DEFAULT_SUGGESTIONS,
      }]);
    } catch (e) {
      setAssistantMessages(prev => [...prev, {
        id: `assistant-error-${Date.now()}`,
        role: 'assistant',
        text: 'Sorry, the connection failed. Please check your internet connection and try again.',
        papers: [],
        suggestions: ASSISTANT_DEFAULT_SUGGESTIONS,
      }]);
    } finally {
      setIsAssistantTyping(false);
      assistantInputRef.current?.focus();
    }
  }, [token, isAssistantTyping]);

  const lastAssistantIndex = (() => {
    for (let i = assistantMessages.length - 1; i >= 0; i--) {
      if (assistantMessages[i].role === 'assistant') return i;
    }
    return -1;
  })();

  return (
    <div className="flex flex-col h-full w-full bg-[#E8EBF2] relative animate-in slide-in-from-right-2 duration-150">
      <div
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: `url('/custom-doodle.jpg')`,
          backgroundRepeat: 'repeat',
          backgroundSize: '450px',
          mixBlendMode: 'multiply'
        }}
      ></div>

      {/* Assistant Header */}
      <div className="px-4 py-3 bg-white/80 backdrop-blur-md border-b border-gray-200/50 shadow-xs flex items-center justify-between z-20 sticky top-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 rounded-full hover:bg-black/5 text-gray-600 active:scale-95 transition-all shrink-0 cursor-pointer"
            title="Back to Messages"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-teal-400 to-indigo-500 shadow-md shrink-0">
            <img src="/seenly-logo.png" alt="Seenly Assistant" className="w-full h-full rounded-full border-2 border-white object-cover bg-white" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[14px] font-bold text-gray-800 leading-tight flex items-center gap-1">
              Seenly Assistant
              <BadgeCheck size={15} className="text-indigo-500 shrink-0" />
            </span>
            <span className="text-[10.5px] font-medium leading-tight">
              {isAssistantTyping
                ? <span className="text-indigo-500 font-semibold">Typing...</span>
                : <span className="text-gray-500">Official account • Ask for any PYQ paper</span>}
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors p-1.5 active:scale-95 cursor-pointer"
          title="Close"
        >
          <X size={18} />
        </button>
      </div>

      {/* Assistant Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4 custom-scrollbar bg-transparent relative z-10 overscroll-contain">
        {assistantMessages.map((msg, idx) => {
          const isMe = msg.role === 'user';
          return (
            <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-1 duration-150`}>
              <div className={`max-w-[85%] sm:max-w-[75%] ${isMe ? '' : 'flex items-end gap-2'}`}>
                {!isMe && (
                  <img src="/seenly-logo.png" alt="Seenly Assistant" className="w-7 h-7 rounded-full object-cover border border-white shadow-xs shrink-0 bg-white" />
                )}
                <div>
                  <div className={`px-4 py-2.5 text-[13px] leading-relaxed font-medium shadow-sm whitespace-pre-wrap break-words ${
                    isMe
                      ? 'bg-indigo-500 text-white rounded-[20px] rounded-br-md'
                      : 'bg-white text-gray-800 rounded-[20px] rounded-bl-md'
                  }`}>
                    {msg.text}
                  </div>
                  {!isMe && (msg.papers || []).map((paper, paperIdx) => (
                    <AssistantPaperCard key={paper.id || paperIdx} paper={paper} />
                  ))}
                  {!isMe && idx === lastAssistantIndex && !isAssistantTyping && (msg.suggestions || []).length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {msg.suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => sendAssistantMessage(suggestion)}
                          className="px-3 py-1.5 rounded-full bg-white border border-indigo-200 text-indigo-600 text-[11px] font-bold shadow-xs hover:bg-indigo-50 transition-all active:scale-95 cursor-pointer"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isAssistantTyping && (
          <div className="flex justify-start animate-in fade-in duration-150">
            <div className="flex items-end gap-2">
              <img src="/seenly-logo.png" alt="Seenly Assistant" className="w-7 h-7 rounded-full object-cover border border-white shadow-xs shrink-0 bg-white" />
              <div className="px-4 py-3 bg-white rounded-[20px] rounded-bl-md shadow-sm flex items-center gap-1.5" aria-label="Seenly Assistant is typing">
                {[0, 1, 2].map(i => (
                  <span
                    key={i}
                    className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce"
                    style={{ animationDelay: `${i * 160}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={assistantEndRef}></div>
      </div>

      {/* Assistant Composer */}
      <div className="w-full shrink-0 p-3.5 bg-[#F8F9FB] border-t border-gray-200 z-20 relative">
        <form
          onSubmit={(e) => { e.preventDefault(); sendAssistantMessage(assistantInput); }}
          autoComplete="off"
          noValidate
          className="flex items-center gap-2.5"
        >
          <div
            className="flex-1 relative flex items-center h-11 rounded-full bg-[#E8EBF2] shadow-[inset_3px_3px_6px_#d1d4d9,_inset_-3px_-3px_6px_#ffffff] px-3.5 cursor-text"
            onClick={() => assistantInputRef.current?.focus()}
          >
            <input
              ref={assistantInputRef}
              value={assistantInput}
              onChange={(e) => setAssistantInput(e.target.value)}
              type="text"
              name="seenly_assistant_msg"
              id="seenly_assistant_msg"
              autoComplete="off"
              autoCapitalize="sentences"
              spellCheck={false}
              enterKeyHint="send"
              inputMode="text"
              maxLength={500}
              placeholder="Ask for a paper, e.g. Hindi Natak Sem 3 2025"
              className="w-full bg-transparent border-none focus:outline-none text-xs font-semibold text-gray-700 placeholder-gray-400 cursor-text"
            />
          </div>
          <button
            type="submit"
            disabled={!assistantInput.trim() || isAssistantTyping}
            className="w-11 h-11 rounded-full bg-indigo-500 flex items-center justify-center text-white shadow-[0_6px_12px_rgba(99,102,241,0.3)] hover:bg-indigo-600 transition-all shrink-0 active:scale-95 disabled:opacity-40 cursor-pointer"
            title="Send Message"
          >
            <Send size={16} className="ml-0.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

// ── Main Chat Messenger Component ────────────────────────────────────────────
export default function ChatMessenger({ 
  onClose, 
  adminData, 
  token = null,
  adminId = null,
  initialUser = null, 
  sharedPost = null, 
  onClearInitialUser 
}) {
  const authenticatedUserId = adminData?._id || adminData?.id || adminId || localStorage.getItem('adminId') || null;
  const authenticatedToken = token || localStorage.getItem('adminToken') || null;
  const isAuthenticated = Boolean(authenticatedUserId && authenticatedToken);
  const myUserId = useRef(authenticatedUserId);
  useEffect(() => {
    myUserId.current = authenticatedUserId;
  }, [authenticatedUserId]);

  const [activeChat, setActiveChat] = useState(null); 
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState({});
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [incomingCallerId, setIncomingCallerId] = useState(null);
  const [callType, setCallType] = useState('video');
  const [typingUsers, setTypingUsers] = useState({});
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [activeContextMenu, setActiveContextMenu] = useState(null);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [selectedChatForAction, setSelectedChatForAction] = useState(null);
  const longPressTimerRef = useRef(null);
  const isLongPressRef = useRef(false);
  const [previewImageModal, setPreviewImageModal] = useState(null);

  // Audio Voice Recording States
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);

  // Media Attachment Upload
  const mediaFileInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const messageInputRef = useRef(null);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  // Dynamic VisualViewport keyboard lock for instant zero-lag mobile keyboard response
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;

    const handleViewportChange = () => {
      const vv = window.visualViewport;
      const windowHeight = window.innerHeight;
      const offset = Math.max(0, windowHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(offset);
      if (offset > 50 && chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ behavior: 'auto' });
      }
    };

    window.visualViewport.addEventListener('resize', handleViewportChange);
    window.visualViewport.addEventListener('scroll', handleViewportChange);

    return () => {
      window.visualViewport.removeEventListener('resize', handleViewportChange);
      window.visualViewport.removeEventListener('scroll', handleViewportChange);
    };
  }, []);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const chatEndRef = useRef(null);
  const chatWsRef = useRef(null);
  const activeChannelRef = useRef(null);
  const globalInboxChannelRef = useRef(null);
  const presenceChannelRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const activeChatRef = useRef(activeChat);
  const myChatIdsRef = useRef(new Set());
  const fetchChatsDebounceRef = useRef(null);
  const isFetchingChatsRef = useRef(false);

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  const emitUnreadTotal = useCallback((chatList) => {
    const total = (chatList || []).reduce((acc, c) => acc + (Number(c.unread) || 0), 0);
    window.dispatchEvent(new CustomEvent('seenly-unread-sync', { detail: total }));
  }, []);

// Fetch all chats for the user in 3 batched queries (NO N+1 loop, Sorted by newest activity)
  const fetchChats = useCallback(async () => {
    if (!isAuthenticated || !authenticatedUserId) {
      setChats([]);
      emitUnreadTotal([]);
      return;
    }
    if (isFetchingChatsRef.current) return;
    isFetchingChatsRef.current = true;
    const adminId = authenticatedUserId;
    const TELEMETRY_CHAT_ID = '7d376380-7e02-4cdd-aa8d-dd939342b489';

    try {
      const { data: partData, error: partError } = await supabase
        .from('chat_participants')
        .select('chat_id')
        .eq('user_id', adminId);

      if (partError || !partData || partData.length === 0) {
        myChatIdsRef.current = new Set();
        setChats([]);
        emitUnreadTotal([]);
        return;
      }
      const chatIds = Array.from(
        new Set(partData.map(c => c.chat_id).filter(id => id && id !== TELEMETRY_CHAT_ID))
      );
      myChatIdsRef.current = new Set(chatIds);

      if (chatIds.length === 0) {
        setChats([]);
        emitUnreadTotal([]);
        return;
      }

      const [
        { data: chatsMeta },
        { data: participants },
        { data: recentMsgs }
      ] = await Promise.all([
        supabase.from('chats').select('id, is_group, created_at').in('id', chatIds),
        supabase.from('chat_participants').select('chat_id, user_id, profiles(display_name, username, avatar_url)').in('chat_id', chatIds),
        supabase
          .from('messages')
          .select('chat_id, content, created_at, status, sender_id')
          .in('chat_id', chatIds)
          .neq('sender_id', 'sys_visitor_log')
          .order('created_at', { ascending: false })
          .limit(Math.max(chatIds.length * 10, 60))
      ]);

      if (!chatsMeta) return;

      const lastMsgByChat = new Map();
      const unreadByChat = new Map();
      for (const msg of recentMsgs || []) {
        if (!lastMsgByChat.has(msg.chat_id)) {
          lastMsgByChat.set(msg.chat_id, msg);
        }
        if (msg.sender_id !== adminId && msg.status !== 'read' && msg.chat_id !== activeChatRef.current) {
          unreadByChat.set(msg.chat_id, (unreadByChat.get(msg.chat_id) || 0) + 1);
        }
      }

      const list = [];
      const processedChatIds = new Set();

      for (const chat of chatsMeta) {
        if (processedChatIds.has(chat.id)) continue;
        processedChatIds.add(chat.id);

        const others = (participants || []).filter(p => p.chat_id === chat.id && p.user_id !== adminId);
        const firstOther = others[0] || {};
        const profile = firstOther.profiles || {};
        const lastMsg = lastMsgByChat.get(chat.id) || null;

        list.push({
          id: chat.id,
          name: chat.is_group ? "Group Chat" : (profile.display_name || profile.username || "Seenly User"),
          username: profile.username || "user",
          avatar: profile.avatar_url || generateOfflineAvatar(profile.display_name || profile.username || 'User'),
          status: "offline",
          lastMessage: formatLastMessageSnippet(lastMsg?.content),
          rawLastTimestamp: lastMsg?.created_at || chat.created_at,
          time: lastMsg ? new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "",
          unread: unreadByChat.get(chat.id) || 0,
          isTyping: false,
          otherUserId: firstOther.user_id
        });
      }

      // Sort chats: Newest message at the top (WhatsApp Web style)
      list.sort((a, b) => new Date(b.rawLastTimestamp) - new Date(a.rawLastTimestamp));
      setChats(list);
      emitUnreadTotal(list);
    } catch (e) {
      console.warn("fetchChats notice:", e);
    } finally {
      isFetchingChatsRef.current = false;
    }
  }, [isAuthenticated, authenticatedUserId, emitUnreadTotal]);

  const scheduleFetchChats = useCallback(() => {
    clearTimeout(fetchChatsDebounceRef.current);
    fetchChatsDebounceRef.current = setTimeout(() => {
      fetchChats();
    }, 500);
  }, [fetchChats]);

  // Initialize Supabase Realtime Presence + Global Inbox + Optional Go WebSocket (bounded backoff, zero spam)
  useEffect(() => {
    if (!isAuthenticated || !authenticatedUserId) return;
    let isUnmounted = false;
    let wsRetries = 0;
    let reconnectTimer = null;
    const wsUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'ws://localhost:8081/ws/chat'
      : 'wss://seenly-go-engine.onrender.com/ws/chat';

    let socket = null;
    const connectWs = () => {
      if (isUnmounted || wsRetries >= 3) return;
      try {
        socket = new WebSocket(wsUrl);
        chatWsRef.current = socket;

        socket.onopen = () => {
          wsRetries = 0;
          socket.send(JSON.stringify({ type: 'identify', sender_id: authenticatedUserId }));
        };

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            const adminId = localStorage.getItem('adminId') || myUserId.current;

            if (data.type === 'new_message') {
              const m = data.payload;
              if (!m || m.sender_id === adminId) return;

              const formatted = {
                id: m.id,
                text: m.content,
                sender: "them",
                rawTimestamp: m.created_at || new Date().toISOString(),
                time: new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: m.status || 'delivered',
                e2ee: m.is_e2ee
              };

              setMessages(prev => {
                const currentMsgs = prev[m.chat_id] || [];
                if (currentMsgs.some(msg => msg.id === m.id)) return prev;
                return {
                  ...prev,
                  [m.chat_id]: [...currentMsgs, formatted]
                };
              });

              setChats(prev => {
                const updated = prev.map(c => c.id === m.chat_id ? {
                  ...c,
                  lastMessage: formatLastMessageSnippet(m.content),
                  rawLastTimestamp: formatted.rawTimestamp,
                  time: formatted.time,
                  unread: activeChatRef.current === m.chat_id ? 0 : (c.unread || 0) + 1
                } : c);
                updated.sort((a, b) => new Date(b.rawLastTimestamp) - new Date(a.rawLastTimestamp));
                emitUnreadTotal(updated);
                return updated;
              });
            } else if (data.type === 'edit_message') {
              const m = data.payload;
              setMessages(prev => {
                const chatMsgs = prev[m.chat_id] || [];
                return {
                  ...prev,
                  [m.chat_id]: chatMsgs.map(msg => msg.id === m.id ? { ...msg, text: m.content } : msg)
                };
              });
            } else if (data.type === 'delete_message') {
              const m = data.payload;
              setMessages(prev => {
                const chatMsgs = prev[m.chat_id] || [];
                return {
                  ...prev,
                  [m.chat_id]: chatMsgs.filter(msg => msg.id !== m.id)
                };
              });
            } else if (data.type === 'read_receipt') {
              const { chatId, readerId } = data.payload || {};
              if (readerId !== adminId) {
                setMessages(prev => {
                  const chatMsgs = prev[chatId] || [];
                  return {
                    ...prev,
                    [chatId]: chatMsgs.map(msg => msg.sender === 'me' ? { ...msg, status: 'read' } : msg)
                  };
                });
              }
            } else if (data.type === 'typing') {
              if (data.payload?.userId === adminId) return;
              setTypingUsers(prev => ({
                ...prev,
                [data.payload.userId]: data.payload.typing
              }));
            } else if (data.type === 'presence') {
              if (data.userId === adminId) return;
              if (data.status === 'online') {
                setOnlineUsers(prev => [...new Set([...prev, data.userId])]);
              } else {
                setOnlineUsers(prev => prev.filter(id => id !== data.userId));
              }
            } else if (data.type === 'presence_sync') {
              setOnlineUsers((data.users || []).filter(id => id !== adminId));
            } else if (['call_offer', 'call_answer', 'ice_candidate', 'call_end'].includes(data.type)) {
              if (data.type === 'call_offer' && data.target_id === adminId) {
                setCallType(data.call_type || 'video');
                setIsIncomingCall(true);
                setIncomingCallerId(data.sender_id);
                setShowVideoCall(true);
                setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('webrtc-signal', { detail: data }));
                }, 500);
              } else {
                window.dispatchEvent(new CustomEvent('webrtc-signal', { detail: data }));
              }
            }
          } catch (err) {
            console.error('Error parsing chat ws message', err);
          }
        };

        socket.onclose = () => {
          if (isUnmounted) return;
          wsRetries += 1;
          if (wsRetries <= 3) {
            const delayMs = wsRetries * 5000;
            reconnectTimer = setTimeout(connectWs, delayMs);
          }
        };
      } catch (e) {
        console.warn("Chat WebSocket initialization notice:", e);
      }
    };
    connectWs();

    const handleWebrtcSend = (e) => {
      if (chatWsRef.current?.readyState === WebSocket.OPEN) {
        chatWsRef.current.send(JSON.stringify(e.detail));
      }
    };
    window.addEventListener('webrtc-send', handleWebrtcSend);

    // Native Supabase Realtime Presence for 0-cost Live Online/Offline across all devices
    const presenceChannel = supabase
      .channel('seenly_chat_presence', { config: { presence: { key: authenticatedUserId } } })
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const activeIds = Object.keys(state).filter(id => id !== authenticatedUserId);
        setOnlineUsers(activeIds);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ user_id: authenticatedUserId, online_at: new Date().toISOString() }).catch(() => {});
        }
      });
    presenceChannelRef.current = presenceChannel;

    // Scoped Global Realtime Inbox Listener (only updates chats the user belongs to — ZERO global over-fetching)
    const globalChannel = supabase
      .channel(`global_inbox_${authenticatedUserId}`, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'incoming_chat_msg' }, ({ payload }) => {
        if (!payload?.chat_id || !myChatIdsRef.current.has(payload.chat_id)) return;
        setChats(prev => {
          const existing = prev.find(c => c.id === payload.chat_id);
          if (!existing) {
            scheduleFetchChats();
            return prev;
          }
          const others = prev.filter(c => c.id !== payload.chat_id);
          const isIncoming = payload.sender_id && payload.sender_id !== authenticatedUserId;
          const nextUnread = isIncoming && activeChatRef.current !== payload.chat_id
            ? (existing.unread || 0) + 1
            : existing.unread || 0;
          const updated = [{
            ...existing,
            lastMessage: payload.snippet || formatLastMessageSnippet(payload.content),
            time: payload.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            rawLastTimestamp: payload.created_at || new Date().toISOString(),
            unread: nextUnread
          }, ...others];
          emitUnreadTotal(updated);
          return updated;
        });
      })
      .on('broadcast', { event: 'chat_preview_update' }, ({ payload }) => {
        if (payload?.chat_id && myChatIdsRef.current.has(payload.chat_id)) {
          setChats(prev => prev.map(c => c.id === payload.chat_id ? {
            ...c,
            lastMessage: payload.new_last_message || "No messages yet",
            time: payload.new_time || ""
          } : c));
        }
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_participants',
        filter: `user_id=eq.${authenticatedUserId}`
      }, () => {
        scheduleFetchChats();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const m = payload.new;
        if (!m || m.sender_id === 'sys_visitor_log' || !myChatIdsRef.current.has(m.chat_id)) return;
        setChats(prev => {
          const existing = prev.find(c => c.id === m.chat_id);
          if (!existing) {
            scheduleFetchChats();
            return prev;
          }
          const others = prev.filter(c => c.id !== m.chat_id);
          const isIncoming = m.sender_id !== authenticatedUserId;
          const nextUnread = isIncoming && activeChatRef.current !== m.chat_id
            ? (existing.unread || 0) + 1
            : existing.unread || 0;
          const updated = [{
            ...existing,
            lastMessage: formatLastMessageSnippet(m.content),
            rawLastTimestamp: m.created_at || new Date().toISOString(),
            time: new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            unread: nextUnread
          }, ...others];
          emitUnreadTotal(updated);
          return updated;
        });
      })
      .subscribe();
    globalInboxChannelRef.current = globalChannel;

    return () => {
      isUnmounted = true;
      clearTimeout(reconnectTimer);
      clearTimeout(fetchChatsDebounceRef.current);
      if (presenceChannel) supabase.removeChannel(presenceChannel);
      if (globalChannel) supabase.removeChannel(globalChannel);
      window.removeEventListener('webrtc-send', handleWebrtcSend);
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close();
      }
    };
  }, [isAuthenticated, authenticatedUserId, scheduleFetchChats, emitUnreadTotal]);

  // Lightweight visibility & initial sync (Realtime WebSocket/Supabase handles live messages)
  useEffect(() => {
    const handleNewChatCreated = () => {
      fetchChats();
    };
    window.addEventListener('new-chat-created', handleNewChatCreated);
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchChats();
      }
    };
    window.addEventListener('visibilitychange', handleFocus);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('new-chat-created', handleNewChatCreated);
      window.removeEventListener('visibilitychange', handleFocus);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchChats]);

  // Sync user profile with Supabase on mount & fetch chats (STRICT: Real accounts only)
  useEffect(() => {
    const syncProfileAndFetch = async () => {
      const adminId = localStorage.getItem('adminId') || myUserId.current;
      const userName = adminData?.name || adminData?.display_name || localStorage.getItem('userName');
      const userHandle = adminData?.username || adminData?.handle;

      // DO NOT sync guest or unauthenticated user_... accounts to Supabase profiles
      if (userHandle && !userHandle.startsWith('user_') && userName && userName !== 'Guest User') {
        try {
          await supabase.from('profiles').upsert({
            id: adminId,
            username: userHandle.replace('@', '').toLowerCase(),
            display_name: userName,
            avatar_url: adminData?.avatar_url || '',
            last_seen: new Date().toISOString()
          });
        } catch (e) {
          console.warn('Supabase profile sync notice:', e);
        }
      }

      fetchChats();
    };

    syncProfileAndFetch();
  }, [adminData, fetchChats]);

  

  // Open or Create DM with user
  const startChatWithUser = async (otherUser, autoSendPost = null) => {
    const adminId = localStorage.getItem('adminId') || myUserId.current;
    const otherUserId = otherUser.id || otherUser._id;

    if (!otherUserId || otherUserId === adminId) return;
    
    try {
      const { data: myCP } = await supabase.from('chat_participants').select('chat_id').eq('user_id', adminId);
      const { data: otherCP } = await supabase.from('chat_participants').select('chat_id').eq('user_id', otherUserId);

      const myIds = (myCP || []).map(c => c.chat_id);
      const otherIds = (otherCP || []).map(c => c.chat_id);
      const common = myIds.filter(id => otherIds.includes(id));

      let targetChatId = null;

      if (common.length > 0) {
        targetChatId = common[0];
      } else {
        const { data: newChat, error } = await supabase
          .from('chats')
          .insert({ is_group: false })
          .select()
          .single();

        if (!error && newChat) {
          await supabase.from('chat_participants').insert([
            { chat_id: newChat.id, user_id: adminId },
            { chat_id: newChat.id, user_id: otherUserId }
          ]);

          const newChatObj = {
            id: newChat.id,
            name: otherUser.display_name || otherUser.name || "Guest User",
            username: otherUser.username || otherUser.handle || "user",
            avatar: otherUser.avatar_url || otherUser.avatar || generateOfflineAvatar(otherUser.name || otherUser.display_name || 'User'),
            status: "online",
            lastMessage: "No messages yet",
            time: "",
            unread: 0,
            isTyping: false,
            otherUserId: otherUserId
          };

          setChats(prev => [newChatObj, ...prev]);
          targetChatId = newChat.id;
        }
      }

      if (targetChatId) {
        setActiveChat(targetChatId);
        setSearchQuery('');
        
        if (autoSendPost) {
          sendDirectMessage(targetChatId, `[SHARED_POST:${JSON.stringify(autoSendPost)}]`);
        }
      }
    } catch (e) {
      console.warn("startChatWithUser notice:", e);
    }
  };

  // Handle initialUser prop on mount or update
  useEffect(() => {
    if (initialUser) {
      startChatWithUser(initialUser, sharedPost);
      if (onClearInitialUser) onClearInitialUser();
    }
  }, [initialUser]);

  // Fetch messages for selected chat and subscribe to updates
  useEffect(() => {
    if (!activeChat) return;

    const adminId = localStorage.getItem('adminId') || myUserId.current;

    const loadMessages = async () => {
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('chat_id', activeChat)
          .order('created_at', { ascending: true });

        if (error || !data) return;

        const formatted = data.map(m => ({
          id: m.id,
          text: m.content,
          sender: m.sender_id === adminId ? "me" : "them",
          rawTimestamp: m.created_at,
          time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: m.status || 'delivered',
          e2ee: m.is_e2ee
        }));

        setMessages(prev => ({
          ...prev,
          [activeChat]: formatted
        }));

        // Clear unread count for this active chat immediately
        setChats(prev => {
          const updated = prev.map(c => (c.id === activeChat && c.unread ? { ...c, unread: 0 } : c));
          emitUnreadTotal(updated);
          return updated;
        });

        const unreadIds = data.filter(m => m.sender_id !== adminId && m.status !== 'read').map(m => m.id);
        if (unreadIds.length > 0) {
          await supabase.from('messages').update({ status: 'read' }).in('id', unreadIds);
          if (activeChannelRef.current) {
            activeChannelRef.current.send({
              type: 'broadcast',
              event: 'read_receipt',
              payload: { chatId: activeChat, readerId: adminId }
            }).catch(() => {});
          }
          if (chatWsRef.current?.readyState === WebSocket.OPEN) {
            chatWsRef.current.send(JSON.stringify({
              type: 'read_receipt',
              payload: { chatId: activeChat, readerId: adminId }
            }));
          }
        }
      } catch (e) {
        console.warn("loadMessages error:", e);
      }
    };

    loadMessages();

    // ── Aggressive Realtime Message Subscription (Supabase Broadcast + Postgres Changes — ZERO polling) ──
    const handleIncomingMessage = (m) => {
      if (!m || !m.content) return;
      const adminId = localStorage.getItem('adminId') || myUserId.current;
      if (m.sender_id === adminId) return;

      const rawTs = m.created_at || new Date().toISOString();
      const formatted = {
        id: m.id || `msg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        text: m.content,
        sender: "them",
        rawTimestamp: rawTs,
        time: new Date(rawTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: m.status || 'delivered',
        e2ee: m.is_e2ee
      };

      setMessages(prev => {
        const currentMsgs = prev[activeChat] || [];
        const isDuplicate = currentMsgs.some(existing =>
          existing.id === formatted.id ||
          (existing.text === formatted.text &&
            existing.sender === 'them' &&
            existing.rawTimestamp &&
            Math.abs(new Date(existing.rawTimestamp).getTime() - new Date(rawTs).getTime()) < 8000)
        );
        if (isDuplicate) {
          // Upgrade temp id to real DB UUID if needed
          if (m.id && !String(m.id).startsWith('temp_')) {
            return {
              ...prev,
              [activeChat]: currentMsgs.map(existing =>
                existing.text === formatted.text && String(existing.id).startsWith('temp_')
                  ? { ...existing, id: m.id }
                  : existing
              )
            };
          }
          return prev;
        }
        return {
          ...prev,
          [activeChat]: [...currentMsgs, formatted]
        };
      });

      // Send read receipt back over DB + Broadcast
      if (m.id && !String(m.id).startsWith('temp_')) {
        supabase.from('messages').update({ status: 'read' }).eq('id', m.id).then(() => {});
        if (activeChannelRef.current) {
          activeChannelRef.current.send({
            type: 'broadcast',
            event: 'read_receipt',
            payload: { chatId: activeChat, readerId: adminId }
          }).catch(() => {});
        }
      }
    };

    const channel = supabase
      .channel(`realtime_room_${activeChat}`, {
        config: { broadcast: { self: false } }
      })
      .on('broadcast', { event: 'new_message' }, ({ payload }) => {
        handleIncomingMessage(payload);
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload?.userId && payload.userId !== adminId) {
          setTypingUsers(prev => ({ ...prev, [payload.userId]: Boolean(payload.typing) }));
        }
      })
      .on('broadcast', { event: 'read_receipt' }, ({ payload }) => {
        if (payload?.readerId && payload.readerId !== adminId) {
          setMessages(prev => ({
            ...prev,
            [activeChat]: (prev[activeChat] || []).map(msg => msg.sender === 'me' ? { ...msg, status: 'read' } : msg)
          }));
        }
      })
      .on('broadcast', { event: 'edit_message' }, ({ payload }) => {
        if (payload?.id) {
          setMessages(prev => ({
            ...prev,
            [activeChat]: (prev[activeChat] || []).map(m => m.id === payload.id ? { ...m, text: payload.content } : m)
          }));
        }
      })
      .on('broadcast', { event: 'clear_chat' }, () => {
        setMessages(prev => ({ ...prev, [activeChat]: [] }));
      })
      .on('broadcast', { event: 'delete_message' }, ({ payload }) => {
        if (payload?.id) {
          setMessages(prev => ({
            ...prev,
            [activeChat]: (prev[activeChat] || []).filter(m => m.id !== payload.id)
          }));
        }
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `chat_id=eq.${activeChat}`
      }, (payload) => {
        handleIncomingMessage(payload.new);
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `chat_id=eq.${activeChat}`
      }, (payload) => {
        const updated = payload.new;
        if (!updated?.id) return;
        setMessages(prev => ({
          ...prev,
          [activeChat]: (prev[activeChat] || []).map(m =>
            m.id === updated.id ? { ...m, text: updated.content ?? m.text, status: updated.status || m.status } : m
          )
        }));
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'messages',
        filter: `chat_id=eq.${activeChat}`
      }, (payload) => {
        if (payload.old?.id) {
          setMessages(prev => ({
            ...prev,
            [activeChat]: (prev[activeChat] || []).filter(m => m.id !== payload.old.id)
          }));
        }
      })
      .subscribe();

    activeChannelRef.current = channel;

    return () => {
      if (channel) supabase.removeChannel(channel);
      activeChannelRef.current = null;
    };
  }, [activeChat, emitUnreadTotal]);

  // Search users dynamically on Supabase (Debounced 250ms for instant typing response)
  useEffect(() => {
    const cleanVal = searchQuery.replace('@', '').trim().toLowerCase();
    if (!cleanVal) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      const adminId = localStorage.getItem('adminId') || myUserId.current;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url')
          .or(`username.ilike.%${cleanVal}%,display_name.ilike.%${cleanVal}%`)
          .not('username', 'ilike', 'user_%')
          .not('display_name', 'eq', 'Guest User')
          .neq('id', adminId)
          .limit(10);

        if (!error && data) {
          setSearchResults(data);
        }
      } catch (e) {}
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeChat]);

  // Hardware Back Button Integration
  useEffect(() => {
    const handlePopState = () => {
      if (activeChat) {
        setActiveChat(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeChat, onClose]);

  // Typing state broadcasting (Supabase Realtime Broadcast + optional WS)
  const handleTyping = useCallback((text) => {
    setMessageText(text);
    const adminId = localStorage.getItem('adminId') || myUserId.current;
    if (!activeChat) return;

    if (activeChannelRef.current) {
      activeChannelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: { userId: adminId, chatId: activeChat, typing: true }
      }).catch(() => {});
    }
    if (chatWsRef.current?.readyState === WebSocket.OPEN) {
      chatWsRef.current.send(JSON.stringify({
        type: 'typing',
        payload: { userId: adminId, chatId: activeChat, typing: true }
      }));
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (activeChannelRef.current) {
        activeChannelRef.current.send({
          type: 'broadcast',
          event: 'typing',
          payload: { userId: adminId, chatId: activeChat, typing: false }
        }).catch(() => {});
      }
      if (chatWsRef.current?.readyState === WebSocket.OPEN) {
        chatWsRef.current.send(JSON.stringify({
          type: 'typing',
          payload: { userId: adminId, chatId: activeChat, typing: false }
        }));
      }
    }, 1500);
  }, [activeChat]);

  // Helper to send a direct message payload (Instant 0ms Broadcast + Supabase DB + WS)
  const sendDirectMessage = async (chatId, payloadText) => {
    if (!payloadText || !chatId) return;
    const adminId = localStorage.getItem('adminId') || myUserId.current;
    myChatIdsRef.current.add(chatId);

    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const optimisticMsg = {
      id: tempId,
      text: payloadText,
      sender: "me",
      rawTimestamp: nowIso,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sending',
      e2ee: false
    };

    setMessages(prev => ({
      ...prev,
      [chatId]: [...(prev[chatId] || []), optimisticMsg]
    }));

    // 1. Update Chat List Preview immediately and move to top (0ms)
    const formattedSnippet = formatLastMessageSnippet(payloadText);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    setChats(prev => {
      const existing = prev.find(c => c.id === chatId);
      const others = prev.filter(c => c.id !== chatId);
      if (existing) {
        return [{ ...existing, lastMessage: formattedSnippet, time: nowTime, rawLastTimestamp: new Date().toISOString() }, ...others];
      }
      return prev;
    });

    // 2. Broadcast to Active Room & Global Mesh (0ms latency to receiver)
    const broadcastPayload = {
      id: tempId,
      chat_id: chatId,
      sender_id: adminId,
      content: payloadText,
      created_at: new Date().toISOString(),
      status: 'delivered',
      is_e2ee: false,
      snippet: formattedSnippet,
      time: nowTime
    };

    if (activeChannelRef.current) {
      activeChannelRef.current.send({
        type: 'broadcast',
        event: 'new_message',
        payload: broadcastPayload
      }).catch(() => {});
    }

    if (globalInboxChannelRef.current) {
      globalInboxChannelRef.current.send({
        type: 'broadcast',
        event: 'incoming_chat_msg',
        payload: broadcastPayload
      }).catch(() => {});
    }

    try {
      const { data: newMsg, error } = await supabase
        .from('messages')
        .insert({
          chat_id: chatId,
          sender_id: adminId,
          content: payloadText,
          is_e2ee: false,
          status: 'sent'
        })
        .select()
        .single();

      if (!error && newMsg) {
        setMessages(prev => ({
          ...prev,
          [chatId]: (prev[chatId] || []).map(m => m.id === tempId ? { ...m, id: newMsg.id, status: 'sent' } : m)
        }));

        if (chatWsRef.current?.readyState === WebSocket.OPEN) {
          chatWsRef.current.send(JSON.stringify({
            type: 'new_message',
            payload: newMsg
          }));
        }
      } else {
        setMessages(prev => ({
          ...prev,
          [chatId]: (prev[chatId] || []).map(m => m.id === tempId ? { ...m, status: 'failed' } : m)
        }));
      }
    } catch (e) {
      console.warn("sendDirectMessage notice:", e);
      setMessages(prev => ({
        ...prev,
        [chatId]: (prev[chatId] || []).map(m => m.id === tempId ? { ...m, status: 'failed' } : m)
      }));
    }
  };

  // Standard text send handler (Optimized for Multi-Message fast typing)
  const handleSendMessage = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!messageText.trim() || !activeChat) return;

    const textToSend = messageText.trim();
    setMessageText('');
    setShowEmojiPicker(false);

    // CRITICAL: Refocus input immediately so mobile keyboard stays open continuously
    if (messageInputRef.current) {
      messageInputRef.current.focus();
    }
    requestAnimationFrame(() => {
      messageInputRef.current?.focus();
    });

    if (editingMessageId) {
      const { error } = await supabase
        .from('messages')
        .update({ content: textToSend })
        .eq('id', editingMessageId);
      
      if (!error) {
        setMessages(prev => ({
          ...prev,
          [activeChat]: (prev[activeChat] || []).map(m => m.id === editingMessageId ? { ...m, text: textToSend } : m)
        }));
        
        if (activeChannelRef.current) {
          activeChannelRef.current.send({
            type: 'broadcast',
            event: 'edit_message',
            payload: { id: editingMessageId, chat_id: activeChat, content: textToSend }
          }).catch(() => {});
        }
      }
      setEditingMessageId(null);
      return;
    }

    await sendDirectMessage(activeChat, textToSend);
  };

  // Delete individual message (Live DB Wipe + 0ms Chat List Preview Update + Broadcast)
  const handleDeleteMessage = async (msgId, deleteForEveryone = true) => {
    try {
      if (deleteForEveryone) {
        await supabase.from('messages').delete().eq('id', msgId);
      }
      
      // 1. Update active chat messages
      const remainingMsgs = (messages[activeChat] || []).filter(m => m.id !== msgId);
      setMessages(prev => ({
        ...prev,
        [activeChat]: remainingMsgs
      }));

      // 2. Recalculate newest remaining message for Chat List Preview
      const lastRemaining = remainingMsgs[remainingMsgs.length - 1];
      const newPreview = lastRemaining ? formatLastMessageSnippet(lastRemaining.text) : "No messages yet";
      const newTime = lastRemaining ? lastRemaining.time : "";

      setChats(prev => prev.map(c => c.id === activeChat ? {
        ...c,
        lastMessage: newPreview,
        time: newTime
      } : c));

      // 3. Broadcast to Active Room & Global Live Mesh (Receiver updates in 0ms without refresh)
      const delPayload = {
        id: msgId,
        chat_id: activeChat,
        new_last_message: newPreview,
        new_time: newTime
      };

      if (activeChannelRef.current) {
        activeChannelRef.current.send({
          type: 'broadcast',
          event: 'delete_message',
          payload: delPayload
        }).catch(() => {});
      }

      if (globalInboxChannelRef.current) {
        globalInboxChannelRef.current.send({
          type: 'broadcast',
          event: 'chat_preview_update',
          payload: delPayload
        }).catch(() => {});
      }

      if (chatWsRef.current?.readyState === WebSocket.OPEN) {
        chatWsRef.current.send(JSON.stringify({
          type: 'delete_message',
          payload: delPayload
        }));
      }
    } catch (e) {
      console.warn("Delete message error:", e);
    }
    setActiveContextMenu(null);
  };

  // Delete entire conversation from database & chat list
  
  const startLongPress = (chat) => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      if (navigator.vibrate) navigator.vibrate(50);
      setSelectedChatForAction(chat);
    }, 550);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleDeleteEntireConversation = async (chatId, chatName) => {
    if (!chatId) return;
    const confirmDelete = window.confirm(`Permanently delete conversation with ${chatName || 'this user'}? All messages and database records will be wiped.`);
    if (!confirmDelete) return;

    try {
      // 1. Delete messages
      await supabase.from('messages').delete().eq('chat_id', chatId);
      // 2. Delete participants
      await supabase.from('chat_participants').delete().eq('chat_id', chatId);
      // 3. Delete chat room
      await supabase.from('chats').delete().eq('id', chatId);

      // 4. Update local state
      setChats(prev => prev.filter(c => c.id !== chatId));
      if (activeChat === chatId) {
        setActiveChat(null);
      }

      // 5. Broadcast delete event
      if (chatWsRef.current?.readyState === WebSocket.OPEN) {
        chatWsRef.current.send(JSON.stringify({
          type: 'delete_conversation',
          payload: { chat_id: chatId }
        }));
      }
    } catch (e) {
      console.warn("Delete conversation notice:", e);
    }
    setSelectedChatForAction(null);
  };

  // Clear Entire Chat History Ecosystem (Clean Chat)
  const handleClearChat = async () => {
    if (!activeChat) return;
    const confirmClear = window.confirm("Permanently clear and wipe all messages in this conversation?");
    if (!confirmClear) return;

    try {
      // 1. Delete all messages from Supabase Database
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('chat_id', activeChat);

      if (!error) {
        setMessages(prev => ({
          ...prev,
          [activeChat]: []
        }));

        setChats(prev => prev.map(c => c.id === activeChat ? { ...c, lastMessage: "Chat cleared", time: "" } : c));

        if (chatWsRef.current?.readyState === WebSocket.OPEN) {
          chatWsRef.current.send(JSON.stringify({
            type: 'clear_chat',
            payload: { chat_id: activeChat }
          }));
        }
      }
    } catch (e) {
      console.warn("Clear chat error:", e);
    }
    setShowChatMenu(false);
  };

  // ── Voice Recording Engine (MediaRecorder API) ────────────────────────────
  const startVoiceRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Voice recording is not supported on this device/browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        if (audioChunksRef.current.length === 0) return;

        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], `voice_note_${Date.now()}.webm`, { type: 'audio/webm' });

        try {
          setIsUploadingMedia(true);
          const audioUrl = await uploadMediaToAppwrite(audioFile, 'chat-media');
          if (audioUrl) {
            await sendDirectMessage(activeChat, `[VOICE_NOTE:${audioUrl}|${recordingSeconds}]`);
          }
        } catch (e) {
          const reader = new FileReader();
          reader.onloadend = async () => {
            await sendDirectMessage(activeChat, `[VOICE_NOTE:${reader.result}|${recordingSeconds}]`);
          };
          reader.readAsDataURL(audioBlob);
        } finally {
          setIsUploadingMedia(false);
          setRecordingSeconds(0);
        }
      };

      mediaRecorder.start();
      setIsRecordingAudio(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Microphone access notice:", err);
      alert("Please allow microphone permissions to send voice notes.");
    }
  };

  const stopVoiceRecording = (cancel = false) => {
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      if (cancel) {
        audioChunksRef.current = [];
      }
      mediaRecorderRef.current.stop();
    }
    setIsRecordingAudio(false);
  };

  // ── Media Attachment Picker ────────────────────────────────────────────────
  const handleMediaSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeChat) return;

    try {
      setIsUploadingMedia(true);
      const mediaUrl = await uploadMediaToAppwrite(file, 'chat-media');
      if (mediaUrl) {
        await sendDirectMessage(activeChat, `[IMAGE:${mediaUrl}]`);
      }
    } catch (err) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        await sendDirectMessage(activeChat, `[IMAGE:${reader.result}]`);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingMedia(false);
      if (mediaFileInputRef.current) mediaFileInputRef.current.value = '';
    }
  };

  const activeChatData = useMemo(() => chats.find(c => c.id === activeChat), [chats, activeChat]);
  const activeChatMessages = useMemo(() => messages[activeChat] || [], [messages, activeChat]);
  const filteredChats = useMemo(() => chats.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.username.toLowerCase().includes(searchQuery.toLowerCase())
  ), [chats, searchQuery]);

  const isOtherUserTyping = activeChatData && typingUsers[activeChatData.otherUserId];
  const isOtherUserOnline = activeChatData && onlineUsers.includes(activeChatData.otherUserId);

  if (!isAuthenticated) {
    return (
      <div className="w-full h-full bg-[#F0F2F5] flex flex-col items-center justify-center p-6 text-gray-800">
        <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
          <Lock size={32} className="text-indigo-500" />
        </div>
        <h2 className="text-xl font-bold mb-2">Access Denied</h2>
        <p className="text-sm text-gray-500 mb-6 max-w-[280px] text-center">
          You need to be logged in to access Seenly Messenger.
        </p>
        <button 
          onClick={onClose}
          className="px-6 py-2.5 bg-indigo-500 text-white font-semibold text-sm rounded-xl shadow-lg hover:bg-indigo-600 transition-all"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#F0F2F5] overflow-hidden font-sans text-gray-800 flex flex-col justify-center items-center">
      
      {/* Lightweight GPU-accelerated Soft Background Orbs (No lag, 60fps) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-25">
        <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-indigo-300 blur-3xl transform-gpu will-change-transform"></div>
        <div className="absolute top-1/3 -right-20 w-72 h-72 rounded-full bg-purple-300 blur-3xl transform-gpu will-change-transform"></div>
        <div className="absolute -bottom-20 left-1/4 w-80 h-80 rounded-full bg-blue-300 blur-3xl transform-gpu will-change-transform"></div>
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full h-full flex flex-col overflow-hidden">
        
        
      {/* ── Chat Long-Press Action Modal / Bottom Sheet ── */}
      {selectedChatForAction && (
        <div 
          className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setSelectedChatForAction(null)}
        >
          <div 
            className="w-full sm:max-w-sm bg-[#E8EBF2] rounded-t-[32px] sm:rounded-[32px] p-6 shadow-2xl border border-white/60 flex flex-col gap-4 animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header info */}
            <div className="flex items-center gap-3.5 pb-3 border-b border-gray-300/60">
              <img 
                src={selectedChatForAction.avatar} 
                alt={selectedChatForAction.name} 
                className="w-13 h-13 rounded-full object-cover shadow-sm border-2 border-white shrink-0" 
              />
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-gray-800 truncate">{selectedChatForAction.name}</h3>
                <p className="text-xs font-semibold text-gray-500 truncate">@{selectedChatForAction.username}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Tap below to manage this chat</p>
              </div>
              <button 
                onClick={() => setSelectedChatForAction(null)}
                className="p-2 rounded-full text-gray-400 hover:text-gray-600 active:scale-95"
              >
                <X size={18} />
              </button>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2.5">
              <button 
                onClick={() => handleDeleteEntireConversation(selectedChatForAction.id, selectedChatForAction.name)}
                className="w-full py-3 px-4 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-bold text-sm shadow-[0_4px_12px_rgba(239,68,68,0.3)] flex items-center justify-center gap-2.5 transition-all active:scale-98 cursor-pointer"
              >
                <Trash2 size={16} />
                <span>Delete Permanently</span>
              </button>

              <button 
                onClick={() => {
                  if (selectedChatForAction.username) {
                    window.dispatchEvent(new CustomEvent('open-profile', { detail: selectedChatForAction.username.replace('@', '') }));
                    onClose();
                  }
                  setSelectedChatForAction(null);
                }}
                className="w-full py-3 px-4 rounded-2xl bg-[#E8EBF2] shadow-[4px_4px_8px_#d1d4d9,_-4px_-4px_8px_#ffffff] text-gray-700 hover:text-indigo-600 font-bold text-sm flex items-center justify-center gap-2.5 transition-all active:scale-98 cursor-pointer"
              >
                <Search size={16} />
                <span>View User Profile</span>
              </button>

              <button 
                onClick={() => setSelectedChatForAction(null)}
                className="w-full py-2.5 px-4 rounded-2xl text-gray-500 font-semibold text-xs text-center hover:text-gray-700 active:scale-98 cursor-pointer mt-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

        {/* WebRTC Video Call Suite */}
        {showVideoCall && (
          <div className="absolute inset-0 z-[99999]">
            <webrtc-video-call 
              incoming={isIncomingCall ? "true" : undefined} 
              myid={localStorage.getItem('adminId') || myUserId.current} 
              targetid={isIncomingCall ? incomingCallerId : activeChatData?.otherUserId} 
              call-type={callType}
            ></webrtc-video-call>
          </div>
        )}

        {/* Fullscreen Lightbox Image Modal */}
        {previewImageModal && (
          <div 
            className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
            onClick={() => setPreviewImageModal(null)}
          >
            <button 
              onClick={() => setPreviewImageModal(null)}
              className="absolute top-4 right-4 text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <X size={20} />
            </button>
            <img 
              src={resolveMediaUrl(previewImageModal)} 
              alt="Preview" 
              className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl" 
            />
          </div>
        )}

        {!activeChat && !assistantOpen ? (
          /* ── CHAT LIST VIEW (Fast 60fps, Inset / Dba Huwa Neumorphic Cards) ── */
          <div className="flex flex-col h-full w-full bg-white/30 backdrop-blur-sm animate-in slide-in-from-left-2 duration-150">
            {/* Header */}
            <div className="px-4 py-3.5 flex items-center justify-between z-20 sticky top-0 bg-transparent">
              <div className="flex items-center gap-3">
                <button 
                  onClick={onClose}
                  className="p-2.5 rounded-full bg-[#E8EBF2] shadow-[3px_3px_8px_#d1d4d9,_-3px_-3px_8px_#ffffff] text-gray-600 hover:text-indigo-600 active:scale-95 transition-all shrink-0 cursor-pointer"
                >
                  <ArrowLeft size={18} />
                </button>
                <h1 className="text-xl font-black tracking-tight text-gray-800">Messages</h1>
              </div>
              <div 
                className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-md cursor-pointer active:scale-95 transition-transform"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('open-profile', { detail: adminData?.username }));
                  onClose();
                }}
              >
                <img src={adminData?.avatar_url || generateOfflineAvatar(adminData?.name || adminData?.username || 'U')} alt="My Profile" className="w-full h-full rounded-full border-2 border-white object-cover" />
              </div>
            </div>

            {/* Search (Instant Touch & Keyboard Focus) */}
            <div className="px-4 mb-3 relative z-20">
              <div 
                className="relative flex items-center w-full h-11 rounded-2xl bg-[#E8EBF2] shadow-[inset_3px_3px_6px_#d1d4d9,_inset_-3px_-3px_6px_#ffffff] px-3.5 transition-shadow cursor-text"
                onClick={() => searchInputRef.current?.focus()}
              >
                <Search size={16} className="text-gray-400 shrink-0 pointer-events-none" />
                <input 
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  type="text" 
                  name="seenly_chat_search"
                  id="seenly_chat_search"
                  autoComplete="one-time-code"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  data-lpignore="true"
                  data-form-type="other"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  enterKeyHint="search"
                  placeholder="Search dancers by name or @username..."
                  className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-xs font-semibold text-gray-800 placeholder-gray-400 ml-2.5 cursor-text"
                />
                {searchQuery && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); setSearchQuery(''); }} 
                    className="text-gray-400 hover:text-gray-600 p-1"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Chats & Search Results List */}
            <div className="flex-1 overflow-y-auto px-4 pb-20 space-y-3 custom-scrollbar relative z-10 overscroll-contain">
              
              {/* Seenly Assistant — official chat, pinned at the top */}
              {(!searchQuery || 'seenly assistant'.includes(searchQuery.toLowerCase())) && (
                <div
                  className="flex items-center gap-3.5 p-3.5 rounded-[24px] bg-[#E8EBF2] shadow-[inset_4px_4px_8px_#d1d4d9,_inset_-4px_-4px_8px_#ffffff] cursor-pointer hover:shadow-[6px_6px_12px_#d1d4d9,_-6px_-6px_12px_#ffffff] transition-all duration-150 active:scale-[0.99] group select-none relative ring-1 ring-indigo-200/70"
                  onClick={() => setAssistantOpen(true)}
                >
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-teal-400 to-indigo-500 shadow-md">
                      <img src="/seenly-logo.png" alt="Seenly Assistant" className="w-full h-full rounded-full object-cover border border-white bg-white" />
                    </div>
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#E8EBF2] rounded-full"></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <h3 className="text-[14px] font-bold text-gray-800 truncate pr-2 group-hover:text-indigo-600 transition-colors flex items-center gap-1">
                        Seenly Assistant
                        <BadgeCheck size={15} className="text-indigo-500 shrink-0" />
                      </h3>
                      <span className="text-[9px] font-black uppercase tracking-wider text-indigo-500 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-400/25 flex items-center gap-1 whitespace-nowrap">
                        <Pin size={9} />
                        Pinned
                      </span>
                    </div>
                    <p className="text-[12.5px] font-medium text-gray-500 truncate pr-2">
                      Official account • Ask for any previous year question paper
                    </p>
                  </div>
                </div>
              )}

              {/* Dynamic Search Results */}
              {searchQuery && searchResults.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-bold text-gray-500 tracking-wider uppercase ml-1">People</h4>
                  {searchResults.map((user) => (
                    <div 
                      key={user.id}
                      className="flex items-center gap-3.5 p-3 rounded-[24px] bg-[#E8EBF2] shadow-[inset_4px_4px_8px_#d1d4d9,_inset_-4px_-4px_8px_#ffffff] cursor-pointer hover:bg-indigo-50/50 transition-all duration-150 active:scale-[0.99]"
                      onClick={() => startChatWithUser(user)}
                    >
                      <img src={user.avatar_url || generateOfflineAvatar(user.display_name || user.username || 'U')} alt={user.display_name} className="w-11 h-11 rounded-full object-cover shadow-xs border border-white shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xs font-bold text-gray-800 truncate">{user.display_name || 'Guest User'}</h3>
                        <p className="text-[10px] text-gray-400 truncate">@{user.username}</p>
                      </div>
                      <button className="px-3 py-1 bg-indigo-500 text-white text-[10px] font-bold rounded-xl shadow-xs shrink-0 active:scale-95">
                        Chat
                      </button>
                    </div>
                  ))}
                  <div className="h-px bg-gray-300/40 my-3"></div>
                </div>
              )}

              {/* Active Chats List — Original Pressed / Inset ("Dba Huwa") Neumorphic Cards */}
              {filteredChats.map((chat) => (
                <div 
                  key={chat.id}
                  className="flex items-center gap-3.5 p-3.5 rounded-[24px] bg-[#E8EBF2] shadow-[inset_4px_4px_8px_#d1d4d9,_inset_-4px_-4px_8px_#ffffff] cursor-pointer hover:shadow-[6px_6px_12px_#d1d4d9,_-6px_-6px_12px_#ffffff] transition-all duration-150 active:scale-[0.99] group select-none relative"
                  onTouchStart={() => startLongPress(chat)}
                  onTouchEnd={() => cancelLongPress()}
                  onTouchMove={() => cancelLongPress()}
                  onMouseDown={() => startLongPress(chat)}
                  onMouseUp={() => cancelLongPress()}
                  onMouseLeave={() => cancelLongPress()}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    cancelLongPress();
                    setSelectedChatForAction(chat);
                  }}
                  onClick={() => {
                    if (!isLongPressRef.current) {
                      setActiveChat(chat.id);
                    }
                    isLongPressRef.current = false;
                  }}
                >
                  <div className="relative shrink-0">
                    <img src={chat.avatar} alt={chat.name} className="w-12 h-12 rounded-full object-cover shadow-xs border border-white" />
                    {onlineUsers.includes(chat.otherUserId) && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#E8EBF2] rounded-full"></div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <h3 className="text-[14px] font-bold text-gray-800 truncate pr-2 group-hover:text-indigo-600 transition-colors">{chat.name}</h3>
                      <span className="text-[10.5px] font-semibold text-gray-400 whitespace-nowrap">{chat.time}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <p className={`text-[12.5px] font-medium truncate pr-2 ${chat.unread ? 'text-gray-900 font-bold' : 'text-gray-500'}`}>
                        {typingUsers[chat.otherUserId] ? <span className="text-indigo-500 font-semibold italic">typing...</span> : chat.lastMessage}
                      </p>
                      {chat.unread > 0 && (
                        <div className="w-4.5 h-4.5 rounded-full bg-indigo-500 flex items-center justify-center text-[9.5px] font-bold text-white shadow-[0_4px_10px_rgba(99,102,241,0.4)]">
                          {chat.unread}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {filteredChats.length === 0 && !searchQuery && (
                <div className="text-center py-12 flex flex-col items-center justify-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-[#E8EBF2] shadow-[inset_3px_3px_6px_#d1d4d9,_inset_-3px_-3px_6px_#ffffff] flex items-center justify-center text-gray-400 mb-1">
                    <Search size={20} />
                  </div>
                  <p className="text-xs text-gray-500 font-medium">No chats found. Search someone to start chatting!</p>
                </div>
              )}
            </div>
          </div>
        ) : assistantOpen ? (
          <SeenlyAssistantThread
            token={authenticatedToken}
            onBack={() => setAssistantOpen(false)}
            onClose={onClose}
          />
        ) : (
          /* ── ACTIVE CHAT VIEW (Inside UI 100% Preserved) ── */
          <div className="flex flex-col h-full w-full bg-[#E8EBF2] relative animate-in slide-in-from-right-2 duration-150">
            
            {/* Custom AI Generated Doodle Background */}
            <div 
              className="absolute inset-0 z-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage: `url('/custom-doodle.jpg')`,
                backgroundRepeat: 'repeat',
                backgroundSize: '450px',
                mixBlendMode: 'multiply'
              }}
            ></div>

            {/* Chat Header */}
            <div className="px-4 py-3 bg-white/80 backdrop-blur-md border-b border-gray-200/50 shadow-xs flex items-center justify-between z-20 sticky top-0">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setActiveChat(null)}
                  className="p-1.5 rounded-full hover:bg-black/5 text-gray-600 active:scale-95 transition-all shrink-0 cursor-pointer"
                >
                  <ArrowLeft size={18} />
                </button>
                <div 
                  className="flex items-center gap-2.5 cursor-pointer group"
                  onClick={() => {
                    if (activeChatData?.username) {
                      window.dispatchEvent(new CustomEvent('open-profile', { detail: activeChatData.username.replace('@', '') }));
                      onClose();
                    }
                  }}
                >
                  <img src={activeChatData?.avatar} alt={activeChatData?.name} className="w-10 h-10 rounded-full object-cover shadow-xs group-hover:ring-2 ring-indigo-400 transition-all border border-white" />
                  <div className="flex flex-col group-hover:opacity-80 transition-opacity min-w-0">
                    <span className="text-[14px] font-bold text-gray-800 leading-tight truncate max-w-[150px]">{activeChatData?.name}</span>
                    <span className="text-[10.5px] font-medium text-gray-500 leading-tight flex items-center gap-1">
                      <span className="text-gray-400 truncate">@{activeChatData?.username?.replace('@', '')}</span>
                      {isOtherUserTyping ? (
                        <>
                          <span>•</span>
                          <span className="text-indigo-500 font-semibold">Typing...</span>
                        </>
                      ) : (
                        <>
                          <span>•</span>
                          <span className={isOtherUserOnline ? 'text-emerald-500 font-semibold' : 'text-gray-400 font-medium'}>
                            {isOtherUserOnline ? 'Active Now' : 'Offline'}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button 
                  className="text-gray-400 hover:text-indigo-500 transition-colors p-1.5 active:scale-95 cursor-pointer" 
                  onClick={() => { setIsIncomingCall(false); setCallType('voice'); setShowVideoCall(true); }}
                  title="Voice Call"
                >
                  <Phone size={18} />
                </button>
                <button 
                  className="text-gray-400 hover:text-indigo-500 transition-colors p-1.5 active:scale-95 cursor-pointer" 
                  onClick={() => { setIsIncomingCall(false); setCallType('video'); setShowVideoCall(true); }}
                  title="Video Call"
                >
                  <Video size={18} />
                </button>
                <div className="relative">
                  <button 
                    onClick={() => setShowChatMenu(!showChatMenu)}
                    className="text-gray-400 hover:text-gray-700 transition-colors p-1.5 active:scale-95 cursor-pointer"
                    title="Chat Options"
                  >
                    <MoreVertical size={18} />
                  </button>

                  {showChatMenu && (
                    <div className="absolute right-0 top-8 bg-white shadow-2xl rounded-2xl border border-gray-100 py-1.5 z-50 text-gray-700 w-48 animate-in fade-in zoom-in-95 duration-150">
                      <button 
                        className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-500 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                        onClick={handleClearChat}
                      >
                        <Trash2 size={14} />
                        <span>Clear Chat Permanently</span>
                      </button>
                      <div className="h-px bg-gray-100 my-1"></div>
                      <div className="px-4 py-2 text-[10px] text-gray-400 font-medium">
                        <div className="flex items-center gap-1.5 text-emerald-600 font-bold mb-0.5">
                          <ShieldCheck size={12} />
                          <span>End-to-End Encrypted</span>
                        </div>
                        Permanent Cleanup
                      </div>
                    </div>
                  )}
                </div>

                <button 
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-1.5 active:scale-95 cursor-pointer"
                  title="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <MessageList 
              messages={activeChatMessages}
              activeContextMenu={activeContextMenu}
              setActiveContextMenu={setActiveContextMenu}
              setEditingMessageId={setEditingMessageId}
              setMessageText={setMessageText}
              handleDeleteMessage={handleDeleteMessage}
              chatEndRef={chatEndRef}
              onImageClick={(url) => setPreviewImageModal(url)}
            />

            {/* Input Area (Instant Keyboard Focus on Touch) */}
            <div className="w-full shrink-0 p-3.5 bg-[#F8F9FB] border-t border-gray-200 z-20 relative" style={{ transform: keyboardOffset > 0 ? `translateY(-${keyboardOffset}px)` : 'none', transition: 'none' }}>
              
              {editingMessageId && (
                <div className="flex justify-between items-center mb-2 px-2">
                  <span className="text-xs font-bold text-indigo-500">Editing message...</span>
                  <button type="button" onClick={() => { setEditingMessageId(null); setMessageText(''); }} className="text-xs font-bold text-gray-500 hover:text-red-500 transition-colors">Cancel</button>
                </div>
              )}

              {showEmojiPicker && (
                <div className="absolute bottom-[75px] left-3 mb-2 z-50 shadow-2xl rounded-2xl overflow-hidden">
                  <GlobalEmojiPicker 
                    onEmojiClick={(emoji) => setMessageText(prev => prev + emoji)} 
                  />
                </div>
              )}

              {/* Hidden file input for media attachments */}
              <input 
                type="file" 
                ref={mediaFileInputRef} 
                className="hidden" 
                accept="image/*,video/*" 
                onChange={handleMediaSelect} 
              />

              {/* Live Voice Recording UI Bar */}
              {isRecordingAudio ? (
                <div className="flex items-center gap-3 w-full h-11 bg-[#E8EBF2] shadow-[inset_3px_3px_6px_#d1d4d9,_inset_-3px_-3px_6px_#ffffff] rounded-full px-4 animate-in fade-in duration-150">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
                  <span className="text-xs font-mono font-bold text-red-600">
                    Recording: {Math.floor(recordingSeconds / 60)}:{(recordingSeconds % 60) < 10 ? '0' : ''}{recordingSeconds % 60}
                  </span>
                  
                  <div className="flex-1 flex justify-center">
                    <span className="text-[11px] text-gray-500 font-semibold">Speaking...</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => stopVoiceRecording(true)}
                    className="p-1.5 rounded-full text-gray-500 hover:text-red-600 hover:bg-red-100 transition-all cursor-pointer"
                    title="Cancel"
                  >
                    <Trash2 size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => stopVoiceRecording(false)}
                    className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-white shadow-md hover:bg-red-600 active:scale-95 transition-all cursor-pointer"
                    title="Send Voice Note"
                  >
                    <Send size={14} className="ml-0.5" />
                  </button>
                </div>
              ) : (
                /* Standard Message Composer Form */
                <form onSubmit={handleSendMessage} autoComplete="off" noValidate data-form-type="other" data-lpignore="true" className="flex items-center gap-2.5">
                  <button 
                    type="button" 
                    disabled={isUploadingMedia}
                    onClick={() => mediaFileInputRef.current?.click()}
                    className="p-2.5 rounded-full bg-[#E8EBF2] shadow-[3px_3px_8px_#d1d4d9,_-3px_-3px_8px_#ffffff] text-gray-500 hover:text-indigo-500 transition-all shrink-0 active:scale-95 cursor-pointer"
                    title="Attach Media"
                  >
                    {isUploadingMedia ? (
                      <div className="w-4 h-4 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                    ) : (
                      <Paperclip size={17} />
                    )}
                  </button>

                  <div 
                    className="flex-1 relative flex items-center h-11 rounded-full bg-[#E8EBF2] shadow-[inset_3px_3px_6px_#d1d4d9,_inset_-3px_-3px_6px_#ffffff] px-3.5 cursor-text"
                    onTouchStart={() => messageInputRef.current?.focus()}
                    onClick={() => messageInputRef.current?.focus()}
                  >
                    <input
                      ref={messageInputRef}
                      value={messageText}
                      onChange={(e) => handleTyping(e.target.value)}
                      type="text"
                      name="seenly_chat_msg"
                      id="seenly_chat_msg"
                      autoComplete="one-time-code"
                      autoCorrect="off"
                      autoCapitalize="sentences"
                      spellCheck={false}
                      data-lpignore="true"
                      data-form-type="other"
                      data-1p-ignore="true"
                      data-bwignore="true"
                      enterKeyHint="send"
                      inputMode="text"
                      placeholder="Type a message..."
                      className="w-full bg-transparent border-none focus:outline-none text-xs font-semibold text-gray-700 placeholder-gray-400 cursor-text"
                    />
                    <button 
                      type="button" 
                      onClick={(e) => { e.stopPropagation(); setShowEmojiPicker(!showEmojiPicker); }} 
                      className={`transition-colors ml-1.5 p-1 cursor-pointer ${showEmojiPicker ? 'text-amber-500' : 'text-gray-400 hover:text-amber-500'}`}
                    >
                      <Smile size={17} />
                    </button>
                  </div>

                  {messageText.trim() ? (
                    <button 
                      type="submit" 
                      onMouseDown={(e) => e.preventDefault()}
                      onTouchEnd={(e) => {
                        e.preventDefault();
                        handleSendMessage();
                        messageInputRef.current?.focus();
                      }}
                      className="w-11 h-11 rounded-full bg-indigo-500 flex items-center justify-center text-white shadow-[0_6px_12px_rgba(99,102,241,0.3)] hover:bg-indigo-600 transition-all shrink-0 active:scale-95 cursor-pointer"
                      title="Send Message"
                    >
                      <Send size={16} className="ml-0.5" />
                    </button>
                  ) : (
                    <button 
                      type="button" 
                      onClick={startVoiceRecording}
                      className="w-11 h-11 rounded-full bg-[#E8EBF2] shadow-[3px_3px_8px_#d1d4d9,_-3px_-3px_8px_#ffffff] flex items-center justify-center text-gray-500 hover:text-indigo-500 transition-all shrink-0 active:scale-95 cursor-pointer"
                      title="Record Voice Note"
                    >
                      <Mic size={17} />
                    </button>
                  )}
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
