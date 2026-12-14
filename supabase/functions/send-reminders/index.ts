// ============================================================
// Supabase Edge Function : send-reminders
// Envoie un email de rappel quotidien via Resend pour :
//  1) Les entretiens prévus demain
//  2) Les candidatures "Envoyé" depuis >= 7 jours (à relancer)
// ============================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'Job Tracker <onboarding@resend.dev>';

function toYMD(date: Date): string {
  return date.toISOString().split('T')[0];
}

Deno.serve(async () => {
  try {
    if (!RESEND_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'Secret RESEND_API_KEY manquant.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const tomorrowStr = toYMD(tomorrow);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    const sevenDaysAgoStr = toYMD(sevenDaysAgo);

    // 1. Récupérer les utilisateurs qui ont activé les rappels par email
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, email_reminders')
      .eq('email_reminders', true);

    if (profilesError) throw profilesError;

    let sentCount = 0;

    for (const profile of profiles || []) {
      // Récupérer l'email de l'utilisateur
      const { data: userRes } = await supabase.auth.admin.getUserById(profile.id);
      const userEmail = userRes?.user?.email;
      if (!userEmail) continue;

      // Récupérer ses entretiens de demain
      const { data: interviews } = await supabase
        .from('candidatures')
        .select('entreprise, poste, date_entretien')
        .eq('user_id', profile.id)
        .eq('date_entretien', tomorrowStr);

      // Récupérer ses candidatures à relancer (>= 7 jours)
      const { data: followUps } = await supabase
        .from('candidatures')
        .select('entreprise, poste, date')
        .eq('user_id', profile.id)
        .eq('statut', 'Envoyé')
        .lte('date', sevenDaysAgoStr);

      const hasInterviews = (interviews?.length || 0) > 0;
      const hasFollowUps = (followUps?.length || 0) > 0;

      if (!hasInterviews && !hasFollowUps) continue;

      // Construire le contenu HTML de l'email
      const sections: string[] = [];

      if (hasInterviews) {
        const itemsHtml = interviews!
          .map((c) => `<li><strong>${c.entreprise}</strong> — ${c.poste} (demain : ${c.date_entretien})</li>`)
          .join('');
        sections.push(`<h3>📅 Entretiens prévus demain</h3><ul>${itemsHtml}</ul>`);
      }

      if (hasFollowUps) {
        const itemsHtml = followUps!
          .map((c) => `<li><strong>${c.entreprise}</strong> — ${c.poste} (envoyée le ${c.date})</li>`)
          .join('');
        sections.push(`<h3>⏰ Candidatures à relancer (+7 jours)</h3><ul>${itemsHtml}</ul>`);
      }

      const greeting = profile.full_name ? `Bonjour ${profile.full_name},` : 'Bonjour,';
      const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #0f172a;">
          <p>${greeting}</p>
          <p>Voici votre récapitulatif quotidien <strong>Job Tracker</strong> :</p>
          ${sections.join('')}
          <p style="margin-top: 20px; font-size: 13px; color: #64748b;">
            Vous pouvez désactiver ces rappels à tout moment depuis la page <strong>Profil</strong>.
          </p>
        </div>
      `;

      const resendResp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [userEmail],
          subject: hasInterviews
            ? '📅 Rappel Job Tracker : entretien prévu demain !'
            : `⏰ Rappel Job Tracker : ${followUps!.length} candidature(s) à relancer`,
          html,
        }),
      });

      if (resendResp.ok) sentCount += 1;
    }

    return new Response(
      JSON.stringify({ ok: true, emailsSent: sentCount }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
