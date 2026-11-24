import 'dotenv/config';
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import multer from 'multer';
import multerS3 from 'multer-s3';
import { cacheRoute, clearCache } from './utils/redis.js';
import { s3Client, hasR2Config as oldHasR2Config, generatePresignedUrl, listAllR2Files } from './r2.js';
const hasR2Config = oldHasR2Config;
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { initDb, Admin, News, Reel, SiteSettings, Status, UserProfile, ReelComment, SavedReel } from './db.js';
import { storage as appwriteStorage, databases as appwriteDatabases, ID } from './appwrite.js';
import { InputFile } from 'node-appwrite/file';
import { requireAuth, signToken } from './middleware/auth.js';
import { slugify } from './utils/slug.js';
import { getReadingTime } from './utils/readingTime.js';
import { deleteR2ObjectByKey } from './r2.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
export const server = http.createServer(app);
export const io = new Server(server, { cors: { origin: '*' } });

io.on('connection', (socket) => { console.log('Client connected:', socket.id); });
app.get('/', (req, res) => res.json({ message: 'API is working! Open the frontend on Port 3000 to see the website.' }));
app.get('/', (req, res) => res.json({ message: 'API is working! Open the frontend on Port 3000 to see the website.' }));
app.get('/', (req, res) => res.json({ message: 'API is working! Open the frontend on Port 3000 to see the website.' }));
const PORT = process.env.PORT || 4000;
const IS_VERCEL = process.env.VERCEL === '1';
const readEnv = (name) => process.env[name]?.trim() || '';
const APPWRITE_BUCKET_ID = readEnv('APPWRITE_STORAGE_BUCKET_ID') || readEnv('APPWRITE_BUCKET_ID');
const APPWRITE_ENDPOINT = readEnv('APPWRITE_ENDPOINT') || 'https://nyc.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = readEnv('APPWRITE_PROJECT_ID') || '69d60fbe002bae1e32d5';
const APPWRITE_STORAGE_BASE = `${APPWRITE_ENDPOINT}/storage/buckets/`;
const buildAppwriteFileViewUrl = (bucketId, fileId) => {
  if (!bucketId || !fileId) return '';
  return `${APPWRITE_ENDPOINT}/storage/buckets/${bucketId}/files/${fileId}/view?project=${APPWRITE_PROJECT_ID}`;
};
const uploadPyqToAppwrite = async (buffer, originalName, mimeType) => {
  if (!APPWRITE_BUCKET_ID) {
    throw new Error('Appwrite bucket is not configured.');
  }

  const file = await appwriteStorage.createFile(
    APPWRITE_BUCKET_ID,
    ID.unique(),
    InputFile.fromBuffer(buffer, originalName || 'pyq-file')
  );

  return {
    id: file.$id,
    url: buildAppwriteFileViewUrl(APPWRITE_BUCKET_ID, file.$id),
    mimeType: mimeType || 'application/octet-stream',
  };
};
const deleteRelatedReelRows = async (reelId) => {
  const [comments, savedReels] = await Promise.all([
    ReelComment.find({ reel_id: reelId }),
    SavedReel.find({ reel_id: reelId }),
  ]);

  const commentResults = await Promise.all((comments || []).map((comment) => (typeof comment?.deleteOne === 'function' ? comment.deleteOne() : Promise.resolve(false))));
  const savedResults = await Promise.all((savedReels || []).map((row) => (typeof row?.deleteOne === 'function' ? row.deleteOne() : Promise.resolve(false))));
  return {
    deletedComments: commentResults.filter(Boolean).length,
    deletedSaved: savedResults.filter(Boolean).length,
  };
};

const toCanonicalUrl = (value = '') => {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    parsed.hash = '';
    parsed.search = '';
    const pathname = parsed.pathname.replace(/\/+$|^\/+$/g, '');
    return `${parsed.origin.toLowerCase()}/${pathname}`;
  } catch {
    return raw.replace(/[?#].*$/, '').replace(/\/+$/, '');
  }
};

const reelUrlCandidates = (value = '') => {
  const canonical = toCanonicalUrl(value);
  if (!canonical) return [];

  const set = new Set([canonical]);
  try {
    const parsed = new URL(canonical);
    const key = parsed.pathname.replace(/^\/+/, '');
    if (key) {
      set.add(key);
      set.add(`/${key}`);
    }
  } catch {
    if (canonical.includes('/')) {
      const key = canonical.replace(/^\/+/, '');
      set.add(key);
      set.add(`/${key}`);
    }
  }
  return [...set];
};

const normalizeDeletedReelUrls = (urls = []) => {
  const list = Array.isArray(urls) ? urls : [urls];
  const expanded = list.flatMap((value) => reelUrlCandidates(value));
  return [...new Set(expanded.filter(Boolean))];
};

const isReelTombstoned = (reel, deletedSet) => {
  if (!reel || !deletedSet || deletedSet.size === 0) return false;
  const reelId = String(reel.id || reel._id || reel.$id || '').trim();
  const slug = String(reel.slug || '').trim();
  const candidates = [
    ...reelUrlCandidates(reel.video_url),
    ...reelUrlCandidates(reel.cover_image_url),
    reelId,
    reelId ? `id:${reelId}` : '',
    slug ? `slug:${slug}` : '',
  ].filter(Boolean);
  return candidates.some((candidate) => deletedSet.has(candidate));
};

const purgeDeletedReelMarkers = async (markers = []) => {
  const nextMarkers = normalizeDeletedReelUrls(markers);
  if (!nextMarkers.length) return;

  const existingSettings = await SiteSettings.find().sort({ created_at: -1 }).limit(1);
  const settings = existingSettings[0];
  if (!settings) return;

  const current = normalizeDeletedReelUrls(settings?.deleted_reel_urls || []);
  const filtered = current.filter((value) => !nextMarkers.includes(value));
  settings.deleted_reel_urls = filtered;
  await settings.save();
};

const getDeletedReelUrlSet = async () => {
  try {
    const settings = await SiteSettings.findOne();
    return new Set(normalizeDeletedReelUrls(settings?.deleted_reel_urls || []));
  } catch (error) {
    return new Set();
  }
};

const persistDeletedReelUrls = async (urls = []) => {
  const nextUrls = normalizeDeletedReelUrls(urls);
  if (!nextUrls.length) return;

  const existingSettings = await SiteSettings.find().sort({ created_at: -1 }).limit(1);
  const settings = existingSettings[0] || await SiteSettings.create({ deleted_reel_urls: nextUrls });
  const currentUrls = normalizeDeletedReelUrls(settings?.deleted_reel_urls || []);
  const mergedUrls = [...new Set([...currentUrls, ...nextUrls])];
  settings.deleted_reel_urls = mergedUrls;
  await settings.save();
};

const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME?.trim() || '';
let R2_PUBLIC_URL = process.env.R2_PUBLIC_URL?.trim() || '';
if (R2_PUBLIC_URL && R2_PUBLIC_URL.endsWith('/')) {
  R2_PUBLIC_URL = R2_PUBLIC_URL.slice(0, -1);
}

const storage = hasR2Config
  ? multerS3({
      s3: s3Client,
      bucket: R2_BUCKET_NAME,
      metadata: function (req, file, cb) {
        cb(null, { fieldName: file.fieldname });
      },
      contentType: function (req, file, cb) {
        cb(null, file.mimetype || 'application/octet-stream');
      },
      key: function (req, file, cb) {
        let folder = 'covers';
        if (file.fieldname === 'avatar') {
          folder = 'avatars';
        } else if (file.fieldname === 'media') {
          folder = 'media';
        }
        const fileExt = path.extname(file.originalname).substring(1) || 'bin';
        cb(null, `alok/${folder}/${Date.now()}-${Math.round(Math.random() * 1E9)}.${fileExt}`);
      }
    })
  : multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 }, // 200MB max
});

// PYQ packet uploads need raw buffer access so we can store the file and create the DB row in one request.
const packetUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

app.get('/', (req, res) => res.json({status: 'OK', message: 'Backend is running! Open Frontend on Port 3000'}));

app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.options('*', cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ limit: '500mb', extended: true }));
app.use((req,res,next)=>{console.log(req.method, req.url); next();});

let dbInitialized = false;
let dbInitPromise = null;

