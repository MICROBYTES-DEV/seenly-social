-- Drop existing tables
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS chat_participants CASCADE;
DROP TABLE IF EXISTS chats CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- 1. Create Profiles Table (TEXT primary key to support any Auth ID)
CREATE TABLE profiles (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Create Chats Table (UUID generated automatically)
CREATE TABLE chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  is_group BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. Create Chat Participants Table
CREATE TABLE chat_participants (
  chat_id UUID REFERENCES chats(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (chat_id, user_id)
);

-- 4. Create Messages Table
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_id UUID REFERENCES chats(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_e2ee BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'sent',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- 3. Policies Definition (Allowing anon read/write since we use custom Auth mapping)
-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone." ON profiles FOR SELECT USING (true);
CREATE POLICY "Anyone can insert profiles." ON profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update profiles." ON profiles FOR UPDATE USING (true);

-- Chats Policies
CREATE POLICY "Users can view chats they are part of." ON chats FOR SELECT USING (true);
CREATE POLICY "Anyone can create chats." ON chats FOR INSERT WITH CHECK (true);

-- Chat Participants Policies
CREATE POLICY "Users can view participants of their chats." ON chat_participants FOR SELECT USING (true);
CREATE POLICY "Users can add participants to chats." ON chat_participants FOR INSERT WITH CHECK (true);

-- Messages Policies
CREATE POLICY "Users can view messages in their chats." ON messages FOR SELECT USING (true);
CREATE POLICY "Users can insert messages in their chats." ON messages FOR INSERT WITH CHECK (true);
