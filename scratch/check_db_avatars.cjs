const fs = require('fs');
const path = require('path');
console.log('DATA DIRECTORY FILES:', fs.readdirSync('data/'));
fs.readdirSync('data/').forEach(f => {
  if (f.endsWith('.json')) {
    try {
      const data = JSON.parse(fs.readFileSync('data/' + f, 'utf8'));
      if (Array.isArray(data)) {
        console.log(`=== ${f} (${data.length} items) ===`);
        data.slice(0, 5).forEach((item, idx) => {
          console.log(`[${idx}] name=${item.name||item.creator_name||item.author_name||item.username}, avatar=${item.avatar_url||item.creator_avatar||item.author_avatar||item.avatar}`);
        });
      }
    } catch(e) {}
  }
});

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();
const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkSupabase() {
  console.log('=== SUPABASE REELS ===');
  const { data: reels } = await supabase.from('reels').select('id, creator_name, creator_avatar, avatar_url, user_id').limit(10);
  console.log(reels);

  console.log('=== SUPABASE POSTS ===');
  const { data: posts } = await supabase.from('posts').select('id, author_name, author_avatar, avatar_url, user_id').limit(10);
  console.log(posts);

  console.log('=== SUPABASE PROFILES ===');
  const { data: profiles } = await supabase.from('profiles').select('id, display_name, username, avatar_url').limit(10);
  console.log(profiles);

  process.exit(0);
}
checkSupabase();
