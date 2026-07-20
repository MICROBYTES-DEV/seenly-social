const { Client } = require('pg');

const connectionString = 'postgresql://postgres.bpjqyonuxemikswnakki:preetam6388@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require';

async function checkRealtime() {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    
    // Check publications
    const res = await client.query(`
      SELECT pubname, puballtables FROM pg_publication WHERE pubname = 'supabase_realtime';
    `);
    console.log('Publication:', res.rows);
    
    // Check tables in the publication
    const res2 = await client.query(`
      SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime';
    `);
    console.log('Tables in publication:', res2.rows);

  } catch (e) {
    console.error('Error:', e);
  } finally {
    await client.end();
  }
}

checkRealtime();
