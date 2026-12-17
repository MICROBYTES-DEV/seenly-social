-- Structured Media Render Specs & Filter Presets Migration for Seenly
-- Stores non-destructive video/photo render manifests, filter presets/codes, music sync, fit/fill & overlays.

-- 1. Canonical Filter Presets Registry
CREATE TABLE IF NOT EXISTS public.media_filter_presets (
  id text PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'cinema',
  css_filter text NOT NULL DEFAULT 'none',
  color_matrix jsonb NOT NULL DEFAULT '{}'::jsonb,
  default_intensity numeric(4,2) NOT NULL DEFAULT 1.00,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed standard filters cleanly (idempotent)
INSERT INTO public.media_filter_presets (id, code, name, category, css_filter, color_matrix, default_intensity, sort_order)
VALUES
  ('normal',    'FILT_NORMAL',    'Normal',    'basic',    'none',                                                        '{"contrast":1,"saturate":1,"brightness":1}'::jsonb, 1.00, 1),
  ('clarendon', 'FILT_CLARENDON', 'Clarendon', 'pop',      'contrast(1.2) saturate(1.35) brightness(1.04)',               '{"contrast":1.2,"saturate":1.35,"brightness":1.04}'::jsonb, 1.00, 2),
  ('juno',      'FILT_JUNO',      'Juno',      'warm',     'contrast(1.15) saturate(1.45) sepia(0.08)',                   '{"contrast":1.15,"saturate":1.45,"sepia":0.08}'::jsonb, 1.00, 3),
  ('lark',      'FILT_LARK',      'Lark',      'bright',   'contrast(0.95) brightness(1.12) saturate(1.15)',              '{"contrast":0.95,"brightness":1.12,"saturate":1.15}'::jsonb, 1.00, 4),
  ('glow',      'FILT_GLOW',      'Soft Glow', 'portrait', 'brightness(1.1) contrast(1.05) saturate(1.2)',                '{"brightness":1.1,"contrast":1.05,"saturate":1.2}'::jsonb, 1.00, 5),
  ('vivid',     'FILT_VIVID',     'Vivid HD',  'pop',      'contrast(1.18) saturate(1.42) brightness(1.03)',              '{"contrast":1.18,"saturate":1.42,"brightness":1.03}'::jsonb, 1.00, 6),
  ('warm',      'FILT_SUNSET',    'Sunset',    'warm',     'sepia(0.22) saturate(1.35) hue-rotate(-12deg)',               '{"sepia":0.22,"saturate":1.35,"hueRotate":-12}'::jsonb, 1.00, 7),
  ('mocha',     'FILT_MOCHA',     'Mocha',     'warm',     'sepia(0.28) contrast(1.12) brightness(0.98) saturate(1.1)',   '{"sepia":0.28,"contrast":1.12,"brightness":0.98}'::jsonb, 1.00, 8),
  ('vintage',   'FILT_VINTAGE',   'Vintage',   'retro',    'sepia(0.38) contrast(1.1) brightness(0.95)',                  '{"sepia":0.38,"contrast":1.1,"brightness":0.95}'::jsonb, 1.00, 9),
  ('cinematic', 'FILT_CINEMA',    'Cinema',    'cinema',   'contrast(1.28) saturate(1.1) brightness(0.92)',                 '{"contrast":1.28,"saturate":1.1,"brightness":0.92}'::jsonb, 1.00, 10),
  ('cyberpunk', 'FILT_CYBER',     'Cyber',     'creative', 'hue-rotate(290deg) saturate(1.45) contrast(1.15)',            '{"hueRotate":290,"saturate":1.45,"contrast":1.15}'::jsonb, 1.00, 11),
  ('bw',        'FILT_NOIR',      'Noir',      'mono',     'grayscale(1) contrast(1.3)',                                  '{"grayscale":1,"contrast":1.3}'::jsonb, 1.00, 12)
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  css_filter = EXCLUDED.css_filter,
  color_matrix = EXCLUDED.color_matrix,
  sort_order = EXCLUDED.sort_order;

-- 2. Structured Media Render Manifests Table
CREATE TABLE IF NOT EXISTS public.media_render_records (
  id text PRIMARY KEY,
  post_id text NOT NULL,
  owner_id text NOT NULL,
  media_type text NOT NULL DEFAULT 'video' CHECK (media_type IN ('video', 'image', 'photo_clip', 'thread')),
  render_strategy text NOT NULL DEFAULT 'non_destructive_hd' CHECK (render_strategy IN ('non_destructive_hd', 'webcodecs_bake', 'canvas_filter_bake')),
  fit_mode text NOT NULL DEFAULT 'contain' CHECK (fit_mode IN ('contain', 'cover')),
  aspect_ratio text NOT NULL DEFAULT '9:16',
  source_width integer NOT NULL DEFAULT 0,
  source_height integer NOT NULL DEFAULT 0,
  duration_sec numeric(10,2) NOT NULL DEFAULT 0,
  filter_id text NOT NULL DEFAULT 'normal',
  filter_code text NOT NULL DEFAULT 'FILT_NORMAL',
  filter_css text NOT NULL DEFAULT 'none',
  filter_intensity numeric(4,2) NOT NULL DEFAULT 1.00,
  music_track_id text NOT NULL DEFAULT '',
  music_title text NOT NULL DEFAULT '',
  music_artist text NOT NULL DEFAULT '',
  music_url text NOT NULL DEFAULT '',
  music_start_time numeric(10,2) NOT NULL DEFAULT 0,
  music_volume numeric(4,2) NOT NULL DEFAULT 0.80,
  video_volume numeric(4,2) NOT NULL DEFAULT 1.00,
  text_overlays jsonb NOT NULL DEFAULT '[]'::jsonb,
  render_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  storage_provider text NOT NULL DEFAULT 'cloudflare_r2',
  storage_bucket text NOT NULL DEFAULT 'videostories',
  media_url text NOT NULL DEFAULT '',
  cover_url text NOT NULL DEFAULT '',
  size_bytes bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_render_records_post_id
  ON public.media_render_records (post_id);

CREATE INDEX IF NOT EXISTS idx_media_render_records_owner_created
  ON public.media_render_records (owner_id, created_at DESC);

-- 3. Row-Level Security Policies (consistent with public.posts and public.media_objects)
ALTER TABLE public.media_filter_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_render_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS media_filter_presets_select ON public.media_filter_presets;
CREATE POLICY media_filter_presets_select ON public.media_filter_presets
  FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS media_render_records_select ON public.media_render_records;
CREATE POLICY media_render_records_select ON public.media_render_records
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS media_render_records_insert ON public.media_render_records;
CREATE POLICY media_render_records_insert ON public.media_render_records
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(trim(id)) > 0
    AND char_length(trim(post_id)) > 0
    AND char_length(trim(owner_id)) > 0
    AND media_url !~* '^blob:'
  );

DROP POLICY IF EXISTS media_render_records_update ON public.media_render_records;
CREATE POLICY media_render_records_update ON public.media_render_records
  FOR UPDATE TO anon, authenticated
  USING (char_length(trim(id)) > 0)
  WITH CHECK (
    char_length(trim(id)) > 0
    AND char_length(trim(post_id)) > 0
    AND media_url !~* '^blob:'
  );

DROP POLICY IF EXISTS media_render_records_delete ON public.media_render_records;
CREATE POLICY media_render_records_delete ON public.media_render_records
  FOR DELETE TO anon, authenticated
  USING (char_length(trim(id)) > 0);
