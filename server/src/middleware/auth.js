import jwt from 'jsonwebtoken';
import { users as appwriteUsers } from '../appwrite.js';
import { Admin } from '../db.js';

const FOUNDER_EMAILS = ['vipno1official@gmail.com', 'preetam638863@gmail.com'];
const FIREBASE_API_KEY = process.env.VITE_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY || '';
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev_secret_change_me')) {
  console.error('⚠️ [SECURITY CRITICAL] JWT_SECRET is unset or using default in production! Configure JWT_SECRET in server environment variables.');
}

const verifyFirebaseIdToken = async (idToken) => {
  if (!idToken || !FIREBASE_API_KEY || idToken.startsWith('firebase_session_') || idToken.startsWith('local_session_')) {
    return null;
  }
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const u = data?.users?.[0];
    if (!u) return null;
    return {
      uid: String(u.localId || '').trim(),
      email: String(u.email || '').trim().toLowerCase(),
    };
  } catch {
    return null;
  }
};

export const verifyAndGetAdminId = async (token) => {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return payload.adminId || payload.id || null;
  } catch (error) {
    return null;
  }
};

export const requireAuth = async (req, res, next) => {
  const devSecret = process.env.DEVELOPER_SECRET;
  const isDeveloperOverride = Boolean(devSecret && req.headers['x-developer-secret'] === devSecret);
  if (isDeveloperOverride) {
    req.adminId = req.headers['x-developer-id'] || 'developer_override';
    req.userRole = 'superadmin';
    req.allUserIds = [String(req.adminId)];
    req.userHandles = [];
    return next();
  }

  const header = req.headers.authorization || '';
  const bearerToken = header.replace(/^Bearer\s+/i, '').trim();
  const firebaseHeaderToken = String(req.headers['x-firebase-token'] || '').trim();

  // Try standard JWT first
  let adminId = await verifyAndGetAdminId(bearerToken);
  if (adminId) {
    req.adminId = adminId;
    req.allUserIds = [String(adminId)];
    req.userHandles = [];
    return next();
  }

  // Fallback: Verify Firebase ID Token (from X-Firebase-Token or Bearer)
  const fbUser = await verifyFirebaseIdToken(firebaseHeaderToken || bearerToken);
  if (fbUser && (fbUser.uid || fbUser.email)) {
    const idSet = new Set([fbUser.uid].filter(Boolean));
    const handleSet = new Set();
    let role = FOUNDER_EMAILS.includes(fbUser.email) ? 'superadmin' : 'user';
    let primaryId = fbUser.uid;

    try {
      const admins = await Admin.find({});
      for (const a of (admins || [])) {
        const aEmail = String(a.email || '').trim().toLowerCase();
        const aUid = String(a.firebase_uid || a.uid || '').trim();
        const aId = String(a.id || a._id || '').trim();
        if ((fbUser.email && aEmail === fbUser.email) || (fbUser.uid && (aUid === fbUser.uid || aId === fbUser.uid))) {
          if (aId) {
            idSet.add(aId);
            primaryId = aId;
          }
          if (aUid) idSet.add(aUid);
          if (a.username || a.handle) handleSet.add(String(a.username || a.handle).trim().toLowerCase());
          if (['admin', 'superadmin', 'developer'].includes(String(a.role || '').toLowerCase())) {
            role = String(a.role).toLowerCase();
          }
        }
      }
    } catch (_) {}

    req.adminId = primaryId || fbUser.email;
    req.userEmail = fbUser.email;
    req.userRole = role;
    req.allUserIds = [...idSet];
    req.userHandles = [...handleSet];
    return next();
  }

  if (!bearerToken && !firebaseHeaderToken) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }
  return res.status(401).json({ error: 'Invalid or expired token' });
};

export const requireAdmin = async (req, res, next) => {
  return requireAuth(req, res, async () => {
    if (req.adminId === 'developer_override') return next();
    try {
      const user = await Admin.findById(req.adminId);
      if (!user || !['admin', 'superadmin', 'developer'].includes(user.role)) {
        return res.status(403).json({ error: 'Forbidden: Admin privileges required.' });
      }
      req.currentUser = user;
      req.userRole = user.role;
      return next();
    } catch (e) {
      return res.status(500).json({ error: 'Authentication verification failed.' });
    }
  });
};

export const requireSuperAdmin = async (req, res, next) => {
  return requireAuth(req, res, async () => {
    if (req.adminId === 'developer_override') return next();
    try {
      const user = await Admin.findById(req.adminId);
      if (!user || user.role !== 'superadmin') {
        return res.status(403).json({ error: 'Forbidden: Superadmin privileges required.' });
      }
      req.currentUser = user;
      req.userRole = user.role;
      return next();
    } catch (e) {
      return res.status(500).json({ error: 'Authentication verification failed.' });
    }
  });
};

export const signToken = (adminId) =>
  jwt.sign({ adminId }, JWT_SECRET, { expiresIn: '7d' });