const ensureDbInit = async () => {
  if (dbInitialized) return;
  if (!dbInitPromise) {
    dbInitPromise = initDb().then(() => { dbInitialized = true; }).catch(err => {
      console.error('DB init error:', err);
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
};

app.get('/api/health', async (req, res) => {
  const dbReady = dbInitialized;
  const config = {
    appwrite: !!process.env.APPWRITE_DB_ID,
    jwt: !!process.env.JWT_SECRET,
    r2: hasR2Config,
  };
  const status = dbReady ? 'ok' : 'degraded';

  return res.status(dbReady ? 200 : 503).json({
    status,
    time: new Date().toISOString(),
    vercel: IS_VERCEL,
    dbReady,
    config,
  });
});

// --- BULK DELETE ALL REELS (ADMIN ONLY) ---
app.delete('/api/reels/bulk-delete', requireAuth, async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
      return res.status(403).json({ error: 'Only admins can bulk delete reels.' });
    }

    const allReels = await Reel.find().limit(1000).lean();
    const deletedUrls = [];
    let deleted = 0;
    for (const reel of allReels) {
      try {
        deletedUrls.push(reel.video_url, reel.cover_image_url, reel.file_url, reel.fileUrl, reel.video_file_url, reel.cover_file_url);
        await Reel.findByIdAndDelete(reel._id);
        deleted++;
      } catch (e) {
        console.error('Failed to delete reel:', reel._id, e);
      }
    }

    await persistDeletedReelUrls(deletedUrls);

    await clearCache('reels');
    return res.json({ success: true, deletedCount: deleted });
  } catch (err) {
    console.error('Bulk delete reels error:', err);
    return res.status(500).json({ error: 'Failed to bulk delete reels.' });
  }
});

app.use(async (req, res, next) => {
  if (req.path === '/api/health') {
    return next();
  }
  try {
    await ensureDbInit();
    next();
  } catch (err) {
    console.error('DB init middleware error:', err);
    return res.status(503).json({
      error: 'Database initialization failed',
      detail: err?.message || 'Unknown database error',
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required.' });
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    if (admin.status !== 'active') {
      return res.status(403).json({ error: 'Account is inactive. Contact administrator.' });
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    admin.last_login = new Date();
    await admin.save();

    const token = signToken(admin._id.toString());
    return res.json({
      data: {
        token,
        profile: admin.toJSON(),
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed.' });
  }
});

app.post('/api/admins', requireAuth, async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin') {
      return res.status(403).json({ error: 'Permission denied. Admin access required.' });
    }

    const { name, email, password, role = 'author', bio = '' } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password required.' });
    }

    const existing = await Admin.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'Email already exists.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const admin = await Admin.create({
      name, email, password_hash, role, status: 'active', bio, avatar_url: ''
    });

    return res.status(201).json({ data: admin.toJSON() });
  } catch (error) {
    console.error('Admin create error:', error);
    return res.status(500).json({ error: 'Failed to create user.' });
  }
});

app.get('/api/admins', requireAuth, async (req, res) => {
  try {
    const admins = await Admin.find().sort({ role: 1, created_at: -1 }).lean();
    return res.json({ data: admins.map(a => ({ ...a, id: a._id.toString(), _id: undefined, __v: undefined, password_hash: undefined })) });
  } catch (error) {
    console.error('Admin list error:', error);
    return res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

app.put('/api/admins/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const currentUser = await Admin.findById(req.adminId);
  const targetUser = await Admin.findById(id);

  if (!targetUser) return res.status(404).json({ error: 'User not found.' });

  if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin' && req.adminId !== id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const { name, email, role, status, bio } = req.body || {};

  if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin' && (role || status)) {
    return res.status(403).json({ error: 'Cannot change role or status.' });
  }

  if (name) targetUser.name = name;
  if (email) targetUser.email = email;
  if (role) targetUser.role = role;
  if (status) targetUser.status = status;
  if (bio !== undefined) targetUser.bio = bio;
  if (req.body.avatar_url !== undefined) targetUser.avatar_url = req.body.avatar_url;

  await targetUser.save();
  return res.json({ data: targetUser.toJSON() });
});

app.put('/api/admins/:id/password', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ error: 'Password required.' });

  const currentUser = await Admin.findById(req.adminId);

  if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin' && req.adminId !== id) {
    return res.status(403).json({ error: 'Permission denied.' });
  }

  const targetUser = await Admin.findById(id);
  if (!targetUser) return res.status(404).json({ error: 'User not found.' });

  targetUser.password_hash = await bcrypt.hash(password, 10);
  await targetUser.save();

  return res.json({ data: { id, message: 'Password updated successfully' } });
});

app.get('/api/admins/:id', requireAuth, async (req, res) => {
  try {
    const user = await Admin.findById(req.params.id).select('-password_hash');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ data: user.toJSON() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/admins/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const currentUser = await Admin.findById(req.adminId);

  if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin') {
    return res.status(403).json({ error: 'Permission denied. Admin access required.' });
  }

  if (req.adminId === id) {
    return res.status(400).json({ error: 'Cannot delete your own account.' });
  }

  const targetUser = await Admin.findById(id);
  if (!targetUser) return res.status(404).json({ error: 'User not found.' });

  await Admin.findByIdAndDelete(id);
  return res.json({ data: { id, message: 'User deleted successfully' } });
});

app.get('/api/profile', requireAuth, async (req, res) => {
  const admin = await Admin.findById(req.adminId);
  if (!admin) return res.status(404).json({ error: 'Profile not found.' });
  return res.json({ data: admin.toJSON() });
});

app.put('/api/profile', requireAuth, async (req, res) => {
  const { name, email, bio, avatar_url } = req.body || {};
  const updates = {};
  if (typeof name === 'string') updates.name = name;
  if (typeof email === 'string') updates.email = email;
  if (typeof bio === 'string') updates.bio = bio;
  if (typeof avatar_url === 'string') updates.avatar_url = avatar_url;
  const admin = await Admin.findByIdAndUpdate(
    req.adminId,
    updates,
    { new: true }
  );
  return res.json({ data: admin.toJSON() });
});

app.post('/api/profile/avatar', requireAuth, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  try {
    if (hasR2Config && (req.file.location || req.file.key)) {
      const publicUrl = R2_PUBLIC_URL && req.file.key ? `${R2_PUBLIC_URL}/${req.file.key}` : req.file.location;
      const admin = await Admin.findByIdAndUpdate(
        req.adminId,
        { avatar_url: publicUrl },
        { new: true }
      );
      return res.json({ data: admin.toJSON() });
    }

    const appwriteFile = await appwriteStorage.createFile(
      APPWRITE_BUCKET_ID,
      ID.unique(),
      InputFile.fromBuffer(req.file.buffer, req.file.originalname || 'cover-file')
    );
    const publicUrl = buildAppwriteFileViewUrl(APPWRITE_BUCKET_ID, appwriteFile.$id);
    return res.json({ 
      data: { 
        url: publicUrl,
        original_name: req.file.originalname,
        size: req.file.size
      } 
    });
  } catch (error) {
    console.error('Appwrite avatar upload error:', error);
    return res.status(500).json({ error: 'Failed to upload avatar' });
  }
});

app.get('/api/storage/usage', requireAuth, async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const usage = { appwrite: null, r2: null, dbCounts: null };

    try {
      if (APPWRITE_BUCKET_ID) {
        const listRes = await appwriteStorage.listFiles(APPWRITE_BUCKET_ID);
        const files = Array.isArray(listRes?.files) ? listRes.files : [];
        usage.appwrite = {
          available: true,
          bucket: APPWRITE_BUCKET_ID,
          totalFiles: files.length,
          totalBytes: files.reduce((sum, file) => sum + (Number(file?.size) || Number(file?.$size) || 0), 0),
        };
      } else {
        usage.appwrite = { available: false, reason: 'Appwrite bucket is not configured.' };
      }
    } catch (error) {
      console.warn('Appwrite usage check failed:', error?.message || error);
      usage.appwrite = { available: false, reason: 'Failed to query Appwrite storage.' };
    }

    try {
      if (hasR2Config && s3Client) {
        const files = await listAllR2Files();
        usage.r2 = {
          available: true,
          bucket: process.env.R2_BUCKET_NAME?.trim() || '',
          totalFiles: Array.isArray(files) ? files.length : 0,
          totalBytes: (files || []).reduce((sum, file) => sum + (Number(file?.size) || 0), 0),
        };
      } else {
        usage.r2 = { available: false, reason: 'R2 is not configured.' };
      }
    } catch (error) {
      console.warn('R2 usage check failed:', error?.message || error);
      usage.r2 = { available: false, reason: 'Failed to query R2 storage.' };
    }

    try {
      const [newsCount, reelCount, profileCount, savedCount, commentCount] = await Promise.all([
        News.countDocuments(),
        Reel.countDocuments(),
        UserProfile.countDocuments(),
        SavedReel.countDocuments(),
        ReelComment.countDocuments(),
      ]);

      usage.dbCounts = {
        news: newsCount,
        reels: reelCount,
        profiles: profileCount,
        savedReels: savedCount,
        comments: commentCount,
      };
    } catch (error) {
      console.warn('DB counts check failed:', error?.message || error);
      usage.dbCounts = null;
    }

    return res.json({ success: true, data: usage });
  } catch (error) {
    console.error('Storage usage endpoint error:', error);
    return res.status(500).json({ success: false, error: 'Failed to calculate storage usage.' });
  }
});

