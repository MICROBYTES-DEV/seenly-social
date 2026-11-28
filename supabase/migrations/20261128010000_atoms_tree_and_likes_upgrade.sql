-- 1. Upgrade public.atoms for fast indexed root/parent connection trees
ALTER TABLE public.atoms ADD COLUMN IF NOT EXISTS root_id uuid;
ALTER TABLE public.atoms ADD COLUMN IF NOT EXISTS depth integer NOT NULL DEFAULT 0 CHECK (depth >= 0 AND depth <= 12);
ALTER TABLE public.atoms ADD COLUMN IF NOT EXISTS reply_count integer NOT NULL DEFAULT 0 CHECK (reply_count >= 0);
ALTER TABLE public.atoms ADD COLUMN IF NOT EXISTS client_trace_id text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_atoms_post_created ON public.atoms (post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_atoms_parent_id ON public.atoms (parent_id);
CREATE INDEX IF NOT EXISTS idx_atoms_root_id ON public.atoms (root_id);

UPDATE public.atoms SET root_id = id, depth = 0 WHERE parent_id IS NULL AND root_id IS NULL;
UPDATE public.atoms SET root_id = parent_id, depth = 1 WHERE parent_id IS NOT NULL AND root_id IS NULL;

-- 2. Create public.atom_likes for persistent per-user Atom & Molecule likes
CREATE TABLE IF NOT EXISTS public.atom_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  atom_id uuid NOT NULL REFERENCES public.atoms(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT atom_likes_unique UNIQUE (atom_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_atom_likes_atom_id ON public.atom_likes (atom_id);
ALTER TABLE public.atom_likes ENABLE ROW LEVEL SECURITY;

-- 3. Scoped RLS policies for atoms & atom_likes
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='atoms' AND policyname='atoms_delete_scoped') THEN
    CREATE POLICY "atoms_delete_scoped" ON public.atoms FOR DELETE TO anon, authenticated
      USING (id IS NOT NULL AND char_length(trim(author_id::text)) > 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='atom_likes' AND policyname='atom_likes_select') THEN
    CREATE POLICY "atom_likes_select" ON public.atom_likes FOR SELECT TO anon, authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='atom_likes' AND policyname='atom_likes_insert') THEN
    CREATE POLICY "atom_likes_insert" ON public.atom_likes FOR INSERT TO anon, authenticated
      WITH CHECK (atom_id IS NOT NULL AND char_length(trim(user_id::text)) > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='atom_likes' AND policyname='atom_likes_delete') THEN
    CREATE POLICY "atom_likes_delete" ON public.atom_likes FOR DELETE TO anon, authenticated
      USING (atom_id IS NOT NULL AND char_length(trim(user_id::text)) > 0);
  END IF;
END $$;

-- 4. Ensure Supabase Realtime broadcasts changes on public.atoms
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.atoms;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
