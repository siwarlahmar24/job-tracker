-- ============================================================
-- Job Tracker — Script SQL Supabase
-- À coller dans : Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. Création de la table candidatures
CREATE TABLE IF NOT EXISTS public.candidatures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entreprise TEXT NOT NULL,
  poste TEXT NOT NULL,
  lien TEXT,
  statut TEXT NOT NULL DEFAULT 'À postuler'
    CHECK (statut IN ('À postuler', 'Envoyé', 'Entretien', 'Offre', 'Refus')),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Index pour accélérer les requêtes par utilisateur et par date
CREATE INDEX IF NOT EXISTS idx_candidatures_user_id ON public.candidatures(user_id);
CREATE INDEX IF NOT EXISTS idx_candidatures_date ON public.candidatures(date DESC);

-- 3. Trigger automatique pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_candidatures_updated_at ON public.candidatures;
CREATE TRIGGER set_candidatures_updated_at
  BEFORE UPDATE ON public.candidatures
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Sécurité Row Level Security (RLS)
-- Chaque utilisateur ne peut voir, ajouter, modifier et supprimer QUE ses propres lignes.
ALTER TABLE public.candidatures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lecture de ses propres candidatures"
  ON public.candidatures
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Ajout de ses propres candidatures"
  ON public.candidatures
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Modification de ses propres candidatures"
  ON public.candidatures
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Suppression de ses propres candidatures"
  ON public.candidatures
  FOR DELETE
  USING (auth.uid() = user_id);
