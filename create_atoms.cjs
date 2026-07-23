const { Client } = require('pg');

const sql = `
CREATE TABLE IF NOT EXISTS public.atoms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id TEXT NOT NULL,
    parent_id UUID REFERENCES public.atoms(id) ON DELETE CASCADE,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_handle TEXT,
    avatar_url TEXT,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    likes INTEGER DEFAULT 0
);

ALTER TABLE public.atoms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access to atoms" ON public.atoms FOR SELECT USING (true);
CREATE POLICY "Allow public insert to atoms" ON public.atoms FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update to atoms" ON public.atoms FOR UPDATE USING (true);
`;

async function run() {
  const connectionString = "postgresql://postgres.bpjqyonuxemikswnakki:DbPass_Secure99!x7z@aws-0-us-east-1.pooler.supabase.com:6543/postgres";
  const client = new Client({ connectionString });
  
  try {
    await client.connect();
    console.log("Connected to Supabase Postgres.");
    await client.query(sql);
    console.log("Successfully created atoms table and policies.");
  } catch (err) {
    console.error("Error executing SQL:", err);
  } finally {
    await client.end();
  }
}
run();
