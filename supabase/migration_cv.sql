-- ============================================================
-- Migration : Ajout des colonnes CV (PDF) sur candidatures
-- À coller dans : Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

ALTER TABLE public.candidatures
  ADD COLUMN IF NOT EXISTS cv_path TEXT,
  ADD COLUMN IF NOT EXISTS cv_name TEXT;

-- Création du bucket privé "cvs" pour stocker les fichiers PDF
INSERT INTO storage.buckets (id, name, public)
VALUES ('cvs', 'cvs', false)
ON CONFLICT (id) DO NOTHING;

-- Policies Storage : chaque utilisateur gère uniquement SON dossier (user_id/...)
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
