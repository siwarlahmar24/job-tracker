# Activer les notifications Email (Supabase Edge Function + Resend)

Le code de la fonction est prêt dans `supabase/functions/send-reminders/index.ts`.
Voici comment la déployer en quelques minutes :

## 1. Créer un compte Resend (gratuit)
1. Allez sur [resend.com](https://resend.com) et créez une **API Key**.

## 2. Ajouter les secrets dans Supabase
Dans votre projet Supabase → **Project Settings → Edge Functions → Secrets**, ajoutez :
- `RESEND_API_KEY` : votre clé Resend (`re_...`)
- `FROM_EMAIL` : `Job Tracker <onboarding@resend.dev>` (pour tester)

## 3. Déployer la fonction avec Supabase CLI
```bash
npm install -g supabase
supabase login
supabase link --project-ref kksdptmxsjszeaspwvhb
supabase functions deploy send-reminders
```

## 4. Planifier l'envoi automatique chaque matin (pg_cron)
Dans **Supabase → SQL Editor**, remplacez `<YOUR_ANON_OR_PUBLISHABLE_KEY>` et exécutez :

```sql
SELECT cron.schedule(
  'job-tracker-daily-reminders',
  '0 8 * * *', -- Tous les jours à 08:00 UTC
  $$
  SELECT net.http_post(
    url := 'https://kksdptmxsjszeaspwvhb.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <YOUR_ANON_OR_PUBLISHABLE_KEY>'
    ),
    body := '{}'::jsonb
  );
  $$
);
```

## 5. Tester manuellement
Vous pouvez appeler la fonction depuis **Supabase Dashboard → Edge Functions → send-reminders → Invoke** pour vérifier qu'un email arrive bien !