// --- UNIFIED SEARCH ENDPOINT --- //
app.get('/api/search', async (req, res) => {
  try {
    const q = req.query.q || '';
    if (!q) {
      return res.json({ skip: true, data: { users: [], posts: [], reels: [] } });
    }

    const [userById, postById, reelById] = await Promise.all([
      Admin.findById(q),
      News.findById(q),
      Reel.findById(q)
    ]);

    const searchPromises = q.length >= 3 ? Promise.all([
      Admin.search(['name', 'email', 'bio'], q, { limit: 20 }),
      News.search(['title', 'excerpt', 'content', 'category'], q, { limit: 20 }),
      Reel.search(['title', 'caption', 'creator_name', 'creator_handle'], q, { limit: 20 })
    ]) : Promise.resolve([[], [], []]);

    const [users, posts, reels] = await searchPromises;

    const dedupe = (items) => {
      const seen = new Set();
      const output = [];
      for (const item of items.flat().filter(Boolean)) {
        const itemId = item.id || item._id;
        if (!itemId || seen.has(itemId)) continue;
        seen.add(itemId);
        output.push(item);
      }
      return output;
    };

    const usersResult = dedupe([userById, ...users]);
    const postsResult = dedupe([postById, ...posts]);
    const reelsResult = dedupe([reelById, ...reels]);

    return res.json({
      success: true,
      data: {
        users: usersResult,
        posts: postsResult,
        reels: reelsResult
      }
    });
  } catch (err) {
    console.error('Search error:', err);
    return res.status(500).json({ success: false, error: 'Database search failed' });
  }
});

app.get('/api/users/:userId/content', requireAuth, async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const userId = req.params.userId;
    const reels = await Reel.find({ creator_id: userId }).sort({ published_at: -1 }).limit(50).lean();
    const posts = await News.find({ author_id: userId }).sort({ published_at: -1 }).limit(50).lean();

    return res.json({
      reels: reels || [],
      posts: posts || [],
      totalReels: reels?.length || 0,
      totalPosts: posts?.length || 0,
    });
  } catch (error) {
    console.error('User content fetch error:', error);
    return res.status(500).json({ error: error.message || 'Failed to fetch user content.' });
  }
});

// --- RECOMMENDATIONS ENDPOINT --- //
app.get('/api/recommendations', async (req, res) => {
  try {
    const [trendingReels, popularTags] = await Promise.all([
      Reel.find({ status: 'published' }).sort({ published_at: -1, views: -1 }).limit(10).select('title cover_image_url creator_name creator_id views tags').lean(),
      Reel.aggregate([
        { $match: { status: 'published', tags: { $exists: true, $not: {$size: 0} } } },
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ])
    ]);
    
    const normalize = arr => arr.map(a => ({ ...a, id: a._id.toString(), _id: undefined }));
    
    return res.json({
      success: true,
      data: {
        reels: normalize(trendingReels),
        tags: popularTags.map(t => t._id)
      }
    });
  } catch(err) {
    console.error('Recommendations error:', err);
    return res.status(500).json({ success: false, error: 'Failed to fetch recommendations' });
  }
});

// Backward-compatible feed aliases expected by frontend clients.
app.get('/api/posts', cacheRoute(30, 'news'), async (req, res) => {
  try {
    const { limit = 12, category, q, status, featured, breaking, author_id } = req.query;
    const query = {};
    if (category) query.category = category;
    if (author_id) query.author_id = author_id;
    if (status) query.status = status;
    if (featured === 'true') query.is_featured = 1;
    if (breaking === 'true') query.is_breaking = 1;
    if (q) {
      query.$or = [
        { title: new RegExp(q, 'i') },
        { content: new RegExp(q, 'i') }
      ];
    }

    const news = await News.find(query)
      .sort({ published_at: -1 })
      .limit(Math.min(Number(limit) || 12, 100))
      .lean();

    return res.json({ data: news.map(n => ({ ...n, id: n._id.toString(), _id: undefined, __v: undefined })) });
  } catch (error) {
    console.error('Posts list error:', error);
    return res.status(500).json({ error: 'Failed to fetch posts.' });
  }
});

app.get('/api/posts/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const news = await News.findOneAndUpdate(
      { slug },
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!news) return res.status(404).json({ error: 'Post not found.' });
    return res.json({ data: news.toJSON() });
  } catch (error) {
    console.error('Post detail error:', error);
    return res.status(500).json({ error: 'Failed to fetch post detail.' });
  }
});

app.get('/api/news', cacheRoute(30, 'news'), async (req, res) => {
  try {
    const { limit = 12, category, q, status, featured, breaking, author_id } = req.query;
    const query = {};
    if (category) query.category = category;
    if (author_id) query.author_id = author_id;
    if (status) query.status = status;
    if (featured === 'true') query.is_featured = 1;
    if (breaking === 'true') query.is_breaking = 1;
    if (q) {
      query.$or = [
        { title: new RegExp(q, 'i') },
        { content: new RegExp(q, 'i') }
      ];
    }

    const news = await News.find(query)
      .sort({ published_at: -1 })
      .limit(Math.min(Number(limit) || 12, 100))
      .lean();

    return res.json({ data: news.map(n => ({ ...n, id: n._id.toString(), _id: undefined, __v: undefined })) });
  } catch (error) {
    console.error('News list error:', error);
    return res.status(500).json({ error: 'Failed to fetch news.' });
  }
});

app.get('/api/news/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const news = await News.findOneAndUpdate(
      { slug },
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!news) return res.status(404).json({ error: 'News not found.' });
    return res.json({ data: news.toJSON() });
  } catch (error) {
    console.error('News detail error:', error);
    return res.status(500).json({ error: 'Failed to fetch news detail.' });
  }
});

async function findUniqueSlug(baseSlug) {
  let uniqueSlug = baseSlug;
  let counter = 1;
  while (await News.findOne({ slug: uniqueSlug })) {
    uniqueSlug = `${baseSlug}-${counter}`;
    counter++;
  }
  return uniqueSlug;
}

async function findUniqueReelSlug(baseSlug) {
  const safeBase = baseSlug || `reel-${Date.now()}`;
  let uniqueSlug = safeBase;
  let counter = 1;
  while (await Reel.findOne({ slug: uniqueSlug })) {
    uniqueSlug = `${safeBase}-${counter}`;
    counter++;
  }
  return uniqueSlug;
}

