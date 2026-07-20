const { Client } = require('pg');
const client = new Client('postgresql://postgres.bpjqyonuxemikswnakki:preetam6388@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require');
client.connect().then(() => {
    return client.query("SELECT relname, relrowsecurity FROM pg_class WHERE relname IN ('messages', 'chats', 'chat_participants');");
}).then(res => {
    console.log(res.rows);
    client.end();
}).catch(console.error);
