-- ============================================================
-- Migration : Profil utilisateur (CV par défaut, Portfolio, Objectif, Rappels)
--             + date_entretien sur la table candidatures
-- À coller dans : Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. Ajouter date_entretien sur candidatures (pour le calendrier)
ALTER TABLE public.candidatures
  ADD COLUMN IF NOT EXISTS date_entretien DATE,
  ADD COLUMN IF NOT EXISTS portfolio_url TEXT;

-- 2. Créer la table profiles (1 ligne par utilisateur)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  portfolio_url TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  default_cv_path TEXT,
  default_cv_name TEXT,
  weekly_goal INTEGER NOT NULL DEFAULT 5 CHECK (weekly_goal >= 1 AND weekly_goal <= 100),
  email_reminders BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger updated_at sur profiles
DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3. Sécurité RLS sur profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture de son propre profil" ON public.profiles;
CREATE POLICY "Lecture de son propre profil"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Création de son propre profil" ON public.profiles;
CREATE POLICY "Création de son propre profil"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Modification de son propre profil" ON public.profiles;
CREATE POLICY "Modification de son propre profil"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 4. S'assurer que le bucket privé "cvs" et ses policies existent
INSERT INTO storage.buckets (id, name, public)
VALUES ('cvs', 'cvs', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Lecture de ses propres CV" ON storage.objects;
CREATE POLICY "Lecture de ses propres CV"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'cvs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Upload de ses propres CV" ON storage.objects;
CREATE POLICY "Upload de ses propres CV"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'cvs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Suppression de ses propres CV" ON storage.objects;
CREATE POLICY "Suppression de ses propres CV"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'cvs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