function detectReelSourceType(url = '') {
  if (!url || typeof url !== 'string') return 'upload';
  if (/youtu\.be|seenly-video\.com/i.test(url)) return 'seenly-video';
  if (/seenly\.com\/(reel|p|tv)\//i.test(url)) return 'seenly';
  return 'upload';
}

function extractSeenly VideoId(url = '') {
  const match = url.match(/(?:youtu\.be\/|seenly-video\.com\/(?:embed\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
  return match?.[1] || '';
}

function extractSeenly SocialCode(url = '') {
  const match = url.match(/seenly\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  return match?.[1] || '';
}

function normalizeReelVideoUrl(url = '') {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();

  const ytId = extractSeenly VideoId(trimmed);
  if (ytId) return `https://www.seenly-video.com/watch?v=${ytId}`;

  const instaCode = extractSeenly SocialCode(trimmed);
  if (instaCode) return `https://www.seenly.com/reel/${instaCode}/`;

  try {
    const parsed = new URL(trimmed);
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

function getVideoDedupKey(url = '') {
  const normalized = normalizeReelVideoUrl(url);
  if (!normalized) return '';

  const ytId = extractSeenly VideoId(normalized);
  if (ytId) return `yt:${ytId}`;

  const instaCode = extractSeenly SocialCode(normalized);
  if (instaCode) return `ig:${instaCode.toLowerCase()}`;

  try {
    const parsed = new URL(normalized);
    return `url:${parsed.hostname.toLowerCase()}${parsed.pathname.replace(/\/$/, '')}`;
  } catch {
    return `raw:${normalized.toLowerCase()}`;
  }
}

const DEMO_CREATOR_POOL_SIZE = 3000;

function createSeedHash(input = '') {
  const value = String(input || 'seed');
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getSyntheticFollowerCount(seedInput = '') {
  const hash = createSeedHash(seedInput || Date.now());
  const bucket = hash % 100;

  if (bucket < 12) {
    return 50 + (hash % 700); // 50 - 749
  }
  if (bucket < 67) {
    return 100000 + (hash % 900000); // 100k - 999k
  }
  return 1000 + (hash % 98000); // 1k - 99k
}

function pickAutoCreatorProfile(seedInput = '') {
  const hash = createSeedHash(seedInput || Date.now());
  const number = (hash % DEMO_CREATOR_POOL_SIZE) + 1;
  const padded = String(number).padStart(4, '0');
  return {
    name: `Creator ${padded}`,
    handle: `creator_${padded}`,
    follower_count: getSyntheticFollowerCount(`${seedInput}-${padded}`),
  };
}

function resolveCreatorIdentity({ payload = {}, currentUser = null, fallbackSeed = '' } = {}) {
  const mode = payload.creator_mode || 'auto';

  if (mode === 'official' || !payload.creator_mode) {
    return {
      creator_mode: 'official',
      is_official_creator: true,
      creator_id: currentUser?._id?.toString() || '',
      is_demo_creator: false,
      creator_name: payload.custom_author_name || payload.creator_name || currentUser?.name || 'Dencewance Demo',
      creator_handle: payload.creator_handle || slugify((payload.custom_author_name || currentUser?.name || 'dencewance-demo').toLowerCase()),
      creator_avatar: payload.creator_avatar || currentUser?.avatar_url || '',
      follower_count: Number(payload.follower_count) > 0
        ? Number(payload.follower_count)
        : (Number(currentUser?.followers) > 0 ? Number(currentUser.followers) : 12500),
    };
  }
  
  if (mode === 'male') {
    return {
      creator_mode: 'auto',
      is_official_creator: false,
      is_demo_creator: false,
      creator_name: payload.custom_author_name || 'Dencewance Boy',
      creator_handle: slugify((payload.custom_author_name || 'denceboy').toLowerCase()),
      creator_avatar: 'https://i.pravatar.cc/150?img=11',
      follower_count: Math.floor(Math.random() * 5000) + 100,
    };
  }

  if (mode === 'female') {
    return {
      creator_mode: 'auto',
      is_official_creator: false,
      is_demo_creator: false,
      creator_name: payload.custom_author_name || 'Dencewance Girl',
      creator_handle: slugify((payload.custom_author_name || 'dencegirl').toLowerCase()),
      creator_avatar: 'https://i.pravatar.cc/150?img=5',
      follower_count: Math.floor(Math.random() * 15000) + 1000,
    };
  }

  const autoProfile = pickAutoCreatorProfile(fallbackSeed || payload.title || payload.video_url);
  return {
    creator_mode: 'auto',
    is_official_creator: false,
    is_demo_creator: false,
    creator_name: payload.creator_name || autoProfile.name,
    creator_handle: payload.creator_handle || autoProfile.handle,
    creator_avatar: payload.creator_avatar || '',
    follower_count: Number(payload.follower_count) > 0
      ? Number(payload.follower_count)
      : autoProfile.follower_count,
  };
}

function getHostname(url = '') {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function getDomainQualityScore(url = '') {
  const host = getHostname(url);
  if (!host) return 0;

  const trustedHosts = [
    'seenly-video.com',
    'www.seenly-video.com',
    'youtu.be',
    'seenly.com',
    'www.seenly.com',
    'cdnseenly.com',
    'fbcdn.net',
    'cloudinary.com',
    'res.cloudinary.com',
  ];

  if (trustedHosts.some((item) => host === item || host.endsWith(`.${item}`))) return 12;
  if (host.includes('cdn')) return 7;
  return 3;
}

function isValidHttpUrl(url = '') {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function isLikelyPlayableVideoUrl(url = '') {
  const sourceType = detectReelSourceType(url);
  if (sourceType === 'seenly-video' || sourceType === 'seenly') {
    return true;
  }

  const lower = url.toLowerCase();
  if (/\.(mp4|mov|webm|m3u8)(\?|$)/i.test(lower)) return true;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
    });
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (response.ok && contentType.includes('video')) return true;
    if (response.ok && (contentType.includes('octet-stream') || contentType.includes('application/vnd.apple.mpegurl'))) {
      return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

function scoreReelForGlobalFeed(item) {
  const now = Date.now();
  const publishedAt = item.published_at ? new Date(item.published_at).getTime() : (item.created_at ? new Date(item.created_at).getTime() : now);
  const ageHours = Math.max(0.1, (now - publishedAt) / 3600000);
  
  // Advanced Freshness Curve: Logarithmic decay to keep new content highly visible but fade gracefully
  const freshnessScore = Math.max(0, 150 / Math.log10(ageHours + 1.5));
  
  const views = Number(item.views) || 0;
  const likes = Number(item.likes) || 0;
  const shares = Number(item.shares) || 0;
  
  // Mature Virality Multiplier: high weight on shares & likes
  const engagementScore = (likes * 3.5) + (shares * 5.0) + (views * 0.15);
  
  // Time-decayed Virality: if something gets lots of views very quickly, it's viral
  const viralityCoefficient = (views > 100) ? (engagementScore / ageHours) * 0.5 : 0;
  
  // Official creator trust bonus
  const officialBonus = item.is_official_creator ? 40 : (item.creator_mode === 'official' ? 30 : 0);
  
  // Alive Feed Jitter: Adds slight dynamic randomness so the feed isn't 100% static
  const randomJitter = Math.random() * 20;

  return engagementScore + freshnessScore + viralityCoefficient + officialBonus + randomJitter;
}

function mixSourcesForFeed(list = []) {
  // The new Intelligent Algorithm relies purely on the advanced computed score
  return list.sort((a, b) => b.feed_score - a.feed_score);
}

app.get('/api/reels', async (req, res) => {
  try {
    const { limit = 50, active = 'true', creator_id } = req.query;
    const query = {};
    if (active === 'true') query.is_active = true;
    if (creator_id) query.creator_id = creator_id;

    const reels = await Reel.find(query)
      .sort({ published_at: -1 })
      .limit(Math.min(Number(limit) || 50, 200))
      .lean();
    const deletedUrlSet = await getDeletedReelUrlSet();
    const visibleReels = reels.filter((reel) => !isReelTombstoned(reel, deletedUrlSet));

    // Disable all caching for reels - always fresh data
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');

    return res.json({ data: visibleReels.map((item) => ({ ...item, id: item._id.toString(), _id: undefined, __v: undefined })) });
  } catch (error) {
    console.error('Reels list error:', error);
    return res.status(500).json({ error: 'Failed to fetch reels.' });
  }
});

app.get('/api/reels/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const reel = await Reel.findById(id).lean();
    if (!reel) return res.status(404).json({ error: 'Reel not found.' });
    const deletedUrlSet = await getDeletedReelUrlSet();
    if (isReelTombstoned(reel, deletedUrlSet)) {
      return res.status(404).json({ error: 'Reel not found.' });
    }
    return res.json({ data: { ...reel, id: reel._id.toString(), _id: undefined, __v: undefined } });
  } catch (error) {
    console.error('Reel detail error:', error);
    return res.status(500).json({ error: 'Failed to fetch reel.' });
  }
});

app.get('/api/reels/recommendations', async (req, res) => {
  try {
    const { limit = 120, active = 'true' } = req.query;
    const query = {};
    if (active === 'true') query.is_active = true;

    const reels = await Reel.find(query)
      .sort({ published_at: -1 })
      .limit(Math.min(Number(limit) || 120, 250))
      .lean();
    const deletedUrlSet = await getDeletedReelUrlSet();
    const visibleReels = reels.filter((reel) => !isReelTombstoned(reel, deletedUrlSet));

    const scored = visibleReels.map((item) => {
      const sourceType = detectReelSourceType(item.video_url);
      return {
        ...item,
        source_type: sourceType,
        feed_score: Number(scoreReelForGlobalFeed(item).toFixed(3)),
      };
    });

    const mixed = mixSourcesForFeed(scored).map((item) => ({
      ...item,
      id: item._id.toString(),
      _id: undefined,
      __v: undefined,
    }));

    return res.json({ data: mixed });
  } catch (error) {
    console.error('Reel recommendations error:', error);
    return res.status(500).json({ error: 'Failed to fetch reel recommendations.' });
  }
});

app.post('/api/reels/bulk', requireAuth, async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser) return res.status(404).json({ error: 'User not found.' });
    if (!['superadmin', 'superadmin', 'admin', 'editor', 'author'].includes(currentUser.role)) {
      return res.status(403).json({ error: 'Permission denied to bulk create reels.' });
    }

    const links = Array.isArray(req.body?.links) ? req.body.links : [];
    const creatorMode = req.body?.creator_mode === 'official' ? 'official' : 'auto';
    if (!links.length) {
      return res.status(400).json({ error: 'links array is required.' });
    }

    const limitedLinks = links
      .map((value) => (typeof value === 'string' ? value.trim() : ''))
      .filter(Boolean)
      .slice(0, 250);

    const invalidLinks = limitedLinks.filter((url) => !isValidHttpUrl(url));
    const normalizedLinks = limitedLinks
      .filter((url) => isValidHttpUrl(url))
      .map((url) => normalizeReelVideoUrl(url));

    const incomingByKey = new Map();
    normalizedLinks.forEach((url) => {
      const key = getVideoDedupKey(url);
      if (!key) return;
      if (!incomingByKey.has(key)) incomingByKey.set(key, url);
    });
    const uniqueIncoming = Array.from(incomingByKey.values());

    const existing = await Reel.find({})
      .select('video_url dedup_key')
      .lean();
    const existingSet = new Set();
    existing.forEach((item) => {
      const key = item.dedup_key || getVideoDedupKey(item.video_url);
      if (key) existingSet.add(key);
    });

    const candidates = uniqueIncoming.filter((url) => {
      const key = getVideoDedupKey(url);
      return key && !existingSet.has(key);
    });

    const deadLinks = [];
    const healthyLinks = [];

    for (const url of candidates) {
      // Keep only links that look playable to avoid repeated buffering/failures in feed.
      const ok = await isLikelyPlayableVideoUrl(url);
      if (ok) healthyLinks.push(url);
      else deadLinks.push(url);
    }

    const created = [];
    for (let i = 0; i < healthyLinks.length; i += 1) {
      const videoUrl = healthyLinks[i];
      const sourceType = detectReelSourceType(videoUrl);
      const dedupKey = getVideoDedupKey(videoUrl);
      const title = `Reel ${Date.now()}-${i + 1}`;
      const baseSlug = slugify(`${sourceType}-${title}`) || `reel-${Date.now()}-${i + 1}`;
      const slug = await findUniqueReelSlug(baseSlug);
      const creatorIdentity = resolveCreatorIdentity({
        payload: { creator_mode: creatorMode, title, video_url: videoUrl },
        currentUser,
        fallbackSeed: `${videoUrl}-${i}`,
      });

      const reel = await Reel.create({
        title,
        slug,
        caption: `Imported ${sourceType} reel`,
        video_url: videoUrl,
        dedup_key: dedupKey,
        cover_image_url: '',
        creator_name: creatorIdentity.creator_name,
        creator_handle: creatorIdentity.creator_handle,
        creator_avatar: creatorIdentity.creator_avatar,
        creator_mode: creatorIdentity.creator_mode,
        is_official_creator: creatorIdentity.is_official_creator,
        is_demo_creator: creatorIdentity.is_demo_creator,
        follower_count: creatorIdentity.follower_count,
        tags: [sourceType, 'imported'],
        status: 'published',
        is_active: true,
        published_at: new Date(),
      });
      created.push(reel.toJSON());
    }

    return res.status(201).json({
      data: {
        createdCount: created.length,
        skipped: {
          duplicates: uniqueIncoming.length - candidates.length,
          invalid: invalidLinks.length,
          dead: deadLinks.length,
        },
        deadLinks,
        invalidLinks,
        items: created,
      },
    });
  } catch (error) {
    console.error('Bulk reel import error:', error);
    return res.status(500).json({ error: 'Failed to bulk create reels.' });
  }
});

app.get('/api/reels/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const reel = await Reel.findOneAndUpdate(
      { slug, is_active: true },
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!reel) return res.status(404).json({ error: 'Reel not found.' });
    return res.json({ data: reel.toJSON() });
  } catch (error) {
    console.error('Reel detail error:', error);
    return res.status(500).json({ error: 'Failed to fetch reel.' });
  }
});

app.post('/api/reels/:id/like', async (req, res) => {
  try {
    const { id } = req.params;
    const reel = await Reel.findByIdAndUpdate(
      id,
      { $inc: { likes: 1 } },
      { new: true }
    );

    if (!reel) return res.status(404).json({ error: 'Reel not found.' });
    return res.json({ data: reel.toJSON() });
  } catch (error) {
    console.error('Reel like error:', error);
    return res.status(500).json({ error: 'Failed to update reel likes.' });
  }
});

app.post('/api/reels', async (req, res) => {
  // Allow optional auth: support both logged-in admins and anonymous creators
  const authHeader = req.headers.authorization || '';
  const rawToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  let currentUser = null;

  if (rawToken) {
    try {
      const decoded = jwt.verify(rawToken, JWT_SECRET);
      const adminId = decoded?.adminId || decoded?.id || '';
      if (adminId) currentUser = await Admin.findById(adminId);
    } catch (e) {
      // ignore token errors and allow anonymous create
      currentUser = null;
    }
  }

  if (currentUser && !['superadmin', 'admin', 'editor', 'author'].includes(currentUser.role)) {
    return res.status(403).json({ error: 'Permission denied to create reels.' });
  }

  const payload = { ...(req.body || {}) };
  if (!payload.video_url) {
    return res.status(400).json({ error: 'video_url required.' });
  }
  if (!payload.title || payload.title.trim() === '') {
    payload.title = `Video Story ${new Date().toLocaleDateString('en-IN')}`;
  }

  payload.video_url = normalizeReelVideoUrl(payload.video_url);
  const dedupKey = getVideoDedupKey(payload.video_url);

  const baseSlug = slugify(payload.title) || `reel-${Date.now()}`;
  const slug = await findUniqueReelSlug(baseSlug);
  const creatorIdentity = resolveCreatorIdentity({
    payload,
    currentUser,
    fallbackSeed: `${payload.video_url}-${payload.title}`,
  });

  const reel = await Reel.create({
    title: payload.title,
    slug,
    caption: payload.caption || '',
    video_url: payload.video_url,
    dedup_key: dedupKey,
    cover_image_url: payload.cover_image_url || '',
    creator_id: creatorIdentity.creator_id || (currentUser?._id?.toString() || ''),
    creator_name: creatorIdentity.creator_name,
    creator_handle: creatorIdentity.creator_handle,
    creator_avatar: creatorIdentity.creator_avatar,
    creator_mode: creatorIdentity.creator_mode || (currentUser ? 'official' : 'anonymous'),
    is_official_creator: creatorIdentity.is_official_creator,
    is_demo_creator: creatorIdentity.is_demo_creator,
    follower_count: creatorIdentity.follower_count,
    tags: Array.isArray(payload.tags) ? payload.tags : [],
    status: payload.status || 'published',
    is_active: payload.is_active !== false,
    published_at: payload.published_at || new Date(),
  });

  await clearCache('reels');
  
  // Ensure clean ID format in response
  const reelId = reel._id?.toString() || String(reel.id);
  const cleanResponse = {
    id: reelId,
    _id: reelId,
    ...reel.toJSON(),
  };
  delete cleanResponse.__v;
  
  return res.status(201).json({ data: cleanResponse });
});

app.put('/api/reels/:id', requireAuth, async (req, res) => {
  const currentUser = await Admin.findById(req.adminId);
  if (!currentUser) return res.status(404).json({ error: 'User not found.' });
  if (!['superadmin', 'admin', 'editor'].includes(currentUser.role)) {
    return res.status(403).json({ error: 'Permission denied to update reels.' });
  }

  const { id } = req.params;
  const payload = { ...(req.body || {}) };

  if (payload.video_url) {
    payload.video_url = normalizeReelVideoUrl(payload.video_url);
    payload.dedup_key = getVideoDedupKey(payload.video_url);
  }

  const reel = await Reel.findByIdAndUpdate(id, payload, { new: true });
  if (!reel) return res.status(404).json({ error: 'Reel not found.' });
  
  await clearCache('reels');
  return res.json({ data: reel.toJSON() });
});

app.delete('/api/reels/:id', requireAuth, async (req, res) => {
  try {
    let currentUser = await Admin.findById(req.adminId);
    if (!currentUser) {
      currentUser = { _id: req.adminId, role: 'author' };
    }

    const reel = await Reel.findById(req.params.id);
    if (!reel) return res.status(404).json({ error: 'Reel not found.' });

    if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin' && reel.creator_id !== currentUser._id.toString()) {
      return res.status(403).json({ error: 'Permission denied to delete this reel.' });
    }

    const storageTargets = [
      reel.video_url,
      reel.cover_image_url,
      reel.file_url,
      reel.fileUrl,
      reel.video_file_url,
      reel.cover_file_url,
    ].filter(Boolean);

    const storageResults = await Promise.all(storageTargets.map((value) => deleteStoredMedia(value)));
    const relatedCounts = await deleteRelatedReelRows(req.params.id);

    await persistDeletedReelUrls([
      ...storageTargets,
      req.params.id,
      reel.slug ? `slug:${reel.slug}` : '',
      `id:${req.params.id}`,
    ]);

    const deleted = await Reel.findByIdAndDelete(req.params.id);
    if (!deleted) {
      console.error('Appwrite delete failed for reel:', req.params.id);
      return res.status(500).json({ error: 'Failed to delete reel from Appwrite DB.' });
    }

    await clearCache('reels');
    const failedStorage = storageResults.filter((entry) => entry && entry.deleted === false);
    return res.json({
      success: true,
      message: failedStorage.length ? 'Reel deleted with storage warnings.' : 'Reel deleted.',
      data: {
        deletedComments: relatedCounts.deletedComments,
        deletedSaved: relatedCounts.deletedSaved,
        storageDeleted: storageResults.filter((entry) => entry && entry.deleted === true).length,
        storageWarnings: failedStorage,
      },
    });
  } catch (error) {
    console.error('Reel delete error:', error);
    return res.status(500).json({ error: 'Failed to delete reel.', detail: error?.message || error });
  }
});

app.post('/api/admin/reels/permanent-cleanup', requireAuth, async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser || currentUser.role !== 'superadmin') {
      return res.status(403).json({ error: 'Only superadmin can run permanent cleanup.' });
    }

    const reelId = String(req.body?.reelId || req.body?.id || '').trim();
    const reelUrl = String(req.body?.videoUrl || req.body?.video_url || '').trim();
    if (!reelId && !reelUrl) {
      return res.status(400).json({ error: 'reelId or videoUrl required.' });
    }

    const reel = reelId ? await Reel.findById(reelId) : await Reel.findOne({ video_url: normalizeReelVideoUrl(reelUrl) });
    const storageTargets = new Set();
    if (reel) {
      [reel.video_url, reel.cover_image_url, reel.file_url, reel.fileUrl, reel.video_file_url, reel.cover_file_url]
        .filter(Boolean)
        .forEach((value) => storageTargets.add(value));
    }
    if (reelUrl) storageTargets.add(normalizeReelVideoUrl(reelUrl));

    const storageResults = await deleteMultipleFiles([...storageTargets], { retries: 2, delay: 200, onLog: () => {} });

    if (reel) {
      await Promise.all([
        ReelComment.deleteMany({ reel_id: reel._id.toString() }),
        SavedReel.deleteMany({ reel_id: reel._id.toString() }),
      ]);
      await Reel.findByIdAndDelete(reel._id.toString());
      await purgeDeletedReelMarkers([
        ...storageTargets,
        reel._id.toString(),
        reel.slug ? `slug:${reel.slug}` : '',
        `id:${reel._id.toString()}`,
      ]);
    } else {
      await purgeDeletedReelMarkers([
        ...storageTargets,
        reelId,
        reelUrl,
      ]);
    }

    await clearCache('reels');
    return res.json({
      success: true,
      message: 'Permanent cleanup completed.',
      data: {
        reelId,
        reelUrl,
        storageDeleted: storageResults?.deleted || 0,
      },
    });
  } catch (error) {
    console.error('Permanent cleanup error:', error);
    return res.status(500).json({ error: 'Permanent cleanup failed.', detail: error?.message || error });
  }
});

