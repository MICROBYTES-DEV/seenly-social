import pg from 'pg';
const { Client } = pg;

const connectionString = 'postgresql://postgres.bpjqyonuxemikswnakki:DbPass_Secure99!x7z@aws-0-ap-south-1.pooler.supabase.com:6543/postgres';

async function enableRealtime() {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    console.log('Connected to Supabase PostgreSQL');
    
    await client.query('ALTER PUBLICATION supabase_realtime ADD TABLE messages;');
    console.log('Realtime enabled for messages table');
    
    await client.query('ALTER PUBLICATION supabase_realtime ADD TABLE chats;');
    console.log('Realtime enabled for chats table');
    
    await client.query('ALTER PUBLICATION supabase_realtime ADD TABLE chat_participants;');
    console.log('Realtime enabled for chat_participants table');
    
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await client.end();
  }
}

enableRealtime();
