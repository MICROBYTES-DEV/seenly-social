const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();
const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
async function check() {
  const { data: r, error: rErr } = await supabase.from('reels').select('*').limit(5);
  console.log('REELS ERR:', rErr, 'REELS LEN:', r ? r.length : 0);
  if (r && r.length) console.log('REEL 0:', r[0]);
  const { data: p, error: pErr } = await supabase.from('posts').select('*').limit(5);
  console.log('POSTS ERR:', pErr, 'POSTS LEN:', p ? p.length : 0);
  if (p && p.length) console.log('POST 0:', p[0]);
  process.exit(0);
}
check();