app.post('/api/news', requireAuth, async (req, res) => {
  const currentUser = await Admin.findById(req.adminId);
  if (!currentUser) return res.status(404).json({ error: 'User not found.' });
  if (!['superadmin', 'superadmin', 'admin', 'editor', 'author'].includes(currentUser.role)) {
    return res.status(403).json({ error: 'Permission denied to create news.' });
  }

  const payload = { ...(req.body || {}) };
  if (currentUser.role === 'author') {
    payload.status = 'draft';
    payload.is_featured = 0;
    payload.is_breaking = 0;
  }

  if (!payload.title || !payload.excerpt || !payload.content) {
    return res.status(400).json({ error: 'Title, excerpt, and content required.' });
  }

  if (payload.creator_mode === 'official' || !payload.creator_mode) {
    payload.author_id = currentUser._id.toString();
    payload.author_name = payload.custom_author_name || currentUser.name;
    payload.source = currentUser.avatar_url || 'https://i.pravatar.cc/150?img=11'; // official icon/avatar
  } else if (payload.creator_mode === 'male') {
    payload.author_id = `male_${Date.now()}`;
    payload.author_name = payload.custom_author_name || 'Dencewance User';
    payload.source = 'https://i.pravatar.cc/150?img=11';
  } else if (payload.creator_mode === 'female') {
    payload.author_id = `female_${Date.now()}`;
    payload.author_name = payload.custom_author_name || 'Dencewance User';
    payload.source = 'https://i.pravatar.cc/150?img=5';
  }

  const baseSlug = slugify(payload.title);
  const slug = await findUniqueSlug(baseSlug);

  const readingTime = getReadingTime(payload.content);

  try {
    const news = await News.create({
      ...payload,
      slug,
      reading_time: readingTime,
      category: payload.category || 'कैंपस',
      status: payload.status || 'published',
      language: payload.language || 'hi',
      priority: payload.priority || 'normal',
    });
      await clearCache("news"); return res.status(201).json({ data: news.toJSON() });
  } catch (error) {
    console.error("Error inserting news:", error);
    return res.status(500).json({ error: 'Database error: ' + error.message });
  }
});

