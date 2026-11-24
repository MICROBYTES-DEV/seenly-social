import 'dotenv/config';
import { Admin, UserProfile, Reel, News, Status, ReelComment } from './src/db.js';

const REAL_ADMIN_AVATAR = 'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png';

function isDemoOrAdmin(url, nameOrHandle = '') {
  if (!url || typeof url !== 'string' || url === 'null' || url === 'undefined' || url.includes('placeholder') || url.includes('ui-avatars') || url.includes('photo-1500648767791') || url.includes('1784538244366-65060107.webp')) {
    return true;
  }
  const cleanName = String(nameOrHandle || '').toLowerCase();
  if (cleanName.includes('preetam') || cleanName.includes('seenly') || cleanName.includes('vipno') || cleanName.includes('admin') || cleanName.includes('vidrohi')) {
    return true;
  }
  return false;
}

async function runCleanup() {
  console.log('🚀 Starting permanent database cleanup of all demo avatars...');
  
  try {
    // 1. Clean Admins
    const admins = await Admin.find({});
    for (const a of admins) {
      if (isDemoOrAdmin(a.avatar_url, a.name || a.username)) {
        console.log(`Updating Admin [${a.username || a.name}] avatar in database...`);
        a.avatar_url = REAL_ADMIN_AVATAR;
        await a.save();
      }
    }

    // 2. Clean UserProfiles
    const profs = await UserProfile.find({});
    for (const p of profs) {
      if (isDemoOrAdmin(p.avatar_url, p.name || p.username)) {
        console.log(`Updating Profile [${p.username || p.name}] avatar in database...`);
        p.avatar_url = REAL_ADMIN_AVATAR;
        await p.save();
      }
    }

    // 3. Clean Reels
    const reels = await Reel.find({});
    for (const r of reels) {
      if (isDemoOrAdmin(r.creator_avatar, r.creator_name || r.creator_handle)) {
        console.log(`Updating Reel [${r.id || r._id}] creator_avatar in database...`);
        r.creator_avatar = REAL_ADMIN_AVATAR;
        await r.save();
      }
    }

    // 4. Clean News / Posts
    const news = await News.find({});
    for (const n of news) {
      let updated = false;
      if (isDemoOrAdmin(n.author_avatar, n.author_name || n.author_handle)) {
        n.author_avatar = REAL_ADMIN_AVATAR;
        updated = true;
      }
      if (n.source && n.source.includes('photo-1500648767791')) {
        n.source = REAL_ADMIN_AVATAR;
        updated = true;
      }
      if (updated) {
        console.log(`Updating News/Post [${n.id || n._id}] in database...`);
        await n.save();
      }
    }

    // 5. Clean Stories / Status
    const stories = await Status.find({});
    for (const s of stories) {
      let updated = false;
      if (isDemoOrAdmin(s.creator_avatar, s.creator_name)) {
        s.creator_avatar = REAL_ADMIN_AVATAR;
        updated = true;
      }
      if (isDemoOrAdmin(s.avatar_url, s.creator_name)) {
        s.avatar_url = REAL_ADMIN_AVATAR;
        updated = true;
      }
      if (updated) {
        console.log(`Updating Story [${s.id || s._id}] in database...`);
        await s.save();
      }
    }

    console.log('✅ Permanent database cleanup completed successfully!');
  } catch (err) {
    console.error('Error during cleanup:', err);
  }
  process.exit(0);
}

runCleanup();
