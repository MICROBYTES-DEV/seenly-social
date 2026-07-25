import 'dotenv/config';
import { supabase } from './src/db.js';

const REAL_ADMIN_AVATAR = 'https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png';

async function nukeAll() {
  console.log('Searching entire collections table in Supabase for any unsplash or demo avatar...');
  const { data, error } = await supabase.from('collections').select('*');
  if (error) {
    console.error('Error fetching collections:', error);
    process.exit(1);
  }

  console.log(`Scanning ${data.length} total database rows...`);
  let count = 0;
  for (const row of data) {
    let docStr = JSON.stringify(row.document || {});
    if (docStr.includes('photo-1500648767791') || docStr.includes('ui-avatars') || docStr.includes('1784538244366-65060107.webp')) {
      console.log(`Found demo DP in collection="${row.collection_name}" id="${row.id}"!`);
      // Replace in string or object
      docStr = docStr.replace(/https:\/\/images\.unsplash\.com\/photo-1500648767791-[^"']+/g, REAL_ADMIN_AVATAR);
      docStr = docStr.replace(/https:\/\/pub-f318f227f2464969905ca4cee570d998\.r2\.dev\/users\/avatars\/1784538244366-65060107\.webp/g, REAL_ADMIN_AVATAR);
      
      const newDoc = JSON.parse(docStr);
      if (newDoc.avatar_url && newDoc.avatar_url.includes('ui-avatars')) {
        newDoc.avatar_url = REAL_ADMIN_AVATAR;
      }
      if (newDoc.creator_avatar && newDoc.creator_avatar.includes('ui-avatars')) {
        newDoc.creator_avatar = REAL_ADMIN_AVATAR;
      }
      if (newDoc.author_avatar && newDoc.author_avatar.includes('ui-avatars')) {
        newDoc.author_avatar = REAL_ADMIN_AVATAR;
      }

      const { error: upErr } = await supabase.from('collections').update({
        document: newDoc,
        updated_at: new Date().toISOString()
      }).eq('id', row.id);

      if (upErr) {
        console.error(`Failed to update row ${row.id}:`, upErr);
      } else {
        console.log(`✅ Successfully nuked demo DP from row ${row.id} (${row.collection_name})!`);
        count++;
      }
    }
  }
  console.log(`\n🎉 Total database rows fixed: ${count}`);
  process.exit(0);
}
nukeAll();