app.put('/api/news/:id', requireAuth, async (req, res) => {
  const currentUser = await Admin.findById(req.adminId);
  if (!currentUser) return res.status(404).json({ error: 'User not found.' });
  if (!['superadmin', 'superadmin', 'admin', 'editor', 'author'].includes(currentUser.role)) {
    return res.status(403).json({ error: 'Permission denied to update news.' });
  }

  const { id } = req.params;
  const payload = { ...(req.body || {}) };
  if (currentUser.role === 'author') {
    payload.status = 'draft';
    payload.is_featured = 0;
    payload.is_breaking = 0;
  }

  if (payload.content) {
    payload.reading_time = getReadingTime(payload.content);
  }

  try {
    const existing = await News.findByIdAndUpdate(id, payload, { new: true });
    if (!existing) return res.status(404).json({ error: 'News not found.' });
      await clearCache('news');
    return res.json({ data: existing.toJSON() });
  } catch (error) {
    console.error("Update error:", error);
    return res.status(500).json({ error: 'Update Failed: ' + error.message });
  }
});

app.delete('/api/news/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser) return res.status(404).json({ error: 'User not found.' });
    
    // Check ownership
    const news = await News.findById(id);
    if (!news) return res.status(404).json({ error: 'News not found.' });

    // admin role can delete anything, others can only delete their own posts
    if (currentUser.role !== 'admin' && currentUser.role !== 'superadmin' && news.author_id !== currentUser._id.toString()) {
      return res.status(403).json({ error: 'Permission denied to delete this news.' });
    }

    await News.findByIdAndDelete(id);
      await clearCache('news');
    return res.status(204).send();
  } catch (error) {
    console.error('News delete error:', error);
    return res.status(500).json({ error: 'Failed to delete news.' });
  }
});

app.post('/api/uploads/cover', upload.single('cover'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  try {
    // If using R2, file is already uploaded by multer-s3
    if (hasR2Config && req.file.key) {
      const publicUrl = R2_PUBLIC_URL ? `${R2_PUBLIC_URL}/${req.file.key}` : req.file.location;
      return res.json({ 
        data: { 
          url: publicUrl,
          original_name: req.file.originalname,
          size: req.file.size
        } 
      });
    }

    const appwriteFile = await appwriteStorage.createFile(
      APPWRITE_BUCKET_ID,
      ID.unique(),
      InputFile.fromBuffer(req.file.buffer, req.file.originalname || 'media-file')
    );
    const publicUrl = buildAppwriteFileViewUrl(APPWRITE_BUCKET_ID, appwriteFile.$id);
    return res.json({
      data: {
        url: publicUrl,
        original_name: req.file.originalname,
        size: req.file.size
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({ error: 'Failed to upload cover image' });
  }
});

app.post('/api/uploads/media', upload.single('media'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No media file uploaded.' });

  try {
    // If using R2, file is already uploaded by multer-s3
    if (hasR2Config && (req.file.location || req.file.key)) {
      const publicUrl = R2_PUBLIC_URL && req.file.key ? `${R2_PUBLIC_URL}/${req.file.key}` : req.file.location;
      return res.json({
        data: {
          url: publicUrl,
          original_name: req.file.originalname,
          size: req.file.size
        }
      });
    }

    return res.status(503).json({ error: 'Server storage migration: Appwrite storage disabled. Configure R2.' });
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({ error: 'Failed to upload media file' });
  }
});

// ── Sign a direct R2 upload (browser → R2, bypasses Vercel payload limit) ──
app.post('/api/uploads/sign', async (req, res) => {
  if (!hasR2Config) {
    return res.status(503).json({ error: 'R2 not configured on this server.' });
  }
  
  try {
    const { filename, contentType } = req.body;
    
    // Fallbacks just in case
    const timestamp = Date.now();
    const ext = filename ? filename.split('.').pop() : 'mp4';
    const key = `alok/media/${timestamp}-${Math.round(Math.random() * 1e9)}.${ext}`;
    
    // We get back { uploadUrl, publicUrl }
    const signData = await generatePresignedUrl(key, contentType || 'video/mp4');
    
    return res.json({
      uploadUrl: signData.uploadUrl,
      publicUrl: signData.publicUrl,
      data: {
        timestamp: Math.round(timestamp / 1000),
        folder: 'alok/media',
        resource_type: 'video',
      },
    });
  } catch (error) {
    console.error('Error generating presigned URL:', error);
    return res.status(500).json({ error: 'Failed to generate upload URL' });
  }
});

// ── Cleanup: delete all reels with base64/blob video_urls (junk data before Cloudinary) ──

// --- PYQ Admin API ---

// --- PYQ Data API ---
app.get('/api/pyq', async (req, res) => {
  try {
    const mod = await import('node-appwrite');
    const Query = mod.Query;
    const result = await appwriteDatabases.listDocuments('69d60fe8000c9bd92750', 'pyq', [
      Query.orderDesc('$createdAt'),
      Query.limit(100)
    ]);
    res.json({ success: true, data: result.documents });
  } catch (err) {
    console.error("PYQ List Error:", err);
    res.status(500).json({ error: 'Failed to fetch PYQ documents.' });
  }
});

const normalizePYQFileType = (mimeType) => {
  if (!mimeType || typeof mimeType !== 'string') return 'pdf';
  const mimeStr = mimeType.toLowerCase();
  if (mimeStr.includes('pdf')) return 'pdf';
  if (mimeStr.includes('word') || mimeStr.includes('document')) return 'doc';
  if (mimeStr.includes('powerpoint') || mimeStr.includes('presentation')) return 'ppt';
  if (mimeStr.includes('excel') || mimeStr.includes('spreadsheet')) return 'xls';
  if (mimeStr.includes('text')) return 'txt';
  return mimeStr.split('/')[0] || 'pdf';
};

app.post('/api/pyq', requireAuth, async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
      return res.status(403).json({ error: 'Only admins can insert PYQ documents.' });
    }
    // Validate required fields for PYQ
    const requiredFields = ['dept', 'course', 'subject', 'fileName', 'fileType', 'fileId'];
    const missingFields = requiredFields.filter(f => !req.body[f]);
    if (missingFields.length > 0) {
      return res.status(400).json({ error: 'Missing required fields: ' + missingFields.join(', ') });
    }
    
    try {
      const payload = { ...req.body };
      payload.fileType = normalizePYQFileType(payload.fileType);
      const result = await appwriteDatabases.createDocument('69d60fe8000c9bd92750', 'pyq', ID.unique(), payload);
      res.json({ success: true, data: result });
    } catch (err) {
      // Log full error details for debugging
      console.error("PYQ Insert Error (Appwrite):", err);
      let errorMsg = 'Failed to insert PYQ document.';
      if (err && err.message) errorMsg += ' ' + err.message;
      if (err && err.code) errorMsg += ' (code: ' + err.code + ')';
      if (err && err.response) errorMsg += ' ' + JSON.stringify(err.response);
      res.status(500).json({ error: errorMsg });
    }
  } catch (err) {
    // Log unexpected errors
    console.error("PYQ Insert Error (Unexpected):", err);
    res.status(500).json({ error: 'Unexpected error: ' + (err && err.message ? err.message : err) });
  }
});

