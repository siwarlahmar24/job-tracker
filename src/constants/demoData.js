// Données fictives pour le Mode Démo (visiteurs / recruteurs)
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
}

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

export const DEMO_CANDIDATURES = [
  {
    id: 'demo-1',
    user_id: 'demo-user',
    entreprise: 'Vermeg',
    poste: 'Développeur React Junior',
    lien: 'https://www.vermeg.com/careers',
    statut: 'Entretien',
    date: daysAgo(4),
    date_entretien: daysFromNow(2),
    portfolio_url: 'https://portfolio-demo.vercel.app',
    notes: 'Entretien technique prévu à 10h avec le lead frontend. Réviser Redux Toolkit et hooks.',
    cv_name: 'CV_React_Vermeg.pdf',
    cv_path: null,
  },
  {
    id: 'demo-2',
    user_id: 'demo-user',
    entreprise: 'Sofrecom Tunisie',
    poste: 'Ingénieur Frontend React / TypeScript',
    lien: 'https://www.sofrecom.com',
    statut: 'Envoyé',
    date: daysAgo(10),
    notes: 'Candidature envoyée via LinkedIn. Relancer le recruteur si pas de réponse cette semaine.',
    cv_name: 'CV_Frontend_2026.pdf',
    cv_path: null,
  },
  {
    id: 'demo-3',
    user_id: 'demo-user',
    entreprise: 'InstaDeep',
    poste: 'Frontend Engineer Intern (PFE)',
    lien: 'https://www.instadeep.com/careers',
    statut: 'Offre',
    date: daysAgo(14),
    notes: 'Offre reçue ! Package très intéressant, travail hybride. Réponse à donner avant vendredi.',
    cv_name: 'CV_InstaDeep_EN.pdf',
    cv_path: null,
  },
  {
    id: 'demo-4',
    user_id: 'demo-user',
    entreprise: 'Expensya',
    poste: 'Développeur Fullstack JS',
    lien: 'https://www.expensya.com',
    statut: 'Envoyé',
    date: daysAgo(9),
    notes: 'Contact RH : Mme Ben Ali. Poste 100% hybride à Tunis.',
    cv_name: null,
    cv_path: null,
  },
  {
    id: 'demo-5',
    user_id: 'demo-user',
    entreprise: 'Talan Tunisie',
    poste: 'Consultant React / Node.js',
    lien: 'https://www.talan.com',
    statut: 'À postuler',
    date: daysAgo(1),
    notes: 'Adapter le CV pour mettre en avant le projet Job Tracker et Supabase.',
    cv_name: null,
    cv_path: null,
  },
  {
    id: 'demo-6',
    user_id: 'demo-user',
    entreprise: 'Telnet Holding',
    poste: 'Développeur Web Junior',
    lien: 'https://www.groupe-telnet.com',
    statut: 'Refus',
    date: daysAgo(20),
    notes: 'Profil intéressant mais ils cherchent quelqu’un avec 2 ans d’expérience minimum.',
    cv_name: 'CV_General_2026.pdf',
    cv_path: null,
  },
];
