import 'dotenv/config';
import { supabase } from './src/db.js';

async function deduplicate() {
  console.log('🔍 Scanning for duplicate rows in Supabase collections...');
  const { data, error } = await supabase.from('collections').select('*');
  if (error) {
    console.error('Error fetching:', error);
    process.exit(1);
  }

  console.log(`Total rows in DB: ${data.length}`);

  // Group by collection_name
  const byCollection = {};
  data.forEach(row => {
    const col = row.collection_name;
    if (!byCollection[col]) byCollection[col] = [];
    byCollection[col].push(row);
  });

  let totalDeleted = 0;

  for (const [colName, rows] of Object.entries(byCollection)) {
    // Find prefixed duplicates: rows where id = "collectionName_originalId"
    // These are duplicates created by the cleanup script
    const prefixedRows = rows.filter(r => r.id.startsWith(colName + '_'));
    const nonPrefixed = rows.filter(r => !r.id.startsWith(colName + '_'));

    console.log(`\n📦 Collection: ${colName} — ${rows.length} total (${prefixedRows.length} prefixed, ${nonPrefixed.length} non-prefixed)`);

    // For each prefixed row, check if a non-prefixed version exists
    for (const pRow of prefixedRows) {
      const originalId = pRow.id.replace(colName + '_', '');
      const hasOriginal = nonPrefixed.some(r => r.id === originalId);

      if (hasOriginal) {
        // Delete the prefixed duplicate — keep the original
        console.log(`  🗑️ Deleting duplicate prefixed row: ${pRow.id} (original ${originalId} exists)`);
        const { error: delErr } = await supabase.from('collections').delete().eq('id', pRow.id);
        if (delErr) {
          console.error(`    ❌ Failed to delete ${pRow.id}:`, delErr);
        } else {
          console.log(`    ✅ Deleted ${pRow.id}`);
          totalDeleted++;
        }
      } else {
        // No original exists — rename the prefixed one to the original ID
        console.log(`  🔄 No original for ${pRow.id}, keeping prefixed row as-is (renaming would break refs)`);
      }
    }
  }

  console.log(`\n🎉 Deduplication complete! Deleted ${totalDeleted} duplicate rows.`);

  // Verify
  const { data: afterData } = await supabase.from('collections').select('*');
  console.log(`Rows after cleanup: ${afterData.length}`);

  process.exit(0);
}

deduplicate();