app.post('/api/pyq/upload', requireAuth, packetUpload.single('file'), async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin' && currentUser.role !== 'developer')) {
      return res.status(403).json({ error: 'Only admins and developers can upload PYQ documents.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'file required.' });
    }

    const { dept, course, subject, keywords = '' } = req.body || {};
    const missingFields = ['dept', 'course', 'subject'].filter((f) => !req.body?.[f]);
    if (missingFields.length > 0) {
      return res.status(400).json({ error: 'Missing required fields: ' + missingFields.join(', ') });
    }

    // Prefer R2 storage. Fall back to Appwrite storage so uploads still work
    // when R2 is not configured or temporarily unavailable.
    let fileUrl = '';
    let storedFileId = '';

    if (hasR2Config) {
      try {
        const timestamp = Date.now();
        const ext = req.file.originalname ? req.file.originalname.split('.').pop() : 'bin';
        const key = `alok/pyq/${timestamp}-${Math.round(Math.random() * 1e9)}.${ext}`;
        const signData = await generatePresignedUrl(key, req.file.mimetype || 'application/octet-stream');
        await fetch(signData.uploadUrl, {
          method: 'PUT',
          body: req.file.buffer,
          headers: { 'content-type': req.file.mimetype || 'application/octet-stream' },
        });
        fileUrl = signData.publicUrl;
      } catch (uploadErr) {
        console.warn('PYQ R2 upload failed, falling back to Appwrite:', uploadErr?.message || uploadErr);
      }
    }

    if (!fileUrl) {
      const appwriteFile = await uploadPyqToAppwrite(req.file.buffer, req.file.originalname, req.file.mimetype || req.file.contentType || req.file.type || 'application/octet-stream');
      fileUrl = appwriteFile.url;
      storedFileId = appwriteFile.id;
    }

    const uploaderId = String(currentUser._id || req.adminId || '').trim();

    const payload = {
      dept: String(dept).toUpperCase(),
      course: String(course).toUpperCase(),
      subject: keywords ? `${subject} //SEO// ${keywords}` : subject,
      fileName: req.file.originalname,
      fileType: normalizePYQFileType(req.file.mimetype || req.file.contentType || req.file.type || ''),
      fileId: storedFileId || fileUrl,
      uploaderId: uploaderId ? [uploaderId] : [],
      cover_url: fileUrl ? [fileUrl] : [],
    };

    const result = await appwriteDatabases.createDocument('69d60fe8000c9bd92750', 'pyq', ID.unique(), payload);
    return res.status(201).json({ success: true, data: result, file: { id: null, url: fileUrl } });
  } catch (err) {
    console.error('PYQ Multipart Upload Error:', err);
    return res.status(500).json({ error: 'Failed to upload PYQ packet.' });
  }
});

app.delete('/api/pyq/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { fileId } = req.query;
    const currentUser = await Admin.findById(req.adminId);
    
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'superadmin')) {
      return res.status(403).json({ error: 'Only admins can delete PYQ documents.' });
    }

    if (fileId) {
      try {
        const viewUrl = fileId.startsWith('http') ? fileId : (R2_PUBLIC_URL ? `${R2_PUBLIC_URL}/${String(fileId).replace(/^\/+/, '')}` : fileId);
        await deleteStoredMedia(viewUrl, { onLog: (m) => console.log(m) });
      } catch(e) {
        console.warn("Could not delete from storage:", e.message);
      }
    }
    
    await appwriteDatabases.deleteDocument('69d60fe8000c9bd92750', 'pyq', id);
    res.json({ success: true, message: 'PYQ document deleted.' });
  } catch(err) {
    console.error("PYQ Delete Error:", err);
    res.status(500).json({ error: 'Failed to delete PYQ document from Appwrite.' });
  }
});

app.delete('/api/reels/cleanup-junk', requireAuth, async (req, res) => {
  try {
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser || currentUser.role !== 'admin' && currentUser.role !== 'superadmin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    // Find all reels with local/base64/blob video_url
    const junkReels = await Reel.find({
      $or: [
        { video_url: /^data:/ },           // base64 encoded
        { video_url: /^blob:/ },           // blob URL (useless server-side)
        { video_url: /^local-/ },          // local temp ids
        { video_url: '' },                 // empty video
      ]
    }).lean();

    if (junkReels.length === 0) {
      return res.json({ data: { deleted: 0, message: 'No junk reels found.' } });
    }

    // Attempt to delete each from Cloudinary if public_id is traceable
    const deletedIds = junkReels.map(r => r._id);
    await Reel.deleteMany({ _id: { $in: deletedIds } });

    return res.json({
      data: {
        deleted: junkReels.length,
        titles: junkReels.map(r => r.title),
        message: `${junkReels.length} junk reel(s) cleaned from database.`,
      },
    });
  } catch (error) {
    console.error('Cleanup error:', error);
    return res.status(500).json({ error: 'Cleanup failed: ' + error.message });
  }
});

app.get('/api/settings', async (req, res) => {
  try {
    const settings = await SiteSettings.findOne();
    if (!settings) return res.json({ data: null });
    return res.json({ data: settings.toJSON() });
  } catch (error) {
    console.error('Settings fetch error:', error);
    return res.status(500).json({ error: 'Failed to fetch settings.' });
  }
});

app.put('/api/settings', requireAuth, async (req, res) => {
  const payload = req.body || {};
  const existingSettings = await SiteSettings.find().sort({ created_at: -1 }).limit(1);
  let settings = existingSettings[0] || null;

  if (!settings) {
    settings = await SiteSettings.create(payload);
  } else {
    Object.assign(settings, payload);
    await settings.save();
  }
  return res.json({ data: settings.toJSON() });
});

app.use((err, req, res, next) => {
  console.error('Unhandled route error:', err);
  if (res.headersSent) return next(err);
  return res.status(500).json({ error: err?.message || 'Internal Server Error' });
});

// In-memory active visitors tracking
const activeVisitors = new Map();

