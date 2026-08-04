/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Paperclip, Smile, Search, MoreVertical, Phone, Video, 
  Check, CheckCheck, ArrowLeft, Mic, Menu, Lock, Unlock, Plus, Camera
} from 'lucide-react';
import GlobalEmojiPicker from './GlobalEmojiPicker';
import { generateKeyPair, exportPublicKey, importPublicKey, deriveSharedSecret, encryptMessage, decryptMessage } from './cryptoHelper';
import './WebRTCVideoCall.js';
import { supabase } from '../supabase';

const MessageList = React.memo(({ messages, activeContextMenu, setActiveContextMenu, setEditingMessageId, setMessageText, handleDeleteMessage, chatEndRef }) => {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-5 custom-scrollbar bg-transparent relative z-10">
      {messages.map((msg, idx) => (
        <div key={msg.id || idx} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[75%] rounded-[24px] px-4 py-3 relative group ${
            msg.sender === 'me' 
              ? 'bg-indigo-500 text-white rounded-tr-sm shadow-[0_8px_15px_rgba(99,102,241,0.25)]' 
              : 'bg-white text-gray-700 rounded-tl-sm shadow-[5px_5px_15px_rgba(0,0,0,0.05),-5px_-5px_15px_rgba(255,255,255,0.8)]'
          }`}>
            {msg.sender === 'me' && (
              <button 
                onClick={() => setActiveContextMenu(activeContextMenu === msg.id ? null : msg.id)}
                className="absolute -left-6 top-2 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600 transition-all"
              >
                <MoreVertical size={16} />
              </button>
            )}
            
            {activeContextMenu === msg.id && msg.sender === 'me' && (
              <div className="absolute -left-28 top-6 bg-white shadow-xl rounded-xl border border-gray-100 py-1 z-50 text-gray-700 w-24">
                <button 
                  className="w-full text-left px-3 py-1.5 text-xs font-semibold hover:bg-gray-50 hover:text-indigo-600 transition-colors"
                  onClick={() => {
                    setEditingMessageId(msg.id);
                    setMessageText(msg.text);
                    setActiveContextMenu(null);
                  }}
                >
                  Edit
                </button>
                <button 
                  className="w-full text-left px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors"
                  onClick={() => handleDeleteMessage(msg.id)}
                >
                  Delete
                </button>
              </div>
            )}
            
            <p className="text-[14.5px] leading-relaxed font-medium">{msg.text}</p>
            <div className={`text-[10px] mt-1 flex items-center gap-1 justify-end ${msg.sender === 'me' ? 'text-indigo-100' : 'text-gray-400'}`}>
              {msg.time}
              {msg.sender === 'me' && (
                <span>
                  {msg.status === 'sent' && <Check size={12} className="text-indigo-200" />}
                  {msg.status === 'delivered' && <CheckCheck size={12} className="text-indigo-200" />}
                  {msg.status === 'read' && <CheckCheck size={12} className="text-blue-400" />}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
      <div ref={chatEndRef}></div>
    </div>
  );
}, (prevProps, nextProps) => {
  return prevProps.messages === nextProps.messages && prevProps.activeContextMenu === nextProps.activeContextMenu;
});

export default function ChatMessenger({ onClose, adminData }) {
  const [activeChat, setActiveChat] = useState(null); 
  const [messageText, setMessageText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState({});
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [e2eActive, setE2eActive] = useState(false);
  const [groupE2eEnabled, setGroupE2eEnabled] = useState(true);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [incomingCallerId, setIncomingCallerId] = useState(null);
  const [callType, setCallType] = useState('video');
  const [typingUsers, setTypingUsers] = useState({});
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [activeContextMenu, setActiveContextMenu] = useState(null);

  const chatEndRef = useRef(null);
  const myKeyRef = useRef(null);
  const sharedKeyRef = useRef(null);
  const chatWsRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const myUserId = useRef(
    localStorage.getItem('adminId') || (function() {
      const id = Math.random().toString(36).substring(7);
      localStorage.setItem('adminId', id);
      return id;
    })()
  );

  // Initialize Golang Chat WebSocket
  useEffect(() => {
    const wsUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
      ? 'ws://localhost:8081/ws/chat' 
      : 'wss://seenly-go-engine.onrender.com/ws/chat';

    const socket = new WebSocket(wsUrl);
    chatWsRef.current = socket;

    socket.onopen = () => {
      console.log('Golang Chat WebSocket connected for real-time messaging');
      const adminId = localStorage.getItem('adminId') || myUserId.current;
      socket.send(JSON.stringify({ type: 'identify', sender_id: adminId }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const adminId = localStorage.getItem('adminId') || myUserId.current;

        if (data.type === 'new_message') {
          const m = data.payload;
          if (m.sender_id === adminId) return;

          const formatted = {
            id: m.id,
            text: m.content,
            sender: "them",
            time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: m.status,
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

          setChats(prev => prev.map(c => c.id === m.chat_id ? { ...c, lastMessage: m.content, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) } : c));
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
          const { chatId, readerId } = data.payload;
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
          if (data.payload.userId === adminId) return;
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
          // It's a WebRTC signal!
          if (data.type === 'call_offer' && data.target_id === adminId) {
            setCallType(data.call_type || 'video');
            setIsIncomingCall(true);
            setIncomingCallerId(data.sender_id);
            setShowVideoCall(true);
            window.dispatchEvent(new CustomEvent('incoming-call')); // Force parent app to switch tab
            // Wait for component to mount then dispatch
            setTimeout(() => {
              window.dispatchEvent(new CustomEvent('webrtc-signal', { detail: data }));
            }, 600);
          } else {
            window.dispatchEvent(new CustomEvent('webrtc-signal', { detail: data }));
          }
        }
      } catch (err) {
        console.error('Error parsing chat ws message', err);
      }
    };

    const handleWebrtcSend = (e) => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(e.detail));
      }
    };
    window.addEventListener('webrtc-send', handleWebrtcSend);

    socket.onclose = () => {
      console.log('WebSocket disconnected, attempting reconnect...');
      setTimeout(() => {
        if (chatWsRef.current?.readyState === WebSocket.CLOSED) {
          const newSocket = new WebSocket(wsUrl);
          newSocket.onopen = socket.onopen;
          newSocket.onmessage = socket.onmessage;
          newSocket.onclose = socket.onclose;
          chatWsRef.current = newSocket;
        }
      }, 3000);
    };

    return () => {
      window.removeEventListener('webrtc-send', handleWebrtcSend);
      if (socket.readyState === WebSocket.OPEN) socket.close();
    };
  }, []);

  // Sync user profile with Supabase on mount
  useEffect(() => {
    const syncProfile = async () => {
      const adminId = localStorage.getItem('adminId') || myUserId.current;
      const userName = localStorage.getItem('userName') || 'Guest User';
      let userHandle = adminData?.username || adminData?.email?.split('@')[0] || `user_${adminId.substring(0, 8)}`;
      userHandle = userHandle.replace('@', '').toLowerCase();
      const userAvatar = adminData?.avatar_url || '';

      const { error } = await supabase.from('profiles').upsert({
        id: adminId,
        username: userHandle,
        display_name: userName,
        avatar_url: userAvatar,
        last_seen: new Date().toISOString()
      });
      if (error) console.error('Error syncing profile with Supabase:', error);
    };

    syncProfile().then(() => {
      fetchChats();
    });
  }, []);

  // Fetch all chats for the user
  const fetchChats = async () => {
    const adminId = localStorage.getItem('adminId') || myUserId.current;
    
    // Get chat IDs
    const { data: partData, error: partError } = await supabase
      .from('chat_participants')
      .select('chat_id')
      .eq('user_id', adminId);

    if (partError || !partData) return;
    const chatIds = partData.map(c => c.chat_id);

    if (chatIds.length === 0) {
      setChats([]);
      return;
    }

    // Fetch chat metadata
    const { data: chatsMeta, error: chatsError } = await supabase
      .from('chats')
      .select('id, is_group, created_at')
      .in('id', chatIds);

    if (chatsError || !chatsMeta) return;

    // Fetch participants info
    const { data: participants, error: peError } = await supabase
      .from('chat_participants')
      .select('chat_id, user_id, profiles(display_name, username, avatar_url)')
      .in('chat_id', chatIds);

    if (peError) return;

    const list = [];
    const processedChatIds = new Set();
    
    for (const chat of chatsMeta) {
      if (processedChatIds.has(chat.id)) continue;
      processedChatIds.add(chat.id);
      
      const others = participants.filter(p => p.chat_id === chat.id && p.user_id !== adminId);
      const firstOther = others[0] || {};
      const profile = firstOther.profiles || {};

      // Get last message
      const { data: lastMsgs } = await supabase
        .from('messages')
        .select('content, created_at, status, sender_id')
        .eq('chat_id', chat.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const lastMsg = lastMsgs && lastMsgs[0] ? lastMsgs[0] : null;

      list.push({
        id: chat.id,
        name: chat.is_group ? "Group Chat" : (profile.display_name || "Guest User"),
        username: profile.username || "unknown",
        avatar: profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.display_name || 'U')}`,
        status: "offline", // default, updated via presence events
        lastMessage: lastMsg ? lastMsg.content : "No messages yet",
        time: lastMsg ? new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "",
        unread: 0,
        isTyping: false,
        otherUserId: firstOther.user_id
      });
    }

    setChats(list);
  };

  // Fetch messages for selected chat and subscribe to updates
  useEffect(() => {
    if (!activeChat) return;

    const adminId = localStorage.getItem('adminId') || myUserId.current;

    // Fetch messages history
    const loadMessages = async () => {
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
        time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: m.status,
        e2ee: m.is_e2ee
      }));

      setMessages(prev => ({
        ...prev,
        [activeChat]: formatted
      }));

      // Mark unseen as read
      const unreadIds = data.filter(m => m.sender_id !== adminId && m.status !== 'read').map(m => m.id);
      if (unreadIds.length > 0) {
        await supabase.from('messages').update({ status: 'read' }).in('id', unreadIds);
        if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) {
          chatWsRef.current.send(JSON.stringify({
            type: 'read_receipt',
            payload: { chatId: activeChat, readerId: adminId }
          }));
        }
      }
    };

    loadMessages();
  }, [activeChat]);

  // Search users dynamically on Supabase
  useEffect(() => {
    const search = async () => {
      const cleanVal = searchQuery.replace('@', '').trim().toLowerCase();
      if (!cleanVal) {
        setSearchResults([]);
        return;
      }

      const adminId = localStorage.getItem('adminId') || myUserId.current;
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .or(`username.ilike.%${cleanVal}%,display_name.ilike.%${cleanVal}%`)
        .neq('id', adminId)
        .limit(10);

      if (!error && data) {
        setSearchResults(data);
      }
    };

    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Open or Create DM with user
  const startChatWithUser = async (otherUser) => {
    const adminId = localStorage.getItem('adminId') || myUserId.current;
    
    // Check if DM exists
    const { data: myCP } = await supabase.from('chat_participants').select('chat_id').eq('user_id', adminId);
    const { data: otherCP } = await supabase.from('chat_participants').select('chat_id').eq('user_id', otherUser.id);

    const myIds = (myCP || []).map(c => c.chat_id);
    const otherIds = (otherCP || []).map(c => c.chat_id);
    const common = myIds.filter(id => otherIds.includes(id));

    if (common.length > 0) {
      setActiveChat(common[0]);
      setSearchQuery('');
      return;
    }

    // Create new chat
    const { data: newChat, error } = await supabase
      .from('chats')
      .insert({ is_group: false })
      .select()
      .single();

    if (error || !newChat) return;

    // Add participants
    await supabase.from('chat_participants').insert([
      { chat_id: newChat.id, user_id: adminId },
      { chat_id: newChat.id, user_id: otherUser.id }
    ]);

    const newChatObj = {
      id: newChat.id,
      name: otherUser.display_name || "Guest User",
      username: otherUser.username,
      avatar: otherUser.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(otherUser.display_name || 'U')}`,
      status: "online",
      lastMessage: "No messages yet",
      time: "",
      unread: 0,
      isTyping: false,
      otherUserId: otherUser.id
    };

    setChats(prev => [newChatObj, ...prev]);
    setActiveChat(newChat.id);
    setSearchQuery('');
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeChat]);

  useEffect(() => {
    const handleEndCall = () => {
      setShowVideoCall(false);
      setIsIncomingCall(false);
      setIncomingCallerId(null);
    };
    window.addEventListener('end-call', handleEndCall);
    return () => window.removeEventListener('end-call', handleEndCall);
  }, []);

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

  useEffect(() => {
    window.history.pushState({ modal: 'messenger' }, '');
  }, []);

  useEffect(() => {
    if (activeChat) {
      window.history.pushState({ modal: 'active_chat' }, '');
    }
  }, [activeChat]);

  const handleTyping = (text) => {
    setMessageText(text);
    
    const adminId = localStorage.getItem('adminId') || myUserId.current;

    if (activeChat && chatWsRef.current?.readyState === WebSocket.OPEN) {
      chatWsRef.current.send(JSON.stringify({
        type: 'typing',
        payload: { userId: adminId, chatId: activeChat, typing: true }
      }));

      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        if (chatWsRef.current?.readyState === WebSocket.OPEN) {
          chatWsRef.current.send(JSON.stringify({
            type: 'typing',
            payload: { userId: adminId, chatId: activeChat, typing: false }
          }));
        }
      }, 1500);
    }
  };

  const handleDeleteMessage = async (msgId) => {
    const { error } = await supabase.from('messages').delete().eq('id', msgId);
    if (!error) {
      setMessages(prev => ({
        ...prev,
        [activeChat]: (prev[activeChat] || []).filter(m => m.id !== msgId)
      }));
      if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) {
        chatWsRef.current.send(JSON.stringify({
          type: 'delete_message',
          payload: { id: msgId, chat_id: activeChat }
        }));
      }
    }
    setActiveContextMenu(null);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !activeChat) return;

    const adminId = localStorage.getItem('adminId') || myUserId.current;

    if (editingMessageId) {
      const { error } = await supabase
        .from('messages')
        .update({ content: messageText })
        .eq('id', editingMessageId);
      
      if (!error) {
        setMessages(prev => ({
          ...prev,
          [activeChat]: (prev[activeChat] || []).map(m => m.id === editingMessageId ? { ...m, text: messageText } : m)
        }));
        
        if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) {
          chatWsRef.current.send(JSON.stringify({
            type: 'edit_message',
            payload: { id: editingMessageId, chat_id: activeChat, content: messageText }
          }));
        }
      }
      setEditingMessageId(null);
      setMessageText('');
      return;
    }

    const { data: newMsg, error } = await supabase
      .from('messages')
      .insert({
        chat_id: activeChat,
        sender_id: adminId,
        content: messageText,
        is_e2ee: false,
        status: 'sent'
      })
      .select()
      .single();

    if (error || !newMsg) return;

    const formatted = {
      id: newMsg.id,
      text: newMsg.content,
      sender: "me",
      time: new Date(newMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: newMsg.status,
      e2ee: newMsg.is_e2ee
    };

    setMessages(prev => ({
      ...prev,
      [activeChat]: [...(prev[activeChat] || []), formatted]
    }));

    // Update last message in active chat list
    setChats(prev => prev.map(c => c.id === activeChat ? { ...c, lastMessage: messageText, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) } : c));

    // Broadcast new message over Golang WebSocket
    if (chatWsRef.current && chatWsRef.current.readyState === WebSocket.OPEN) {
      chatWsRef.current.send(JSON.stringify({
        type: 'new_message',
        payload: newMsg
      }));
    }

    setMessageText('');
    setShowEmojiPicker(false);
  };

  const activeChatData = chats.find(c => c.id === activeChat);
  const activeChatMessages = messages[activeChat] || [];
  const filteredChats = chats.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Floating background elements generation
  const floatingObjects = Array.from({ length: 15 }).map((_, i) => ({
    id: i,
    type: ['circle', 'square', 'capsule'][Math.floor(Math.random() * 3)],
    size: Math.random() * 60 + 30,
    top: Math.random() * 100,
    left: Math.random() * 100,
    delay: Math.random() * 5,
    duration: Math.random() * 10 + 10,
    color: ['bg-purple-500', 'bg-blue-500', 'bg-indigo-500', 'bg-cyan-400'][Math.floor(Math.random() * 4)]
  }));

  const isOtherUserTyping = activeChatData && typingUsers[Object.keys(typingUsers).find(id => id !== myUserId.current)];

  const isAuthenticated = adminData && (adminData.id || adminData._id || adminData.username);

  if (!isAuthenticated) {
    return (
      <div className="w-full h-full bg-[#121212] flex flex-col items-center justify-center text-white">
        <Lock size={64} className="text-[#3A125E] mb-6 animate-pulse" />
        <h2 className="text-3xl font-black text-[#E1FF01] mb-2 uppercase tracking-wide">Access Denied</h2>
        <p className="text-gray-400 mb-8 max-w-[300px] text-center font-medium leading-relaxed">
          Ghost users are not allowed. Please <span className="text-white">login or setup your profile</span> to access the messenger.
        </p>
        <button 
          onClick={onClose}
          className="px-8 py-3 bg-[#E1FF01] text-black font-black uppercase text-sm rounded-full shadow-[0_0_15px_rgba(225,255,1,0.5)] active:scale-95 transition-all"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#F0F2F5] overflow-hidden font-sans text-gray-800 flex flex-col justify-center items-center">
      
      {/* 3D Floating Objects Background (Claymorphism/Neumorphism) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {floatingObjects.map(obj => (
          <div 
            key={obj.id}
            className={`absolute ${obj.color} opacity-20 shadow-[10px_10px_30px_rgba(0,0,0,0.1),-10px_-10px_30px_rgba(255,255,255,0.8)] backdrop-blur-3xl`}
            style={{
              width: `${obj.size}px`, 
              height: `${obj.type === 'capsule' ? obj.size * 2 : obj.size}px`,
              top: `${obj.top}%`, 
              left: `${obj.left}%`,
              borderRadius: obj.type === 'square' ? '24px' : '9999px',
              animation: `float ${obj.duration}s ease-in-out infinite alternate`,
              animationDelay: `${obj.delay}s`
            }}
          ></div>
        ))}
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full h-full flex flex-col overflow-hidden">
        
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

        {!activeChat ? (
          /* --- CHAT LIST VIEW --- */
          <div className="flex flex-col h-full w-full bg-white/40 backdrop-blur-xl animate-in slide-in-from-left-4 duration-300">
            {/* Header */}
            <div className="px-5 py-4 flex items-center justify-between z-20 sticky top-0 bg-transparent">
              <h1 className="text-2xl font-black tracking-tight text-gray-800">Messages</h1>
              <div className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-lg cursor-pointer">
                <img src={adminData?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(adminData?.name || adminData?.username || 'U')}&background=random`} alt="My Profile" className="w-full h-full rounded-full border-2 border-white object-cover" />
              </div>
            </div>

            {/* Search */}
            <div className="px-5 mb-4 relative z-20">
              <div className="relative flex items-center w-full h-12 rounded-2xl bg-blue-500/10 backdrop-blur-xl border border-blue-200/50 px-4 shadow-sm">
                <Search size={18} className="text-blue-400 shrink-0" />
                <input 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  type="text" 
                  placeholder="Search by name or @username..."
                  className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-sm font-semibold text-gray-800 placeholder-blue-300 ml-3"
                />
              </div>
            </div>

            {/* Chats & Search Results List */}
            <div className="flex-1 overflow-y-auto px-5 pb-24 space-y-4 custom-scrollbar relative z-10">
              
              {/* Dynamic Search Results */}
              {searchQuery && searchResults.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-[12px] font-bold text-gray-500 tracking-wider uppercase mb-1">People</h4>
                  {searchResults.map((user) => (
                    <div 
                      key={user.id}
                      className="flex items-center gap-4 p-4 rounded-[28px] bg-indigo-50/50 border border-indigo-100/50 cursor-pointer hover:bg-indigo-50 transition-all duration-300"
                      onClick={() => startChatWithUser(user)}
                    >
                      <img src={user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.display_name || 'U')}`} alt={user.display_name} className="w-12 h-12 rounded-full object-cover shadow-sm" />
                      <div>
                        <h3 className="text-[14px] font-bold text-gray-800">{user.display_name || 'Guest User'}</h3>
                        <p className="text-[11px] text-gray-400">@{user.username}</p>
                      </div>
                    </div>
                  ))}
                  <div className="h-px bg-gray-200/50 my-4"></div>
                </div>
              )}

              {/* Active Chats List */}
              {filteredChats.map((chat) => (
                <div 
                  key={chat.id}
                  className="flex items-center gap-4 p-4 rounded-[28px] bg-[#E8EBF2] shadow-[inset_5px_5px_10px_#d1d4d9,_inset_-5px_-5px_10px_#ffffff] cursor-pointer hover:shadow-[8px_8px_16px_#d1d4d9,_-8px_-8px_16px_#ffffff] transition-all duration-300 group"
                  onClick={() => setActiveChat(chat.id)}
                >
                  <div className="relative shrink-0">
                    <img src={chat.avatar} alt={chat.name} className="w-14 h-14 rounded-full object-cover shadow-sm" />
                    {onlineUsers.includes(chat.otherUserId) && (
                      <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-400 border-2 border-[#E8EBF2] rounded-full"></div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <h3 className="text-[15px] font-bold text-gray-800 truncate pr-2 group-hover:text-indigo-600 transition-colors">{chat.name}</h3>
                      <span className="text-[11px] font-semibold text-gray-400 whitespace-nowrap">{chat.time}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <p className={`text-[13px] font-medium truncate pr-2 ${chat.unread ? 'text-gray-700' : 'text-gray-400'}`}>
                        {isOtherUserTyping && chat.id === activeChat ? <span className="text-indigo-500 italic">typing...</span> : chat.lastMessage}
                      </p>
                      {chat.unread > 0 && (
                        <div className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] font-bold text-white shadow-[0_4px_10px_rgba(99,102,241,0.4)]">
                          {chat.unread}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {filteredChats.length === 0 && !searchQuery && (
                <div className="text-center py-10">
                  <p className="text-sm text-gray-400 font-medium">No chats found. Search someone to start chatting!</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* --- ACTIVE CHAT VIEW --- */
          <div className="flex flex-col h-full w-full bg-[#E8EBF2] relative animate-in slide-in-from-right-4 duration-300">
            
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
            <div className="px-4 py-3 bg-white/80 backdrop-blur-md border-b border-gray-200/50 shadow-sm flex items-center justify-between z-20 sticky top-0">
              <div className="flex items-center gap-3">
                <div 
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => {
                    if (activeChatData?.username) {
                      window.dispatchEvent(new CustomEvent('open-profile', { detail: activeChatData.username.replace('@', '') }));
                      onClose();
                    }
                  }}
                >
                  <img src={activeChatData?.avatar} alt={activeChatData?.name} className="w-10 h-10 rounded-full object-cover shadow-sm group-hover:ring-2 ring-indigo-400 transition-all" />
                  <div className="flex flex-col group-hover:opacity-80 transition-opacity">
                    <span className="text-[15px] font-bold text-gray-800 leading-tight truncate max-w-[140px]">{activeChatData?.name}</span>
                    <span className="text-[11px] font-medium text-gray-500 leading-tight flex items-center gap-1">
                      <span className="text-gray-400">@{activeChatData?.username?.replace('@', '')}</span>
                      {isOtherUserTyping ? (
                        <>
                          <span>•</span>
                          <span className="text-indigo-500 font-semibold">Typing...</span>
                        </>
                      ) : (
                        <>
                          <span>•</span>
                          <span className={onlineUsers.includes(activeChatData?.otherUserId) ? 'text-green-500 font-semibold' : 'text-gray-400 font-medium'}>
                            {onlineUsers.includes(activeChatData?.otherUserId) ? 'Active Now' : 'Offline'}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button 
                  className="text-gray-400 hover:text-indigo-500 transition-colors" 
                  onClick={() => { setIsIncomingCall(false); setCallType('voice'); setShowVideoCall(true); }}
                >
                  <Phone size={20} />
                </button>
                <button 
                  className="text-gray-400 hover:text-indigo-500 transition-colors" 
                  onClick={() => { setIsIncomingCall(false); setCallType('video'); setShowVideoCall(true); }}
                >
                  <Video size={20} />
                </button>
                <button className="text-gray-400 hover:text-indigo-500 transition-colors"><MoreVertical size={20} /></button>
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
            />

            {/* Input Area */}
            <div className="w-full shrink-0 p-4 bg-[#F8F9FB] border-t border-gray-200 z-20 relative">
              
              {editingMessageId && (
                <div className="flex justify-between items-center mb-2 px-2">
                  <span className="text-xs font-bold text-indigo-500">Editing message...</span>
                  <button type="button" onClick={() => { setEditingMessageId(null); setMessageText(''); }} className="text-xs font-bold text-gray-500 hover:text-red-500 transition-colors">Cancel</button>
                </div>
              )}

              {showEmojiPicker && (
                <div className="absolute bottom-[80px] left-4 mb-2 z-50">
                  <GlobalEmojiPicker 
                    onEmojiClick={(emoji) => setMessageText(prev => prev + emoji)} 
                  />
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                <button type="button" className="p-2.5 rounded-full bg-[#E8EBF2] shadow-[4px_4px_10px_#d1d4d9,_-4px_-4px_10px_#ffffff] text-gray-500 hover:text-indigo-500 transition-all shrink-0">
                  <Paperclip size={18} />
                </button>
                <div className="flex-1 relative flex items-center h-12 rounded-full bg-[#E8EBF2] shadow-[inset_4px_4px_8px_#d1d4d9,_inset_-4px_-4px_8px_#ffffff] px-4">
                  <input
                    value={messageText}
                    onChange={(e) => handleTyping(e.target.value)}
                    type="text"
                    placeholder="Type a message..."
                    className="w-full bg-transparent border-none focus:outline-none text-sm font-semibold text-gray-700 placeholder-gray-400"
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)} 
                    className={`transition-colors ml-2 ${showEmojiPicker ? 'text-yellow-500' : 'text-gray-400 hover:text-yellow-500'}`}
                  >
                    <Smile size={18} />
                  </button>
                </div>
                {messageText.trim() ? (
                  <button 
                    type="submit" 
                    className="w-12 h-12 rounded-full bg-indigo-500 flex items-center justify-center text-white shadow-[0_8px_15px_rgba(99,102,241,0.3)] hover:bg-indigo-600 hover:shadow-[0_4px_8px_rgba(99,102,241,0.2)] transition-all shrink-0 transform active:scale-95"
                  >
                    <Send size={18} className="ml-1" />
                  </button>
                ) : (
                  <button 
                    type="button" 
                    className="w-12 h-12 rounded-full bg-[#E8EBF2] shadow-[4px_4px_10px_#d1d4d9,_-4px_-4px_10px_#ffffff] flex items-center justify-center text-gray-500 hover:text-indigo-500 transition-all shrink-0 transform active:scale-95"
                  >
                    <Mic size={18} />
                  </button>
                )}
              </form>
            </div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes float {
          0% { transform: translateY(0) rotate(0deg) scale(1); }
          50% { transform: translateY(-30px) rotate(10deg) scale(1.05); }
          100% { transform: translateY(20px) rotate(-10deg) scale(0.95); }
        }
      `}} />
    </div>
  );
}
