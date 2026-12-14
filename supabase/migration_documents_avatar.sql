-- ============================================================
-- Migration : Page Documents (images & fichiers) + Image de profil (avatar)
-- À coller dans : Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. Ajouter avatar_path sur la table profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_path TEXT;

-- 2. Créer la table documents (métadonnées des fichiers/images)
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_user_id ON public.documents(user_id);

-- 3. Sécurité RLS sur la table documents
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture de ses propres documents" ON public.documents;
CREATE POLICY "Lecture de ses propres documents"
  ON public.documents FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Ajout de ses propres documents" ON public.documents;
CREATE POLICY "Ajout de ses propres documents"
  ON public.documents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Suppression de ses propres documents" ON public.documents;
CREATE POLICY "Suppression de ses propres documents"
  ON public.documents FOR DELETE
  USING (auth.uid() = user_id);

-- 4. Créer les buckets privés "documents" et "avatars"
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', false)
ON CONFLICT (id) DO NOTHING;

-- Policies Storage pour "documents"
DROP POLICY IF EXISTS "Lecture de ses documents storage" ON storage.objects;
CREATE POLICY "Lecture de ses documents storage"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Upload de ses documents storage" ON storage.objects;
CREATE POLICY "Upload de ses documents storage"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Suppression de ses documents storage" ON storage.objects;
CREATE POLICY "Suppression de ses documents storage"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Policies Storage pour "avatars"
DROP POLICY IF EXISTS "Lecture de son avatar" ON storage.objects;
CREATE POLICY "Lecture de son avatar"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Upload de son avatar" ON storage.objects;
CREATE POLICY "Upload de son avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Suppression de son avatar" ON storage.objects;
CREATE POLICY "Suppression de son avatar"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
