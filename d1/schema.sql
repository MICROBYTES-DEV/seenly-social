-- Seenly Social - Cloudflare D1 (SQLite) Schema
-- Complete migration of PostgreSQL public schema + media_filter_presets + media_render_records

PRAGMA foreign_keys = OFF;

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  status TEXT DEFAULT 'active',
  last_seen TEXT,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles (username);
CREATE INDEX IF NOT EXISTS idx_profiles_created ON profiles (created_at DESC);

CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  collection_name TEXT NOT NULL,
  document TEXT DEFAULT '{}',
  created_at TEXT,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_collections_name_updated ON collections (collection_name, updated_at DESC);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  kind TEXT DEFAULT 'post',
  author_id TEXT DEFAULT '',
  author_handle TEXT DEFAULT '',
  author_name TEXT DEFAULT '',
  author_avatar TEXT DEFAULT '',
  title TEXT DEFAULT '',
  caption TEXT DEFAULT '',
  media_url TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  media_object_id TEXT DEFAULT '',
  storage_provider TEXT DEFAULT 'cloudflare_r2',
  storage_bucket TEXT DEFAULT '',
  storage_key TEXT DEFAULT '',
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  saves_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  metadata TEXT DEFAULT '{}',
  created_at TEXT,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_posts_kind_created ON posts (kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_author_created ON posts (author_id, created_at DESC);

CREATE TABLE IF NOT EXISTS media_objects (
  id TEXT PRIMARY KEY,
  post_id TEXT,
  owner_id TEXT,
  provider TEXT DEFAULT 'cloudflare_r2',
  bucket TEXT,
  object_key TEXT,
  url TEXT,
  mime_type TEXT,
  size_bytes INTEGER DEFAULT 0,
  metadata TEXT DEFAULT '{}',
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_media_objects_post ON media_objects (post_id);
CREATE INDEX IF NOT EXISTS idx_media_objects_owner ON media_objects (owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS pyq_documents (
  id TEXT PRIMARY KEY,
  dept TEXT,
  course TEXT,
  subject TEXT,
  keywords TEXT,
  file_url TEXT,
  file_name TEXT,
  downloads_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  uploaded_by TEXT,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_pyq_created ON pyq_documents (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pyq_dept_course ON pyq_documents (dept, course);

CREATE TABLE IF NOT EXISTS post_likes (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  target_type TEXT DEFAULT 'post',
  user_id TEXT NOT NULL,
  created_at TEXT,
  UNIQUE(post_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_post_likes_post ON post_likes (post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user ON post_likes (user_id);

CREATE TABLE IF NOT EXISTS post_comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  target_type TEXT DEFAULT 'post',
  parent_id TEXT,
  user_id TEXT,
  author_name TEXT,
  author_handle TEXT,
  author_avatar TEXT,
  content TEXT,
  likes INTEGER DEFAULT 0,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_post_comments_post_created ON post_comments (post_id, created_at DESC);

CREATE TABLE IF NOT EXISTS chats (
  id TEXT PRIMARY KEY,
  is_group INTEGER DEFAULT 0,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS chat_participants (
  chat_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  PRIMARY KEY (chat_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_chat_participants_user ON chat_participants (user_id);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  chat_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  content TEXT,
  is_e2ee INTEGER DEFAULT 0,
  status TEXT DEFAULT 'sent',
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_messages_chat_created ON messages (chat_id, created_at);

CREATE TABLE IF NOT EXISTS atoms (
  id TEXT PRIMARY KEY,
  post_id TEXT,
  parent_id TEXT,
  author_id TEXT,
  author_name TEXT,
  author_handle TEXT,
  avatar_url TEXT,
  content TEXT,
  created_at TEXT,
  likes INTEGER DEFAULT 0,
  root_id TEXT,
  depth INTEGER DEFAULT 0,
  reply_count INTEGER DEFAULT 0,
  client_trace_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_atoms_post_created ON atoms (post_id, created_at);
CREATE INDEX IF NOT EXISTS idx_atoms_root ON atoms (root_id);

CREATE TABLE IF NOT EXISTS atom_likes (
  id TEXT PRIMARY KEY,
  atom_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  created_at TEXT,
  UNIQUE(user_id, atom_id)
);
CREATE INDEX IF NOT EXISTS idx_atom_likes_atom ON atom_likes (atom_id);

CREATE TABLE IF NOT EXISTS hashtags (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE,
  display_name TEXT,
  count INTEGER DEFAULT 0,
  clicks_count INTEGER DEFAULT 0,
  velocity_score REAL DEFAULT 0,
  is_banned INTEGER DEFAULT 0,
  last_used_at TEXT,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_hashtags_banned_count ON hashtags (is_banned, count DESC);

CREATE TABLE IF NOT EXISTS post_hashtags (
  id TEXT PRIMARY KEY,
  post_id TEXT,
  target_type TEXT DEFAULT 'post',
  hashtag_name TEXT,
  author_id TEXT,
  created_at TEXT,
  UNIQUE(post_id, hashtag_name)
);
CREATE INDEX IF NOT EXISTS idx_post_hashtags_name ON post_hashtags (hashtag_name);
CREATE INDEX IF NOT EXISTS idx_post_hashtags_post ON post_hashtags (post_id);

CREATE TABLE IF NOT EXISTS user_follows (
  id TEXT PRIMARY KEY,
  follower_id TEXT NOT NULL,
  following_id TEXT NOT NULL,
  follower_handle TEXT,
  following_handle TEXT,
  created_at TEXT,
  UNIQUE(follower_id, following_id)
);
CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows (follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows (following_id);

CREATE TABLE IF NOT EXISTS saved_music (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  track_id TEXT,
  title TEXT,
  artist TEXT,
  audio_url TEXT,
  cover_url TEXT,
  storage_source TEXT,
  created_at TEXT,
  UNIQUE(track_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_saved_music_user ON saved_music (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS saved_reels (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  reel_id TEXT,
  reel_data TEXT DEFAULT '{}',
  storage_source TEXT,
  created_at TEXT,
  UNIQUE(user_id, reel_id)
);
CREATE INDEX IF NOT EXISTS idx_saved_reels_user ON saved_reels (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS archived_posts (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  post_id TEXT,
  post_data TEXT DEFAULT '{}',
  archived_at TEXT,
  UNIQUE(post_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_archived_posts_user ON archived_posts (user_id, archived_at DESC);

CREATE TABLE IF NOT EXISTS user_account_settings (
  user_id TEXT PRIMARY KEY,
  username TEXT,
  privacy_mode TEXT DEFAULT 'public',
  save_watch_history INTEGER DEFAULT 1,
  auto_play_reels INTEGER DEFAULT 1,
  high_quality_media INTEGER DEFAULT 1,
  preferred_storage TEXT DEFAULT 'cloudflare_r2',
  notifications_enabled INTEGER DEFAULT 1,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS storage_management_configs (
  id TEXT PRIMARY KEY,
  active_storage_provider TEXT,
  r2_bucket TEXT,
  r2_public_url TEXT,
  max_clip_size_mb INTEGER,
  max_music_size_mb INTEGER,
  max_image_size_mb INTEGER,
  storage_quotas TEXT DEFAULT '{}',
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS user_login_records (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  username TEXT,
  ip_address TEXT,
  device_info TEXT,
  user_agent TEXT,
  login_status TEXT,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_login_records_user ON user_login_records (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS feature_activity_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  username TEXT,
  feature_name TEXT,
  action TEXT,
  details TEXT DEFAULT '{}',
  ip_address TEXT,
  device TEXT,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_feature_logs_name ON feature_activity_logs (feature_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feature_logs_user ON feature_activity_logs (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_traces (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  entity_type TEXT,
  entity_id TEXT,
  action TEXT,
  details TEXT DEFAULT '{}',
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_audit_traces_entity ON audit_traces (entity_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_traces_actor ON audit_traces (actor_id);

CREATE TABLE IF NOT EXISTS media_filter_presets (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'cinema',
  css_filter TEXT NOT NULL DEFAULT 'none',
  color_matrix TEXT NOT NULL DEFAULT '{}',
  default_intensity REAL NOT NULL DEFAULT 1.0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT
);

INSERT OR REPLACE INTO media_filter_presets (id, code, name, category, css_filter, color_matrix, default_intensity, is_active, sort_order, created_at) VALUES
  ('normal',    'FILT_NORMAL',    'Normal',    'basic',    'none',                                                      '{"contrast":1,"saturate":1,"brightness":1}',               1.0, 1, 1,  '2026-12-02T00:00:00Z'),
  ('clarendon', 'FILT_CLARENDON', 'Clarendon', 'pop',      'contrast(1.2) saturate(1.35) brightness(1.04)',             '{"contrast":1.2,"saturate":1.35,"brightness":1.04}',       1.0, 1, 2,  '2026-12-02T00:00:00Z'),
  ('juno',      'FILT_JUNO',      'Juno',      'warm',     'contrast(1.15) saturate(1.45) sepia(0.08)',                 '{"contrast":1.15,"saturate":1.45,"sepia":0.08}',          1.0, 1, 3,  '2026-12-02T00:00:00Z'),
  ('lark',      'FILT_LARK',      'Lark',      'bright',   'contrast(0.95) brightness(1.12) saturate(1.15)',            '{"contrast":0.95,"brightness":1.12,"saturate":1.15}',      1.0, 1, 4,  '2026-12-02T00:00:00Z'),
  ('glow',      'FILT_GLOW',      'Soft Glow', 'portrait', 'brightness(1.1) contrast(1.05) saturate(1.2)',              '{"brightness":1.1,"contrast":1.05,"saturate":1.2}',        1.0, 1, 5,  '2026-12-02T00:00:00Z'),
  ('vivid',     'FILT_VIVID',     'Vivid HD',  'pop',      'contrast(1.18) saturate(1.42) brightness(1.03)',            '{"contrast":1.18,"saturate":1.42,"brightness":1.03}',      1.0, 1, 6,  '2026-12-02T00:00:00Z'),
  ('warm',      'FILT_SUNSET',    'Sunset',    'warm',     'sepia(0.22) saturate(1.35) hue-rotate(-12deg)',             '{"sepia":0.22,"saturate":1.35,"hueRotate":-12}',          1.0, 1, 7,  '2026-12-02T00:00:00Z'),
  ('mocha',     'FILT_MOCHA',     'Mocha',     'warm',     'sepia(0.28) contrast(1.12) brightness(0.98) saturate(1.1)', '{"sepia":0.28,"contrast":1.12,"brightness":0.98}',         1.0, 1, 8,  '2026-12-02T00:00:00Z'),
  ('vintage',   'FILT_VINTAGE',   'Vintage',   'retro',    'sepia(0.38) contrast(1.1) brightness(0.95)',                '{"sepia":0.38,"contrast":1.1,"brightness":0.95}',          1.0, 1, 9,  '2026-12-02T00:00:00Z'),
  ('cinematic', 'FILT_CINEMA',    'Cinema',    'cinema',   'contrast(1.28) saturate(1.1) brightness(0.92)',               '{"contrast":1.28,"saturate":1.1,"brightness":0.92}',       1.0, 1, 10, '2026-12-02T00:00:00Z'),
  ('cyberpunk', 'FILT_CYBER',     'Cyber',     'creative', 'hue-rotate(290deg) saturate(1.45) contrast(1.15)',          '{"hueRotate":290,"saturate":1.45,"contrast":1.15}',        1.0, 1, 11, '2026-12-02T00:00:00Z'),
  ('bw',        'FILT_NOIR',      'Noir',      'mono',     'grayscale(1) contrast(1.3)',                                '{"grayscale":1,"contrast":1.3}',                           1.0, 1, 12, '2026-12-02T00:00:00Z');

CREATE TABLE IF NOT EXISTS media_render_records (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'video',
  render_strategy TEXT NOT NULL DEFAULT 'non_destructive_hd',
  fit_mode TEXT NOT NULL DEFAULT 'contain',
  aspect_ratio TEXT NOT NULL DEFAULT '9:16',
  source_width INTEGER NOT NULL DEFAULT 0,
  source_height INTEGER NOT NULL DEFAULT 0,
  duration_sec REAL NOT NULL DEFAULT 0,
  filter_id TEXT NOT NULL DEFAULT 'normal',
  filter_code TEXT NOT NULL DEFAULT 'FILT_NORMAL',
  filter_css TEXT NOT NULL DEFAULT 'none',
  filter_intensity REAL NOT NULL DEFAULT 1.0,
  music_track_id TEXT NOT NULL DEFAULT '',
  music_title TEXT NOT NULL DEFAULT '',
  music_artist TEXT NOT NULL DEFAULT '',
  music_url TEXT NOT NULL DEFAULT '',
  music_start_time REAL NOT NULL DEFAULT 0,
  music_volume REAL NOT NULL DEFAULT 0.8,
  video_volume REAL NOT NULL DEFAULT 1.0,
  text_overlays TEXT NOT NULL DEFAULT '[]',
  render_payload TEXT NOT NULL DEFAULT '{}',
  storage_provider TEXT NOT NULL DEFAULT 'cloudflare_r2',
  storage_bucket TEXT NOT NULL DEFAULT 'videostories',
  media_url TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_media_render_records_post_id ON media_render_records (post_id);
CREATE INDEX IF NOT EXISTS idx_media_render_records_owner_created ON media_render_records (owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS music_library (
  id TEXT PRIMARY KEY,
  title TEXT,
  artist TEXT,
  audio_url TEXT UNIQUE,
  cover_image_url TEXT,
  duration REAL DEFAULT 180,
  category TEXT DEFAULT 'trending',
  source TEXT DEFAULT 'database',
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS reels (
  id TEXT PRIMARY KEY,
  author_id TEXT,
  caption TEXT,
  video_url TEXT,
  cover_image_url TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS music (
  id TEXT PRIMARY KEY,
  title TEXT,
  artist TEXT,
  audio_url TEXT,
  created_at TEXT
);
