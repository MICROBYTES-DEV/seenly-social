-- Create generic collections table
CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  collection_name TEXT NOT NULL,
  document JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index on collection_name for fast querying
CREATE INDEX IF NOT EXISTS idx_collections_name ON collections(collection_name);

-- Disable Row Level Security since it's accessed via backend/secure client
ALTER TABLE collections DISABLE ROW LEVEL SECURITY;
