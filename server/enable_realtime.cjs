const { Client } = require('pg');

const connectionString = 'postgresql://postgres:DbPass_Secure99!x7z@db.bpjqyonuxemikswnakki.supabase.co:5432/postgres';

async function enableRealtime() {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    console.log('Connected to Supabase PostgreSQL (Direct)');
    
    await client.query('ALTER PUBLICATION supabase_realtime ADD TABLE messages;');
    console.log('Realtime enabled for messages table');
    
    await client.query('ALTER PUBLICATION supabase_realtime ADD TABLE chats;');
    console.log('Realtime enabled for chats table');
    
    await client.query('ALTER PUBLICATION supabase_realtime ADD TABLE chat_participants;');
    console.log('Realtime enabled for chat_participants table');
    
  } catch (err) {
    if (err.message.includes('already exists') || err.message.includes('duplicate')) {
        console.log('Tables are already in the publication.');
    } else {
        console.error('Error:', err);
    }
  } finally {
    await client.end();
  }
}

enableRealtime();