app.post('/api/stats/ping', async (req, res) => {
  try {
    const visitorId = req.body.visitorId || req.ip || 'anonymous';
    const isNewSession = req.body.isNewSession === true;
    
    // Track active visitor (expires after 15s of no ping)
    activeVisitors.set(visitorId, Date.now());
    
    // Clean up old visitors
    const threshold = Date.now() - 15000;
    for (const [key, lastSeen] of activeVisitors.entries()) {
      if (lastSeen < threshold) activeVisitors.delete(key);
    }
    
    // Increment total views if it's a new session
    let settings = await SiteSettings.findOne() || await SiteSettings.create({});
    
    if (isNewSession) {
      settings.total_views = (settings.total_views || 0) + 1;
      await settings.save();
    }
    
    res.json({
      liveVisitors: Math.max(1, activeVisitors.size),
      totalViews: settings.total_views || 0
    });
  } catch (error) {
    console.error('Stats ping error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});



// --- ADVANCED FEATURES: Profiles, Comments, Saved Reels ---


// Get or Create generic test profile for simplified integration
app.post('/api/profile/test-login', async (req, res) => {
  try {
    let profile = await UserProfile.findOne({ email: 'test@example.com' });
    if (!profile) {
      profile = await UserProfile.create({
        name: 'Test Viewer',
        handle: '@testviewer',
        email: 'test@example.com',
        avatar_url: 'https://ui-avatars.com/api/?name=Test+Viewer'
      });
    }
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Independent Comments for a specific video reel
app.get('/api/reels/:id/comments', async (req, res) => {
  try {
    const comments = await ReelComment.find({ reel_id: req.params.id })
      .sort({ created_at: -1 });
    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST a new Independent Comment 
app.post('/api/reels/:id/comments', async (req, res) => {
  try {
    const { user_id, author_name, author_handle, author_avatar, text } = req.body;
    
    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'Comment text is required.' });
    }

    const newComment = new ReelComment({
      reel_id: req.params.id,
      user_id: user_id || '60c72b2f9b1d8e4b88a91b2c', // Fallback objectId for test
      author_name: author_name || 'Anonymous',
      author_handle: author_handle || '@anonymous',
      author_avatar: author_avatar || '',
      text: text.trim()
    });
    
    await newComment.save();
    res.status(201).json(newComment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle Save/Bookmark for a Reel
app.post('/api/reels/:id/save', async (req, res) => {
  try {
    const { user_id } = req.body;
    const testUserId = user_id || '60c72b2f9b1d8e4b88a91b2c';
    
    const existing = await SavedReel.findOne({ reel_id: req.params.id, user_id: testUserId });
    if (existing) {
      await existing.deleteOne();
      return res.json({ saved: false, message: 'Reel un-saved.' });
    } else {
      await SavedReel.create({ reel_id: req.params.id, user_id: testUserId });
      return res.json({ saved: true, message: 'Reel saved locally in profile.' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// --- SYNC MANUAL R2 UPLOADS ---
// Keep this admin-only and explicit so deleted reels do not silently reappear.
app.post('/api/reels/sync-r2', requireAuth, async (req, res) => {
  try {
    if (!hasR2Config) {
      return res.status(400).json({ error: 'R2 is not configured' });
    }
    const currentUser = await Admin.findById(req.adminId);
    if (!currentUser || !['admin', 'superadmin'].includes(currentUser.role)) {
      return res.status(403).json({ error: 'Admin permission required for R2 sync.' });
    }
    const files = await listAllR2Files();
    if (!files || files.length === 0) {
      return res.json({ message: 'No files found in R2' });
    }

    const deletedUrlSet = await getDeletedReelUrlSet();
    
    let added = 0;
    for (const file of files) {
      if (file.key.match(/\.(mp4|webm|mov)$/i)) {
        const fileCandidates = reelUrlCandidates(file.publicUrl);
        if (fileCandidates.some((candidate) => deletedUrlSet.has(candidate))) continue;
        const existing = await Reel.findOne({ video_url: file.publicUrl });
        if (!existing) {
          const title = file.key.replace(/\.(mp4|webm|mov)$/i, '').replace(/[-_]/g, ' ');
          const slugText = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(Math.random()*10000);
          
          await Reel.create({
            title: title || 'R2 Story',
            slug: slugText,
            video_url: file.publicUrl,
            caption: 'Manual upload from R2',
            is_active: true,
            status: 'published',
            creator_id: currentUser._id.toString(),
            creator_name: 'Admin',
            creator_handle: 'admin',
            creator_mode: 'admin',
            published_at: file.lastModified || new Date(),
            created_at: file.lastModified || new Date()
          });
          added++;
        }
      }
    }
    
    res.json({ success: true, message: `Synced R2 files to reels endpoint`, total_found: files.length, added_new: added });
  } catch (error) {
    console.error('R2 sync error:', error);
    res.status(500).json({ error: error.message });
  }
});
// --- STATUS (STORIES ON MAIN PAGE) ---

// ============================================================================
// GLOBAL VIRAL CONNECTIVITY ALGORITHM (GVCA) FOR LATEST STATUS
// ============================================================================
// Algorithm Patent: Calculates viral coefficient based on interaction velocity,
// audience reach (followers), and time-decay factor.
// Formula: Score = ((Views) + (Likes * 3) + (Shares * 5) + (Followers * 0.05)) / ((Age_In_Hours) + 2)^1.8
app.get('/api/global-status', async (req, res) => {
  try {
    const reels = await Reel.find({ is_active: true }).lean();
    const deletedUrlSet = await getDeletedReelUrlSet();
    const visibleReels = reels.filter((reel) => !isReelTombstoned(reel, deletedUrlSet));
    const now = Date.now();
    
    // Process and sort by viral algorithm
    const scoredStatuses = visibleReels.map(reel => {
      const likes = reel.likes || 0;
      const views = reel.views || 0;
      const shares = reel.shares || 0;
      const followers = reel.follower_count || 0;
      
      const published = new Date(reel.published_at || reel.created_at || reel.createdAt || now).getTime();
      const ageHours = Math.max(0.1, (now - published) / (1000 * 60 * 60)); // Avoid division by zero
      
      // GVCA (Global Viral Connectivity Algorithm) Calculation
      const engagementScore = views + (likes * 3) + (shares * 5) + (followers * 0.05);
      const timeDecay = Math.pow(ageHours + 2, 1.8);
      const viralScore = engagementScore / timeDecay;
      
      return {
        ...reel,
        id: reel._id.toString(),
        _id: undefined,
        viralScore
      };
    });
    
    // Sort descending by viral score
    scoredStatuses.sort((a, b) => b.viralScore - a.viralScore);
    
    // Disable all caching - always fresh data
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    
    // Return top 20 Global Latest Statuses
    return res.json({ 
      success: true, 
      algorithm: 'GVCA v1.0.0', 
      data: scoredStatuses.slice(0, 20) 
    });
  } catch (err) {
    console.error('Global Status API Error:', err);
    res.status(500).json({ error: 'Failed to evaluate global status queue' });
  }
});

app.post('/api/status', requireAuth, upload.single('media'), async (req, res) => {
  try {
    const creator = await Admin.findById(req.adminId);
    if (!creator) return res.status(404).json({ error: 'User not found' });
    
    let mediaUrl = '';
    let type = 'image';
    if (req.file) {
      if (req.file.mimetype && req.file.mimetype.startsWith('video')) type = 'video';
      
      if (hasR2Config && (req.file.location || req.file.key)) {
        mediaUrl = R2_PUBLIC_URL && req.file.key ? `${R2_PUBLIC_URL}/${req.file.key}` : req.file.location;
      } else {
        return res.status(503).json({ error: 'Server storage migration: Appwrite storage disabled. Configure R2.' });
      }
    } else {
      return res.status(400).json({ error: 'Media file is required' });
    }

    const newStatus = await Status.create({
      creator_id: creator._id.toString(),
      creator_name: creator.name || 'ModeBook User',
      creator_avatar: creator.avatar_url || '',
      media_url: mediaUrl,
      type,
      caption: req.body.caption || ''
    });

    res.json({ data: newStatus.toJSON() });
  } catch (err) {
    console.error('Appwrite Status upload error:', err);
    res.status(500).json({ error: 'Failed to create status' });
  }
});

app.post('/api/status/:id/view', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'User ID required' });
    
    await Status.findByIdAndUpdate(req.params.id, { $addToSet: { viewers: userId } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update view' });
  }
});


if (!IS_VERCEL) {
  // IMPORTANT: keep OFF by default so deleted reels do not reappear from R2 on restart.
  const autoSyncR2OnStart = readEnv('AUTO_SYNC_R2_ON_START') === 'true';
  if (hasR2Config && autoSyncR2OnStart) {
    listAllR2Files().then(async files => {
      if (!files) return;
      const deletedUrlSet = await getDeletedReelUrlSet();
      for (const f of files) {
        if (f.key.match(/\.(mp4|webm|mov)$/i)) {
          if (deletedUrlSet.has(f.publicUrl)) continue;
          const ex = await Reel.findOne({ video_url: f.publicUrl });
          if (!ex) {
            await Reel.create({
              title: f.key.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
              slug: f.key.replace(/[^a-zA-Z0-9]/g, '-') + '-' + Date.now(),
              video_url: f.publicUrl,
              status: 'published',
              is_active: true,
              creator_name: 'Admin'
            });
          }
        }
      }
      console.log('[R2 Sync] Startup sync completed because AUTO_SYNC_R2_ON_START=true');
    }).catch((err) => {
      console.error('[R2 Sync] Startup sync failed:', err);
    });
  } else if (hasR2Config) {
    console.log('[R2 Sync] Startup sync skipped (AUTO_SYNC_R2_ON_START is not true)');
  }

  server.listen(PORT, () => {
    console.log(`🚀 API Server running on port ${PORT}`);
  });
}

