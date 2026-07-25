const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function check() {
  const { data: profiles, error: pErr } = await supabase.from('profiles').select('*');
  console.log('PROFILES:', profiles, pErr);
  const { data: admins, error: aErr } = await supabase.from('admins').select('*');
  console.log('ADMINS:', admins, aErr);
}
check();
