const { Client } = require('pg');
const client = new Client({
  connectionString: 'postgresql://postgres.bpjqyonuxemikswnakki:preetam6388@aws-0-ap-south-1.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});
client.connect().then(() => {
    return client.query("SELECT relname, relrowsecurity FROM pg_class WHERE relname IN ('messages', 'chats', 'chat_participants');");
}).then(res => {
    console.log('RLS Status:', res.rows);
    return client.query("SELECT pubname, puballtables FROM pg_publication WHERE pubname = 'supabase_realtime';");
}).then(res => {
    console.log('Publication:', res.rows);
    return client.query("SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime';");
}).then(res => {
    console.log('Tables in publication:', res.rows);
    client.end();
}).catch(console.error);
