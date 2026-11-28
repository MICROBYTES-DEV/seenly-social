/**
 * @project Seenly Social - Connected Atoms & Molecules Discussion Tree
 * Powered by @tanstack/react-query, Zod validation, and Supabase Realtime.
 */
import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Heart,
  MessageSquare,
  ArrowLeft,
  Atom,
  Trash2,
  ChevronDown,
  ChevronUp,
  Send,
  X,
  CornerDownRight,
} from 'lucide-react';
import VerifiedBadge from './VerifiedBadge';
import {
  buildAtomTree,
  fetchPostAtomsTree,
  createAtomNode,
  toggleAtomLike,
  deleteAtomNode,
  subscribeToPostAtoms,
} from '../services/atomEngine';
import { renderTextWithTags } from '../utils/textParser';
import { syncPostHashtags } from '../services/hashtagService';

const REAL_ADMIN_AVATAR =
  'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png';

const resolveMediaUrl = (url, nameOrHandle = '') => {
  if (!url || typeof url !== 'string' || url === 'null' || url === 'undefined' || url.includes('placeholder')) {
    const cleanName = String(nameOrHandle || '').toLowerCase();
    if (
      cleanName.includes('preetam') ||
      cleanName.includes('seenly') ||
      cleanName.includes('vipno') ||
      cleanName.includes('admin') ||
      cleanName.includes('vidrohi')
    ) {
      return REAL_ADMIN_AVATAR;
    }
    return '';
  }
  if (url.includes('photo-1500648767791')) return REAL_ADMIN_AVATAR;
  if (url.startsWith('http') || url.startsWith('//') || url.startsWith('data:')) return url;
  const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const formatRelativeTime = (iso) => {
  if (!iso) return 'now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return `${Math.floor(diffSec / 86400)}d`;
};

function AtomBranchNode({
  node,
  depth = 0,
  getUserProfile,
  currentUserId,
  likedIds,
  replyTarget,
  collapsedMap,
  onToggleCollapse,
  onReply,
  onLike,
  onDelete,
  onHashtagClick,
  onMentionClick,
}) {
  const profile = getUserProfile(node.author_id, {
    name: node.author_name || 'Seenly User',
    username: node.author_handle || 'user',
    avatar: node.avatar_url,
    badge: null,
  });

  const children = node.children || [];
  const hasChildren = children.length > 0;
  const isCollapsed = !!collapsedMap[node.id];
  const isLiked = likedIds.has(node.id);
  const isOwner = Boolean(currentUserId && node.author_id === currentUserId);
  const isReplyTarget = replyTarget?.id === node.id;
  const avatarUrl =
    resolveMediaUrl(profile.avatar || node.avatar_url, profile.username || profile.name) ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name || 'U')}&background=3A125E&color=fff`;

  return (
    <div className={depth === 0 ? 'border-b border-[#2B2315]/10 px-4 py-3.5' : 'mt-2.5 pl-3.5 border-l-2 border-[#3A125E]/20'}>
      <div className={`flex gap-2.5 rounded-xl transition-colors ${isReplyTarget ? 'bg-[#3A125E]/[0.06] p-2 -mx-2' : ''}`}>
        <div className="flex flex-col items-center shrink-0">
          <img
            src={avatarUrl}
            alt={profile.name}
            className={`${depth === 0 ? 'w-9 h-9' : 'w-7 h-7'} rounded-full object-cover border border-[#2B2315]/15 bg-white`}
          />
          {hasChildren && !isCollapsed && (
            <div className="w-[2px] flex-1 bg-gradient-to-b from-[#3A125E]/30 to-[#3A125E]/10 mt-1.5 rounded-full min-h-[16px]" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-bold text-[13.5px] text-[#1E180E] truncate">{profile.name}</span>
              {profile.badge && <VerifiedBadge type={profile.badge} size={13} />}
              <span className="text-[11.5px] text-[#2B2315]/50 truncate">@{profile.username}</span>
              <span className="text-[11px] text-[#2B2315]/40 shrink-0">· {formatRelativeTime(node.created_at)}</span>
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={() => onDelete(node)}
                className="p-1 rounded-full text-[#2B2315]/40 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                title="Delete"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>

          <p className="mt-1 text-[14px] text-[#1E180E] leading-[1.45] whitespace-pre-wrap break-words">
            {renderTextWithTags(node.content, onHashtagClick, onMentionClick)}
          </p>

          <div className="flex items-center gap-4 mt-2 text-[#2B2315]/60">
            <button
              type="button"
              onClick={() => onLike(node)}
              className={`flex items-center gap-1 text-[12px] font-semibold transition-colors cursor-pointer ${
                isLiked ? 'text-red-500' : 'hover:text-red-500'
              }`}
            >
              <Heart size={15} strokeWidth={2.2} fill={isLiked ? 'currentColor' : 'none'} />
              <span>{node.likes > 0 ? node.likes : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => onReply(node, depth)}
              className={`flex items-center gap-1 text-[12px] font-semibold transition-colors cursor-pointer ${
                isReplyTarget ? 'text-[#3A125E]' : 'hover:text-[#3A125E]'
              }`}
            >
              <MessageSquare size={15} strokeWidth={2.2} />
              <span>Reply{hasChildren ? ` (${children.length})` : ''}</span>
            </button>

            {hasChildren && (
              <button
                type="button"
                onClick={() => onToggleCollapse(node.id)}
                className="flex items-center gap-0.5 text-[11px] font-semibold text-[#3A125E]/75 hover:text-[#3A125E] cursor-pointer ml-auto"
              >
                {isCollapsed ? (
                  <>
                    <ChevronDown size={14} />
                    <span>Show {children.length}</span>
                  </>
                ) : (
                  <>
                    <ChevronUp size={14} />
                    <span>Hide</span>
                  </>
                )}
              </button>
            )}
          </div>

          {hasChildren && !isCollapsed && (
            <div className="mt-1">
              {children.map((child) => (
                <AtomBranchNode
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                  getUserProfile={getUserProfile}
                  currentUserId={currentUserId}
                  likedIds={likedIds}
                  replyTarget={replyTarget}
                  collapsedMap={collapsedMap}
                  onToggleCollapse={onToggleCollapse}
                  onReply={onReply}
                  onLike={onLike}
                  onDelete={onDelete}
                  onHashtagClick={onHashtagClick}
                  onMentionClick={onMentionClick}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ThreadsView({
  post,
  onClose,
  adminData,
  allUsers = [],
  onLikeToggle,
  isLiked,
  initialLikesCount,
  requireValidProfile,
  onCommentAdded,
  onHashtagClick,
  onMentionClick,
}) {
  const queryClient = useQueryClient();
  const postId = String(post?.id || post?._id || '');
  const currentUserId = String(adminData?.id || adminData?._id || localStorage.getItem('adminId') || '');

  const [localLikeCount, setLocalLikeCount] = useState(initialLikesCount || post?.likes || 0);
  const [localIsLiked, setLocalIsLiked] = useState(isLiked);
  const [replyText, setReplyText] = useState('');
  const [replyTarget, setReplyTarget] = useState(null); // { id, rootId, depth, handle }
  const [collapsedMap, setCollapsedMap] = useState({});
  const [submitError, setSubmitError] = useState('');
  const inputRef = useRef(null);

  const queryKey = ['atoms-tree', postId, currentUserId];

  const { data: treeData, isLoading } = useQuery({
    queryKey,
    queryFn: () => fetchPostAtomsTree(postId, currentUserId),
    enabled: Boolean(postId),
  });

  useEffect(() => {
    if (!postId) return undefined;
    return subscribeToPostAtoms(postId, () => {
      queryClient.invalidateQueries({ queryKey: ['atoms-tree', postId] });
    });
  }, [postId, queryClient]);

  const getUserProfile = (userId, fallbackObj = {}) => {
    if (!userId) return fallbackObj;
    if (adminData && (userId === adminData.id || userId === adminData._id)) {
      return {
        name: adminData.name || fallbackObj.name,
        username: adminData.username || fallbackObj.username,
        avatar: adminData.avatar_url || fallbackObj.avatar,
        badge: adminData.badge_type || (adminData.is_verified ? 'blue' : fallbackObj.badge),
      };
    }
    const user = allUsers.find((u) => u.id === userId || u._id === userId);
    if (!user) return fallbackObj;
    return {
      name: user.name || fallbackObj.name,
      username: user.username || fallbackObj.username,
      avatar: user.avatar_url || fallbackObj.avatar,
      badge: user.badge_type || (user.is_verified ? 'blue' : fallbackObj.badge),
    };
  };

  const createMutation = useMutation({
    mutationFn: (payload) => createAtomNode(payload),
    onMutate: async (variables) => {
      setSubmitError('');
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      const optimisticRow = {
        id: `opt-${Date.now()}`,
        post_id: postId,
        parent_id: variables.parentId || null,
        root_id: variables.rootId || null,
        depth: variables.depth || 0,
        author_id: variables.authorId,
        author_name: variables.authorName,
        author_handle: variables.authorHandle,
        avatar_url: variables.avatarUrl,
        content: variables.content,
        likes: 0,
        created_at: new Date().toISOString(),
      };
      const nextFlat = [...(previous?.flat || []), optimisticRow];
      queryClient.setQueryData(queryKey, {
        ...buildAtomTree(nextFlat),
        likedIds: previous?.likedIds || new Set(),
      });
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      setSubmitError(err?.message || 'Could not post Atom. Please try again.');
    },
    onSuccess: (inserted) => {
      if (inserted?.content) {
        syncPostHashtags({
          postId: inserted.id || postId,
          targetType: 'atom',
          authorId: inserted.author_id || currentUserId,
          text: inserted.content,
        }).catch(() => {});
      }
      if (onCommentAdded) onCommentAdded(inserted);
      queryClient.invalidateQueries({ queryKey: ['atoms-tree', postId] });
    },
  });

  const likeMutation = useMutation({
    mutationFn: ({ atomId, wasLiked, likes }) =>
      toggleAtomLike({ atomId, userId: currentUserId, currentLiked: wasLiked, currentLikes: likes }),
    onMutate: async ({ atomId, wasLiked }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      if (!previous) return { previous };
      const nextLikedIds = new Set(previous.likedIds || []);
      if (wasLiked) nextLikedIds.delete(atomId);
      else nextLikedIds.add(atomId);

      const nextFlat = (previous.flat || []).map((row) =>
        row.id === atomId
          ? { ...row, likes: Math.max(0, (row.likes || 0) + (wasLiked ? -1 : 1)) }
          : row
      );
      queryClient.setQueryData(queryKey, { ...buildAtomTree(nextFlat), likedIds: nextLikedIds });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (atomId) => deleteAtomNode({ atomId, authorId: currentUserId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['atoms-tree', postId] });
    },
  });

  const handleSendAtom = (e) => {
    e.preventDefault();
    const cleanContent = replyText.trim();
    if (!cleanContent || !postId) return;

    const submitAction = () => {
      const uid = adminData?.id || adminData?._id || localStorage.getItem('adminId') || '';
      const handle = adminData?.username || localStorage.getItem('userHandle') || 'user';
      const name = adminData?.name || localStorage.getItem('userName') || 'Seenly User';
      const avatar = adminData?.avatar_url || localStorage.getItem('userAvatar') || '';

      createMutation.mutate({
        postId,
        parentId: replyTarget?.id || null,
        rootId: replyTarget?.rootId || replyTarget?.id || null,
        depth: replyTarget ? Math.min(12, (replyTarget.depth || 0) + 1) : 0,
        authorId: uid || 'anon',
        authorName: name,
        authorHandle: handle,
        avatarUrl: avatar,
        content: cleanContent,
      });

      setReplyText('');
      setReplyTarget(null);
    };

    if (requireValidProfile) {
      requireValidProfile(submitAction);
    } else {
      submitAction();
    }
  };

  const handlePostLike = (e) => {
    e.stopPropagation();
    const run = () => {
      const nextLiked = !localIsLiked;
      setLocalIsLiked(nextLiked);
      setLocalLikeCount((prev) => (nextLiked ? prev + 1 : Math.max(0, prev - 1)));
      if (onLikeToggle) onLikeToggle(postId);
    };
    if (requireValidProfile) requireValidProfile(run);
    else run();
  };

  if (!post) return null;

  const fallbackHandle =
    typeof post.author_name === 'string'
      ? post.author_name.trim().toLowerCase().replace(/\s+/g, '')
      : 'seenly';
  const profile = getUserProfile(post.author_id, {
    name: post.author_name || 'Seenly Creator',
    username:
      (post.author_id === adminData?.id
        ? adminData?.username || adminData?.handle
        : post.author_handle || post.author_username) || fallbackHandle,
    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackHandle)}&background=3A125E&color=fff`,
    badge: null,
  });

  const authorAvatar =
    resolveMediaUrl(profile.avatar, profile.username || profile.name) ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name || 'S')}&background=3A125E&color=fff`;
  const isVideoUrl = (u) => Boolean(u && /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(String(u)));
  const rawMedia = post.cover_image_url || post.image_url || post.video_url || post.media_url || '';
  const resolvedMedia = resolveMediaUrl(rawMedia);
  const videoUrl = isVideoUrl(resolvedMedia) ? resolvedMedia : (isVideoUrl(post.video_url) ? resolveMediaUrl(post.video_url) : '');
  const imageUrl = !isVideoUrl(resolvedMedia) ? resolvedMedia : '';
  const roots = treeData?.roots || [];
  const totalCount = treeData?.totalCount || 0;
  const likedIds = treeData?.likedIds || new Set();

  return (
    <div className="fixed inset-0 z-[300] bg-[#FAF7EE] flex flex-col animate-in slide-in-from-right duration-200">
      <div className="w-full md:max-w-[620px] mx-auto h-full flex flex-col border-x border-[#2B2315]/10 bg-white shadow-xl md:shadow-none">
        {/* Header */}
        <div className="flex items-center justify-between px-4 h-14 border-b border-[#2B2315]/10 sticky top-0 bg-[#FAF7EE]/95 backdrop-blur-md z-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="p-2 -ml-2 rounded-full hover:bg-black/5 transition-colors cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft size={20} className="text-[#1E180E]" />
            </button>
            <div className="flex items-center gap-1.5">
              <Atom size={18} className="text-[#3A125E]" />
              <h2 className="font-extrabold text-[16px] text-[#1E180E] tracking-tight">Atoms</h2>
            </div>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#3A125E]/10 text-[#3A125E]">
              {totalCount}
            </span>
          </div>
        </div>

        {/* Scrollable Thread Tree */}
        <div className="flex-1 overflow-y-auto hide-scrollbar pb-24 bg-white">
          {/* Parent Root Post */}
          <div className="px-4 pt-4 pb-3 border-b border-[#2B2315]/10 bg-[#FAF7EE]/55">
            <div className="flex gap-3">
              <div className="flex flex-col items-center shrink-0">
                <img
                  src={authorAvatar}
                  alt={profile.name}
                  className="w-10 h-10 rounded-full object-cover border border-[#2B2315]/15 bg-white"
                />
                {roots.length > 0 && (
                  <div className="w-[2px] bg-[#3A125E]/20 flex-1 my-1.5 rounded-full min-h-[20px]" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[15px] text-[#1E180E]">{profile.name}</span>
                  {profile.badge && <VerifiedBadge type={profile.badge} size={14} />}
                  <span className="text-[12px] text-[#2B2315]/55">@{profile.username}</span>
                </div>

                <div className="mt-1.5 text-[14.5px] text-[#1E180E] leading-[1.5] whitespace-pre-wrap font-medium">
                  {renderTextWithTags(post.content || post.title || 'Join the Atoms discussion!', onHashtagClick, onMentionClick)}
                </div>

                {videoUrl ? (
                  <div className="mt-2.5 rounded-xl overflow-hidden border border-[#2B2315]/10 bg-black max-h-[260px]">
                    <video
                      src={`${videoUrl}#t=0.2`}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full max-h-[260px] object-contain"
                    />
                  </div>
                ) : imageUrl ? (
                  <div className="mt-2.5 rounded-xl overflow-hidden border border-[#2B2315]/10 bg-black/5 max-h-[280px]">
                    <img src={imageUrl} alt="Post media" className="w-full h-full object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  </div>
                ) : null}

                <div className="flex items-center gap-6 mt-3 text-[#2B2315]/60">
                  <button
                    type="button"
                    onClick={handlePostLike}
                    className={`flex items-center gap-1.5 transition-colors cursor-pointer ${
                      localIsLiked ? 'text-red-500' : 'hover:text-red-500'
                    }`}
                  >
                    <Heart size={18} strokeWidth={2.2} fill={localIsLiked ? 'currentColor' : 'none'} />
                    <span className="text-[12.5px] font-semibold">{localLikeCount > 0 ? localLikeCount : ''}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTarget(null);
                      inputRef.current?.focus();
                    }}
                    className="flex items-center gap-1.5 text-[#3A125E] font-semibold text-[12.5px] cursor-pointer"
                  >
                    <Atom size={17} strokeWidth={2.2} />
                    <span>{totalCount} Atoms</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Connected Atom Branches */}
          {isLoading ? (
            <div className="p-6 text-center text-xs font-medium text-[#2B2315]/50">Loading Atoms tree...</div>
          ) : roots.length === 0 ? (
            <div className="p-8 text-center">
              <Atom size={28} className="mx-auto text-[#3A125E]/35 mb-2" />
              <p className="text-sm font-bold text-[#1E180E]">No Atoms yet</p>
              <p className="text-xs text-[#2B2315]/55 mt-0.5">Start the root discussion thread below.</p>
            </div>
          ) : (
            <div>
              {roots.map((rootNode) => (
                <AtomBranchNode
                  key={rootNode.id}
                  node={rootNode}
                  depth={0}
                  getUserProfile={getUserProfile}
                  currentUserId={currentUserId}
                  likedIds={likedIds}
                  replyTarget={replyTarget}
                  collapsedMap={collapsedMap}
                  onToggleCollapse={(id) =>
                    setCollapsedMap((prev) => ({ ...prev, [id]: !prev[id] }))
                  }
                  onReply={(targetNode, targetDepth) => {
                    const handle =
                      getUserProfile(targetNode.author_id, { username: targetNode.author_handle }).username || 'user';
                    setReplyTarget({
                      id: targetNode.id,
                      rootId: targetNode.root_id || targetNode.id,
                      depth: targetDepth,
                      handle,
                    });
                    inputRef.current?.focus();
                  }}
                  onLike={(targetNode) => {
                    const action = () =>
                      likeMutation.mutate({
                        atomId: targetNode.id,
                        wasLiked: likedIds.has(targetNode.id),
                        likes: targetNode.likes || 0,
                      });
                    if (requireValidProfile) requireValidProfile(action);
                    else action();
                  }}
                  onDelete={(targetNode) => deleteMutation.mutate(targetNode.id)}
                  onHashtagClick={onHashtagClick}
                  onMentionClick={onMentionClick}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sticky Bottom Composer */}
        <div className="p-3 border-t border-[#2B2315]/10 bg-[#FAF7EE] shrink-0 sticky bottom-0 z-50">
          {submitError && (
            <div className="mb-2 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs font-medium">
              {submitError}
            </div>
          )}
          {replyTarget && (
            <div className="flex justify-between items-center mb-2 px-2.5 py-1 rounded-lg bg-[#3A125E]/10 border border-[#3A125E]/15">
              <span className="text-xs text-[#3A125E] font-semibold flex items-center gap-1">
                <CornerDownRight size={13} />
                Replying to @{replyTarget.handle}
              </span>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="text-xs text-[#2B2315]/60 hover:text-black flex items-center gap-0.5 cursor-pointer"
              >
                <X size={13} />
                Cancel
              </button>
            </div>
          )}
          <form onSubmit={handleSendAtom} className="flex items-center gap-2.5">
            <img
              src={
                resolveMediaUrl(adminData?.avatar_url, adminData?.username || adminData?.name) ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(adminData?.name || 'U')}&background=3A125E&color=fff`
              }
              className="w-8 h-8 rounded-full bg-white border border-[#2B2315]/15 object-cover shrink-0"
              alt="You"
            />
            <input
              ref={inputRef}
              type="text"
              placeholder={replyTarget ? `Reply to @${replyTarget.handle}...` : 'Start an Atom thread...'}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="flex-1 min-w-0 bg-white text-[14px] rounded-full px-3.5 py-2 outline-none text-[#1E180E] placeholder-[#2B2315]/45 border border-[#2B2315]/15 focus:border-[#3A125E] transition-all"
            />
            <button
              type="submit"
              disabled={!replyText.trim() || createMutation.isPending}
              className="px-3.5 py-2 rounded-full bg-[#3A125E] hover:bg-[#4e1a7d] text-white font-bold text-[13px] disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <Send size={13} />
              <span>Post</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
