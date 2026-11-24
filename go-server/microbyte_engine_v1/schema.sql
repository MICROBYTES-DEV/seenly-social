-- God Mode Algorithm Supabase PGVector Schema

-- Enable pgvector extension for mathematical cosine similarity
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Video Vectors Table (The DNA of every reel)
CREATE TABLE IF NOT EXISTS video_vectors (
    id TEXT PRIMARY KEY,               -- References the reel ID
    creator_id TEXT NOT NULL,
    geo_location TEXT,                 -- Location of the creator or target audience
    upload_time TIMESTAMP DEFAULT NOW(),
    tags TEXT[],                       -- Hashtags, OCR text
    viral_velocity FLOAT DEFAULT 0,    -- Likes/Views per minute
    base_score FLOAT DEFAULT 1.0,      -- Timelessness score (decays over time unless viral)
    dna_vector vector(1536)            -- The embedding vector representing the video's theme
);

-- 2. User Vectors Table (The User's Taste Profile)
CREATE TABLE IF NOT EXISTS user_vectors (
    user_id TEXT PRIMARY KEY,
    last_active TIMESTAMP DEFAULT NOW(),
    primary_geo TEXT,                  -- Where the user usually watches from
    taste_vector vector(1536)          -- Mathematical representation of what they like
);

-- 3. Telemetry Table (The Senses)
CREATE TABLE IF NOT EXISTS telemetry_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    video_id TEXT NOT NULL,
    action_type TEXT NOT NULL,         -- 'view', 'like', 'share', 'comment', 'skip'
    watch_time_ms INT DEFAULT 0,       -- How long they watched (if action_type == 'view')
    video_duration_ms INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for fast cosine similarity search on taste_vector vs dna_vector
-- Using IVFFlat for fast approximate nearest neighbor search
CREATE INDEX IF NOT EXISTS idx_video_vectors 
ON video_vectors USING ivfflat (dna_vector vector_cosine_ops) WITH (lists = 100);
