import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Paperclip, Smile, Search, MoreVertical, Phone, Video, 
  Check, CheckCheck, ArrowLeft, Mic, Menu, Lock, Unlock, Plus, Camera
} from 'lucide-react';
import GlobalEmojiPicker from './GlobalEmojiPicker';
import { generateKeyPair, exportPublicKey, importPublicKey, deriveSharedSecret, encryptMessage, decryptMessage } from './cryptoHelper';
import './WebRTCVideoCall.js';

export default function ChatMessenger({ onClose }) {
  const [activeChat, setActiveChat] = useState(null); 
  const [messageText, setMessageText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState({
    1: [
      { id: 1, text: "Hey! Did you check out the new WebRTC update? 🚀", sender: "other", time: "09:41 AM", status: "read" },
      { id: 2, text: "Yes! The full-frame video and glassmorphism looks absolutely insane! 🔥", sender: "me", time: "09:42 AM", status: "read" },
      { id: 3, text: "Wait till you see the E2EE encryption in action. It's fully secure. 🔒", sender: "other", time: "09:45 AM", status: "read" },
      { id: 4, text: "Let's test the voice call feature now!", sender: "me", time: "09:46 AM", status: "delivered" }
    ],
    2: [
      { id: 1, text: "Are we still on for the meeting today?", sender: "other", time: "Yesterday", status: "read" }
    ]
  });
  const [e2eActive, setE2eActive] = useState(false);
  const [groupE2eEnabled, setGroupE2eEnabled] = useState(true);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [callType, setCallType] = useState('video');

  const [chats, setChats] = useState([
    {
      id: 1,
      name: "Preetam Singh Yadav",
      username: "preet_yadav",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
      status: "online",
      lastMessage: "Bhai, naya ultra-premium UI kaisa lag raha hai?",
      time: "10:42 AM",
      unread: 2,
      isTyping: false
    }
  ]);

  const [messages, setMessages] = useState({
    1: [
      { id: 1, text: "Bhai, backend pe offline data JSON set kar diya h.", sender: "me", time: "10:30 AM", status: "read" },
      { id: 2, text: "Sahi h. UI me thoda claymorphism daalna with floating objects.", sender: "them", time: "10:35 AM", status: "read" },
    ]
  });

  const chatEndRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const myKeyRef = useRef(null);
  const sharedKeyRef = useRef(null);
  const myUserId = useRef(Math.random().toString(36).substring(7));

  // Initialize Golang WebSocket Pipeline & E2EE Keys
  useEffect(() => {
    // 1. Generate E2EE Keys for this session
    generateKeyPair().then(keyPair => {
      myKeyRef.current = keyPair;
      console.log('E2EE Keys Generated (Native WebCrypto)');
      
      // 2. Connect to Pipeline
      socketRef.current = new WebSocket('ws://localhost:8080/ws');
      
      socketRef.current.onopen = async () => {
        console.log('Connected to Golang WebSocket Pipeline');
        // Announce presence
        socketRef.current.send(JSON.stringify({
          type: 'status',
          sender_id: myUserId.current,
          data: { status: 'online' }
        }));

        // Send Public Key for E2EE Exchange
        const pubKeyBase64 = await exportPublicKey(myKeyRef.current.publicKey);
        socketRef.current.send(JSON.stringify({
          type: 'key_exchange',
          sender_id: myUserId.current,
          data: pubKeyBase64
        }));
      };

      socketRef.current.onmessage = async (event) => {
        try {
          const payload = JSON.parse(event.data);
          
          if (payload.type === 'key_exchange' && payload.sender_id !== myUserId.current) {
            // Received someone's public key! Let's derive the shared secret.
            const theirPublicKey = await importPublicKey(payload.data);
            sharedKeyRef.current = await deriveSharedSecret(myKeyRef.current.privateKey, theirPublicKey);
            setE2eActive(true);
            console.log('✅ E2EE Shared Secret Established with', payload.sender_id);
            
            // Auto-reply with our key if they just joined
            const pubKeyBase64 = await exportPublicKey(myKeyRef.current.publicKey);
            socketRef.current.send(JSON.stringify({
              type: 'key_exchange',
              sender_id: myUserId.current,
              data: pubKeyBase64
            }));
          } 
          else if (payload.type === 'chat_message' && payload.sender_id !== myUserId.current) {
            // payload.data is already an object because Go just passes through the JSON
            let msg = typeof payload.data === 'string' ? JSON.parse(payload.data) : payload.data;
            
            // Decrypt if E2EE is active
            if (msg.e2ee && sharedKeyRef.current) {
              console.log("🔒 Incoming Encrypted Ciphertext:", msg.text);
              msg.text = await decryptMessage(sharedKeyRef.current, msg.text);
              console.log("🔓 Decrypted to Plaintext:", msg.text);
            } else if (msg.e2ee) {
              msg.text = "🔒 [Encrypted Message - Key Missing]";
            }
            
            if (msg.sender === 'them' || msg.sender_id !== myUserId.current) {
              setMessages(prev => ({
                ...prev,
                [msg.channel_id || 1]: [...(prev[msg.channel_id || 1] || []), msg]
              }));
              setChats(prev => prev.map(c => c.id === (msg.channel_id || 1) ? { ...c, lastMessage: msg.text, time: msg.time, unread: (c.unread || 0) + 1 } : c));
              
              // Send Read Receipt (Blue Ticks)
              socketRef.current.send(JSON.stringify({
                type: 'message_read',
                target_id: payload.sender_id,
                data: { msg_id: msg.id, channel_id: msg.channel_id || 1 }
              }));
            }
          } 
          else if (payload.type === 'message_read') {
             let data = typeof payload.data === 'string' ? JSON.parse(payload.data) : payload.data;
             const { msg_id, channel_id } = data;
             setMessages(prev => {
                const chatMsgs = prev[channel_id] || [];
                return {
                  ...prev,
                  [channel_id]: chatMsgs.map(m => m.id === msg_id ? { ...m, status: 'read' } : m)
                };
             });
          }
          else if (payload.type === 'typing' && payload.sender_id !== myUserId.current) {
              setChats(prev => prev.map(c => c.id === 1 ? { ...c, isTyping: true } : c));
          } 
          else if (payload.type === 'stop_typing' && payload.sender_id !== myUserId.current) {
              setChats(prev => prev.map(c => c.id === 1 ? { ...c, isTyping: false } : c));
          }
        } catch (err) {
          console.error('Error handling pipeline event:', err);
        }
      };
    });

    return () => {
      if (socketRef.current) socketRef.current.close();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeChat]);

  useEffect(() => {
    const handleEndCall = () => setShowVideoCall(false);
    window.addEventListener('end-call', handleEndCall);
    return () => window.removeEventListener('end-call', handleEndCall);
  }, []);

  const handleTyping = (text) => {
    setMessageText(text);
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'typing',
        sender_id: myUserId.current
      }));
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current.send(JSON.stringify({
          type: 'stop_typing',
          sender_id: myUserId.current
        }));
      }, 1000);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !activeChat) return;

    const newMsg = {
      id: Date.now(),
      text: messageText,
      sender: "me",
      sender_id: myUserId.current,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: "sent",
      channel_id: activeChat,
      e2ee: e2eActive && groupE2eEnabled
    };

    // Broadcast message over pipeline (Encrypt if active)
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      let payloadMsg = { ...newMsg };
      if (payloadMsg.e2ee && sharedKeyRef.current) {
        payloadMsg.text = await encryptMessage(sharedKeyRef.current, messageText);
      }
      
      socketRef.current.send(JSON.stringify({
        type: 'chat_message',
        sender_id: myUserId.current,
        data: payloadMsg
      }));
    }

    // Update local UI (Plaintext for myself)
    setMessages(prev => ({
      ...prev,
      [activeChat]: [...(prev[activeChat] || []), newMsg]
    }));
    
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
        
        {!activeChat ? (
          /* --- CHAT LIST VIEW --- */
          <div className="flex flex-col h-full w-full bg-white/40 backdrop-blur-xl animate-in slide-in-from-left-4 duration-300">
            {/* Header */}
            <div className="px-5 pt-12 pb-4 flex items-center justify-between z-20 sticky top-0 bg-white/30 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <button onClick={onClose} className="p-2.5 rounded-2xl bg-white shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05),_5px_5px_15px_rgba(0,0,0,0.05),_-5px_-5px_15px_rgba(255,255,255,1)] text-gray-600 hover:text-indigo-600 transition-colors">
                  <ArrowLeft size={20} />
                </button>
                <h1 className="text-2xl font-black tracking-tight text-gray-800">Messages</h1>
              </div>
              <div className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500 shadow-lg cursor-pointer">
                <img src="https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80" alt="My Profile" className="w-full h-full rounded-full border-2 border-white object-cover" />
              </div>
            </div>

            {/* Search */}
            <div className="px-5 mb-4 relative z-20">
              <div className="relative flex items-center w-full h-12 rounded-2xl bg-[#E8EBF2] shadow-[inset_5px_5px_10px_#d1d4d9,_inset_-5px_-5px_10px_#ffffff] px-4">
                <Search size={18} className="text-gray-400 shrink-0" />
                <input 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  type="text" 
                  placeholder="Search chats..."
                  className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-sm font-medium text-gray-700 placeholder-gray-400 ml-3"
                />
              </div>
            </div>

            {/* Chats List */}
            <div className="flex-1 overflow-y-auto px-5 pb-24 space-y-4 custom-scrollbar relative z-10">
              {filteredChats.map((chat) => (
                <div 
                  key={chat.id}
                  className="flex items-center gap-4 p-4 rounded-[28px] bg-[#E8EBF2] shadow-[8px_8px_16px_#d1d4d9,_-8px_-8px_16px_#ffffff] cursor-pointer hover:shadow-[inset_5px_5px_10px_#d1d4d9,_inset_-5px_-5px_10px_#ffffff] transition-all duration-300 group"
                  onClick={() => setActiveChat(chat.id)}
                >
                  <div className="relative shrink-0">
                    <img src={chat.avatar} alt={chat.name} className="w-14 h-14 rounded-full object-cover shadow-sm" />
                    {chat.status === 'online' && (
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
                        {chat.isTyping ? <span className="text-indigo-500 italic">typing...</span> : chat.lastMessage}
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
            </div>
          </div>
        ) : (
          /* --- ACTIVE CHAT VIEW --- */
          <div className="flex flex-col h-full w-full bg-[#E8EBF2] relative animate-in slide-in-from-right-4 duration-300">
            {showVideoCall && (
              <webrtc-video-call myid={myUserId.current} targetid="1" call-type={callType}></webrtc-video-call>
            )}
            
            {/* Custom AI Generated Doodle Background (Dog, Cat, Giraffe, Camel, Protein, Chocolate) */}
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
            <div className="px-4 pt-10 pb-4 bg-white/60 backdrop-blur-xl border-b border-white/40 flex items-center justify-between z-20 shadow-sm sticky top-0">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setActiveChat(null)}
                  className="p-2.5 rounded-2xl bg-white shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05),_5px_5px_15px_rgba(0,0,0,0.05),_-5px_-5px_15px_rgba(255,255,255,1)] text-gray-600 hover:text-indigo-600 transition-colors"
                >
                  <ArrowLeft size={20} />
                </button>
                <div className="flex items-center gap-3">
                  <img src={activeChatData?.avatar} alt={activeChatData?.name} className="w-10 h-10 rounded-full object-cover shadow-sm" />
                  <div className="flex flex-col">
                    <span className="text-[15px] font-bold text-gray-800 leading-tight">{activeChatData?.name}</span>
                    <span className="text-[11px] font-semibold text-indigo-500 leading-tight">
                      {activeChatData?.isTyping ? 'Typing...' : 'Active Now'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {groupE2eEnabled ? (
                   <div onClick={() => setGroupE2eEnabled(false)} className="flex items-center gap-1 text-green-500 bg-green-50 px-2 py-1 rounded-full cursor-pointer hover:bg-green-100 transition-colors" title="E2EE Enabled (Click to disable)">
                     <Lock size={14} />
                     <span className="text-xs font-semibold">E2EE</span>
                   </div>
                ) : (
                   <div onClick={() => setGroupE2eEnabled(true)} className="flex items-center gap-1 text-gray-400 bg-gray-100 px-2 py-1 rounded-full cursor-pointer hover:bg-gray-200 transition-colors" title="E2EE Disabled (Click to enable)">
                     <Unlock size={14} />
                     <span className="text-xs font-semibold">Off</span>
                   </div>
                )}
                <button 
                  className="text-gray-400 hover:text-indigo-500 transition-colors" 
                  onClick={() => { setCallType('voice'); setShowVideoCall(true); }}
                >
                  <Phone size={20} />
                </button>
                <button 
                  className="text-gray-400 hover:text-indigo-500 transition-colors" 
                  onClick={() => { setCallType('video'); setShowVideoCall(true); }}
                >
                  <Video size={20} />
                </button>
                <button className="text-gray-400 hover:text-indigo-500 transition-colors"><MoreVertical size={20} /></button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-4 py-6 pb-24 space-y-5 custom-scrollbar bg-transparent relative z-10">
              {activeChatMessages.map((msg, idx) => (
                <div key={msg.id || idx} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-[24px] px-4 py-3 relative ${
                    msg.sender === 'me' 
                      ? 'bg-indigo-500 text-white rounded-tr-sm shadow-[0_8px_15px_rgba(99,102,241,0.25)]' 
                      : 'bg-white text-gray-700 rounded-tl-sm shadow-[5px_5px_15px_rgba(0,0,0,0.05),-5px_-5px_15px_rgba(255,255,255,0.8)]'
                  }`}>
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

            {/* Input Area (Claymorphic) */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-white/40 backdrop-blur-xl border-t border-white/50 z-20">
              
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
