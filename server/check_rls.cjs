const { Client } = require('pg');
const client = new Client('postgresql://postgres:DbPass_Secure99!x7z@db.bpjqyonuxemikswnakki.supabase.co:5432/postgres?sslmode=require');
client.connect().then(() => {
    return client.query("SELECT relname, relrowsecurity FROM pg_class WHERE relname = 'messages';");
}).then(res => {
    console.log(res.rows);
    client.end();
}).catch(console.error);
