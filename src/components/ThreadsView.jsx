/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Heart, MessageSquare, Repeat2, Send, MoreHorizontal, 
  ArrowLeft, CheckCircle2, ShieldAlert
} from 'lucide-react';

import VerifiedBadge from './VerifiedBadge';

const REAL_ADMIN_AVATAR = 'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png';

const resolveMediaUrl = (url, nameOrHandle = '') => {
  if (!url || typeof url !== 'string' || url === 'null' || url === 'undefined' || url.includes('placeholder')) {
    const cleanName = String(nameOrHandle || '').toLowerCase();
    if (cleanName.includes('preetam') || cleanName.includes('seenly') || cleanName.includes('vipno') || cleanName.includes('admin') || cleanName.includes('vidrohi')) {
      return REAL_ADMIN_AVATAR;
    }
    return '';
  }
  if (url.includes('photo-1500648767791')) {
    return REAL_ADMIN_AVATAR;
  }
  if (url.startsWith('http') || url.startsWith('//') || url.startsWith('data:')) return url;
  const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

export default function ThreadsView({ post, onClose, adminData, allUsers = [], onLikeToggle, isLiked, initialLikesCount, requireValidProfile, onCommentAdded }) {
  const getUserProfile = (userId, fallbackObj = {}) => {
    if (!userId) return fallbackObj;

    if (adminData && (userId === adminData.id || userId === adminData._id)) {
      return {
        name: adminData.name || fallbackObj.name,
        username: adminData.username || fallbackObj.username,
        avatar: adminData.avatar_url || fallbackObj.avatar,
        badge: adminData.badge_type || (adminData.is_verified ? 'blue' : fallbackObj.badge)
      };
    }

    const user = allUsers.find(u => u.id === userId || u._id === userId);
    if (!user) return fallbackObj;
    return {
      name: user.name || fallbackObj.name,
      username: user.username || fallbackObj.username,
      avatar: user.avatar_url || fallbackObj.avatar,
      badge: user.badge_type || (user.is_verified ? 'blue' : fallbackObj.badge)
    };
  };

  const [localLikeCount, setLocalLikeCount] = useState(initialLikesCount || post?.likes || 0);
  const [localIsLiked, setLocalIsLiked] = useState(isLiked);
  const [replyText, setReplyText] = useState('');
  
  // atoms -> list of top-level atoms (threads)
  // molecules -> object mapping atom ID to array of molecules (replies)
  const [atoms, setAtoms] = useState([]);
  const [molecules, setMolecules] = useState({});
  const [replyingToAtomId, setReplyingToAtomId] = useState(null);
  const wsRef = useRef(null);
  
  const API_URL = import.meta.env.VITE_GO_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:8081' : 'https://seenly-go-engine.onrender.com');

  useEffect(() => {
    if (!post) return;
    const postId = post.id || post._id;
    if (!postId) return;

    let wsUrl = API_URL.replace('http://', 'ws://').replace('https://', 'wss://');
    wsUrl = `${wsUrl}/ws/atoms?post_id=${postId}`;
    
    let ws = null;
    let reconnectTimeout = null;
    let isMounted = true;

    const connect = () => {
      if (!isMounted) return;
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'init' && msg.atoms) {
            const loadedAtoms = [];
            const loadedMolecules = {};
            
            msg.atoms.forEach(item => {
              if (!item.parent_id) {
                loadedAtoms.push(item);
              } else {
                if (!loadedMolecules[item.parent_id]) loadedMolecules[item.parent_id] = [];
                loadedMolecules[item.parent_id].push(item);
              }
            });
            
            setAtoms(loadedAtoms);
            setMolecules(loadedMolecules);
          } else if ((msg.type === 'new_atom' || msg.type === 'new_molecule') && msg.data) {
            if (!msg.data.parent_id) {
              setAtoms(prev => [...prev, msg.data]);
              if (onCommentAdded) onCommentAdded(msg.data);
            } else {
              setMolecules(prev => {
                const updated = { ...prev };
                if (!updated[msg.data.parent_id]) updated[msg.data.parent_id] = [];
                updated[msg.data.parent_id].push(msg.data);
                return updated;
              });
            }
          }
        } catch (e) {
          console.error("Error parsing atom msg", e);
        }
      };

      ws.onclose = () => {
        if (isMounted) {
          console.log("WebSocket disconnected. Reconnecting in 3s...");
          reconnectTimeout = setTimeout(connect, 3000);
        }
      };
      
      ws.onerror = (err) => {
        console.error("WebSocket error:", err);
        ws.close();
      };
    };

    connect();

    return () => {
      isMounted = false;
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (ws) ws.close();
    };
  }, [post, API_URL]);

  const handleSendAtomOrMolecule = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    
    if (requireValidProfile) {
      requireValidProfile(() => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          alert("Disconnected from live server. Please try again.");
          return;
        }

        const fallbackHandle = adminData?.username || adminData?.name?.toLowerCase().replace(/\s/g, '') || 'user';
        const msg = {
          type: replyingToAtomId ? 'new_molecule' : 'new_atom',
          data: {
            parent_id: replyingToAtomId || null,
            author_id: adminData?.id || adminData?._id || 'anon',
            author_name: adminData?.name || 'You',
            author_handle: fallbackHandle,
            avatar_url: adminData?.avatar_url || `https://ui-avatars.com/api/?name=${adminData?.name || 'U'}&background=random`,
            content: replyText
          }
        };

        wsRef.current.send(JSON.stringify(msg));
        setReplyText('');
        setReplyingToAtomId(null);
      });
    }
  };

  const handleLike = (e) => {
    e.stopPropagation();
    if (requireValidProfile) {
      requireValidProfile(() => {
        const newLikedState = !localIsLiked;
        setLocalIsLiked(newLikedState);
        setLocalLikeCount(prev => newLikedState ? prev + 1 : Math.max(0, prev - 1));
        if (onLikeToggle) onLikeToggle(post.id || post._id);
      });
    }
  };

  if (!post) return null;

  const fallbackHandle = (typeof post.author_name === 'string' ? post.author_name.trim().toLowerCase().replace(/\s+/g, '') : 'preetam');
  const profile = getUserProfile(post.author_id, {
    name: post.author_name || 'PREETAM SINGH',
    username: (post.author_id === adminData?.id ? (adminData?.username || adminData?.handle) : (post.author_handle || post.author_username)) || fallbackHandle,
    avatar: `https://ui-avatars.com/api/?name=${fallbackHandle}&background=random`,
    badge: null
  });
  
  const authorName = profile.name;
  const authorHandle = profile.username;
  const imageUrl = resolveMediaUrl(post.cover_image_url || post.image_url);

  return (
    <div className="fixed inset-0 z-[300] bg-white flex flex-col md:flex-row animate-in slide-in-from-right duration-300">
      
      <div className="w-full md:max-w-[600px] mx-auto h-full flex flex-col border-x border-gray-100 bg-white shadow-xl md:shadow-none">
        
        {/* Header */}
        <div className="flex items-center px-4 h-14 border-b border-gray-100 sticky top-0 bg-white/90 backdrop-blur-md z-50">
          <button onClick={onClose} className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
            <ArrowLeft size={20} className="text-black" />
          </button>
          <h2 className="ml-4 font-bold text-[17px] text-black">Atoms</h2>
        </div>

        {/* Scrollable Feed */}
        <div className="flex-1 overflow-y-auto hide-scrollbar pb-24">
          
          {/* Main Parent Post */}
          <div className="px-4 pt-4 pb-2">
            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <img 
                  src={profile.avatar || `https://ui-avatars.com/api/?name=${authorHandle}&background=random`} 
                  alt="Avatar" 
                  className="w-10 h-10 rounded-full object-cover shrink-0 cursor-pointer border border-gray-100"
                />
                <div className="w-[2px] bg-gray-200 flex-1 my-2 rounded-full min-h-[30px]"></div>
              </div>

              <div className="flex-1 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 cursor-pointer">
                    <span className="font-bold text-[15px] text-black leading-none">{authorName}</span>
                    {profile.badge && (
                      <VerifiedBadge 
                        type={profile.badge}
                        size={14} 
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-gray-500">
                    <MoreHorizontal size={18} className="cursor-pointer hover:bg-gray-100 rounded-full" />
                  </div>
                </div>

                <div className="mt-1 text-[15px] text-black leading-[1.5] whitespace-pre-wrap font-medium">
                  {post.content || post.title || 'Welcome to Atoms. Join the discussion!'}
                </div>

                {imageUrl && (
                  <div className="mt-3 rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 max-h-[400px]">
                    <img src={imageUrl} alt="Post media" className="w-full h-full object-contain" />
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-6 mt-3 text-gray-500">
                  <button onClick={handleLike} className={`flex items-center gap-1.5 transition-colors group ${localIsLiked ? 'text-red-500' : 'hover:text-red-500'}`}>
                    <div className="p-1.5 -ml-1.5 rounded-full group-hover:bg-red-50">
                      <Heart size={20} strokeWidth={2} className={localIsLiked ? 'fill-current' : ''} />
                    </div>
                    <span className="text-[13px] font-medium">{localLikeCount > 0 ? localLikeCount : ''}</span>
                  </button>
                  <button onClick={() => setReplyingToAtomId(null)} className={`flex items-center gap-1.5 transition-colors group ${replyingToAtomId === null ? 'text-blue-500' : 'hover:text-blue-500'}`}>
                    <div className="p-1.5 -ml-1.5 rounded-full group-hover:bg-blue-50">
                      <MessageSquare size={20} strokeWidth={2} />
                    </div>
                    <span className="text-[13px] font-medium">{atoms.length}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Connected Atoms (Threads) and Molecules (Replies) */}
          <div className="border-t border-gray-100/50">
            {atoms.map((atom, index) => {
              const atomProfile = getUserProfile(atom.author_id, {
                name: atom.author_name,
                username: atom.author_handle,
                avatar: atom.avatar_url,
                badge: null
              });
              
              const atomMolecules = molecules[atom.id] || [];
              const isLastAtom = index === atoms.length - 1;
              const hasMolecules = atomMolecules.length > 0;
              
              return (
              <div key={atom.id} className="pt-3">
                <div className="px-4 hover:bg-gray-50/50 transition-colors flex gap-3">
                  <div className="flex flex-col items-center">
                    <img 
                      src={atomProfile.avatar || atom.avatar_url} 
                      alt="Avatar" 
                      className="w-10 h-10 rounded-full object-cover shrink-0 cursor-pointer border border-gray-100"
                    />
                    {(!isLastAtom || hasMolecules) && (
                      <div className="w-[2px] bg-gray-200 flex-1 my-2 rounded-full min-h-[30px]"></div>
                    )}
                  </div>

                  <div className="flex-1 pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 cursor-pointer">
                        <span className="font-bold text-[15px] text-black leading-none">{atomProfile.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-500">
                        <MoreHorizontal size={18} className="cursor-pointer" />
                      </div>
                    </div>
                    
                    <div className="mt-0.5 text-[15px] text-black leading-[1.4] whitespace-pre-wrap">
                      {atom.content}
                    </div>

                    <div className="flex items-center gap-6 mt-2 text-gray-500">
                      <button className="flex items-center gap-1.5 hover:text-red-500 transition-colors">
                        <Heart size={18} strokeWidth={2} />
                        {atom.likes > 0 && <span className="text-[13px] font-medium">{atom.likes}</span>}
                      </button>
                      <button 
                        onClick={() => setReplyingToAtomId(atom.id)}
                        className={`flex items-center gap-1.5 transition-colors ${replyingToAtomId === atom.id ? 'text-blue-500' : 'hover:text-blue-500'}`}
                      >
                        <MessageSquare size={18} strokeWidth={2} />
                        {atomMolecules.length > 0 && <span className="text-[13px] font-medium">{atomMolecules.length}</span>}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Render Molecules (Replies) for this Atom */}
                {atomMolecules.map((molecule, mIndex) => {
                  const mProfile = getUserProfile(molecule.author_id, {
                    name: molecule.author_name,
                    username: molecule.author_handle,
                    avatar: molecule.avatar_url,
                    badge: null
                  });
                  const isLastMolecule = mIndex === atomMolecules.length - 1;
                  
                  return (
                    <div key={molecule.id} className="px-4 flex gap-3 ml-8 hover:bg-gray-50/50 transition-colors pt-2">
                      <div className="flex flex-col items-center">
                        <img 
                          src={mProfile.avatar || molecule.avatar_url} 
                          alt="Avatar" 
                          className="w-8 h-8 rounded-full object-cover shrink-0 cursor-pointer border border-gray-100"
                        />
                        {(!isLastMolecule || !isLastAtom) && (
                           <div className="w-[2px] bg-gray-200 flex-1 my-1 rounded-full min-h-[20px]"></div>
                        )}
                      </div>
                      <div className="flex-1 pb-2">
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 cursor-pointer">
                              <span className="font-bold text-[14px] text-black leading-none">{mProfile.name}</span>
                              <span className="text-[13px] text-gray-500">@{mProfile.username}</span>
                            </div>
                         </div>
                         <div className="mt-0.5 text-[14px] text-gray-800 leading-[1.4] whitespace-pre-wrap">
                            {molecule.content}
                         </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              );
            })}
          </div>

        </div>
        
        {/* Bottom Input Area */}
        <div className="p-3 border-t border-gray-100 bg-white shrink-0 sticky bottom-0 z-50">
          {replyingToAtomId && (
            <div className="flex justify-between items-center mb-2 px-2">
              <span className="text-xs text-blue-500 font-medium">Replying to Atom...</span>
              <button onClick={() => setReplyingToAtomId(null)} className="text-xs text-gray-400 hover:text-black">Cancel</button>
            </div>
          )}
          <form onSubmit={handleSendAtomOrMolecule} className="flex items-center gap-3">
            <img 
              src={adminData?.avatar_url || `https://ui-avatars.com/api/?name=${adminData?.name || 'U'}&background=random`} 
              className="w-9 h-9 rounded-full bg-gray-100 object-cover" 
              alt="You" 
            />
            <input 
              type="text" 
              placeholder={replyingToAtomId ? "Add a Molecule..." : "Create an Atom..."} 
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="flex-1 bg-gray-100 text-[15px] rounded-full px-4 py-2.5 outline-none text-black placeholder-gray-500 focus:bg-white focus:border-blue-500 border border-transparent transition-all"
            />
            <button 
              type="submit" 
              disabled={!replyText.trim()}
              className="text-[#1d9bf0] font-bold text-[15px] px-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Post
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
