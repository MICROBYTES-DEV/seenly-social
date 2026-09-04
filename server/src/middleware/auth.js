import jwt from 'jsonwebtoken';
import { users as appwriteUsers } from '../appwrite.js';
import { Admin } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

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
    return next();
  }

  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');
  console.log('DEBUG: requireAuth header preview=', header ? header.slice(0, 40) + '...' : '(none)');
  if (!token) {
    console.log('DEBUG: requireAuth missing token');
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  const adminId = await verifyAndGetAdminId(token);
  if (!adminId) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  req.adminId = adminId;
  return next();
};

export const signToken = (adminId) =>
  jwt.sign({ adminId }, JWT_SECRET, { expiresIn: '7d' });
