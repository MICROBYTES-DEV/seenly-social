const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY; 

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function cleanupGhosts() {
  console.log('Fetching ghost users...');
  
  const { data: ghosts, error: fetchError } = await supabase
    .from('profiles')
    .select('id, display_name, username')
    .eq('display_name', 'Guest User');

  if (fetchError) {
    console.error('Error fetching ghosts:', fetchError);
    return;
  }

  if (!ghosts || ghosts.length === 0) {
    console.log('No ghost users found! Your DB is clean.');
    return;
  }

  console.log(`Found ${ghosts.length} ghost users. Deleting...`);

  const ghostIds = ghosts.map(g => g.id);
  const batchSize = 100;
  let deletedCount = 0;

  for (let i = 0; i < ghostIds.length; i += batchSize) {
    const batch = ghostIds.slice(i, i + batchSize);
    
    await supabase.from('chat_participants').delete().in('user_id', batch);
    
    const { error: deleteError } = await supabase
      .from('profiles')
      .delete()
      .in('id', batch);

    if (deleteError) {
      console.error(`Error deleting batch starting at index ${i}:`, deleteError);
    } else {
      deletedCount += batch.length;
      console.log(`Deleted ${deletedCount}/${ghostIds.length} profiles...`);
    }
  }

  console.log('Cleanup complete!');
}

cleanupGhosts();
