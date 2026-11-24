const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkAll() {
  const { data: profiles } = await supabase.from('profiles').select('*');
  const vipProfiles = profiles ? profiles.filter(p => JSON.stringify(p).toLowerCase().includes('vipno')) : [];
  console.log('VIP PROFILES:', vipProfiles);
  
  const { data: reels } = await supabase.from('reels').select('*');
  const vipReels = reels ? reels.filter(r => JSON.stringify(r).toLowerCase().includes('vipno')) : [];
  console.log('VIP REELS:', vipReels);
  
  const { data: posts } = await supabase.from('posts').select('*');
  const vipPosts = posts ? posts.filter(p => JSON.stringify(p).toLowerCase().includes('vipno')) : [];
  console.log('VIP POSTS:', vipPosts);
  
  process.exit(0);
}
checkAll();
