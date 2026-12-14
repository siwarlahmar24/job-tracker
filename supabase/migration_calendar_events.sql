-- ============================================================
-- Migration : Table calendar_events (RDV personnalisés & périodes)
-- À coller dans : Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

CREATE TABLE IF NOT EXISTS public.calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'rdv'
    CHECK (event_type IN ('rdv', 'entretien', 'relance', 'deadline')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_calendar_events_user_id ON public.calendar_events(user_id);
CREATE INDEX IF NOT EXISTS idx_calendar_events_dates ON public.calendar_events(start_date, end_date);

ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lecture de ses événements calendrier" ON public.calendar_events;
CREATE POLICY "Lecture de ses événements calendrier"
  ON public.calendar_events FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Ajout de ses événements calendrier" ON public.calendar_events;
CREATE POLICY "Ajout de ses événements calendrier"
  ON public.calendar_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Modification de ses événements calendrier" ON public.calendar_events;
CREATE POLICY "Modification de ses événements calendrier"
  ON public.calendar_events FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Suppression de ses événements calendrier" ON public.calendar_events;
CREATE POLICY "Suppression de ses événements calendrier"
  ON public.calendar_events FOR DELETE
  USING (auth.uid() = user_id);
