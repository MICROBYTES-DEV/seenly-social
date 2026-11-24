import jwt from 'jsonwebtoken';
import { users as appwriteUsers } from '../appwrite.js';
import { Admin } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev_secret_change_me')) {
  console.error('⚠️ [SECURITY CRITICAL] JWT_SECRET is unset or using default in production! Configure JWT_SECRET in server environment variables.');
}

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
    return next();
  }

  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '').trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }
  
  const adminId = await verifyAndGetAdminId(token);
  if (!adminId) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  
  req.adminId = adminId;
  return next();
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

