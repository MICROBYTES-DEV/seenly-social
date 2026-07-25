import 'dotenv/config';
import { Admin, UserProfile, Reel, News, Status, ReelComment } from './src/db.js';

async function inspect() {
  try {
    console.log('--- ADMINS ---');
    const admins = await Admin.find({});
    admins.forEach((a, i) => {
      console.log(`Admin[${i}] name="${a.name}" username="${a.username}" avatar_url="${a.avatar_url}"`);
    });

    console.log('\n--- PROFILES ---');
    const profs = await UserProfile.find({});
    profs.forEach((p, i) => {
      console.log(`Profile[${i}] name="${p.name}" username="${p.username}" avatar_url="${p.avatar_url}"`);
    });

    console.log('\n--- REELS ---');
    const reels = await Reel.find({});
    reels.forEach((r, i) => {
      console.log(`Reel[${i}] creator="${r.creator_name}" handle="${r.creator_handle}" avatar="${r.creator_avatar}"`);
    });

    console.log('\n--- NEWS ---');
    const news = await News.find({});
    news.forEach((n, i) => {
      console.log(`News[${i}] author="${n.author_name}" handle="${n.author_handle}" source="${n.source}" avatar="${n.author_avatar}"`);
    });

    console.log('\n--- STATUS (STORIES) ---');
    const stories = await Status.find({});
    stories.forEach((s, i) => {
      console.log(`Story[${i}] creator="${s.creator_name}" avatar="${s.creator_avatar||s.avatar_url}"`);
    });
  } catch (e) {
    console.error('Error inspecting:', e);
  }
  process.exit(0);
}
inspect();
