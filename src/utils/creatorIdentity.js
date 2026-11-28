/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @notice Rewritten to enforce canonical real-account identity only.
 * Synthetic IDs (anon_*, custom_*, dev_*, usr_*) are permanently prohibited.
 */
import { isFakeOrSyntheticId, isBannedDisplayName } from '../services/seenlyDataGuard';

const safeStorage = {
  get(key) {
    try {
      return localStorage.getItem(key) || '';
    } catch {
      return '';
    }
  },
};

const slugify = (value = '', fallback = 'user') => {
  const slug = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9_.]+/g, '')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
};

export const buildCreatorIdentity = ({
  name = '',
  handle = '',
  avatar = '',
  followerCount = 0,
  userId = '',
} = {}) => {
  const resolvedId = String(userId || safeStorage.get('adminId') || '').trim();
  if (!resolvedId || isFakeOrSyntheticId(resolvedId)) {
    throw new Error('Cannot build creator identity without a valid logged-in account ID.');
  }

  const storedName = safeStorage.get('userName');
  const storedHandle = safeStorage.get('userHandle');
  const storedAvatar = safeStorage.get('userAvatar');

  const rawName = String(name || storedName || storedHandle || '').trim();
  const displayName = rawName && !isBannedDisplayName(rawName) ? rawName : storedHandle || 'Seenly Member';
  const displayHandle = slugify(handle || storedHandle || displayName, 'member');
  const displayAvatar = avatar || storedAvatar || '';

  return {
    user_id: resolvedId,
    author_id: resolvedId,
    creator_id: resolvedId,
    author_name: displayName,
    creator_name: displayName,
    author_handle: displayHandle,
    creator_handle: displayHandle,
    author_avatar: displayAvatar,
    creator_avatar: displayAvatar,
    follower_count: Number(followerCount) > 0 ? Number(followerCount) : 0,
    is_official_creator: true,
    is_demo_creator: false,
  };
};

export const getPreferredCreatorMode = () => 'official';
