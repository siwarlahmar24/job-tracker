import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';

const TRANSLATIONS = {
  fr: {
    // Brand & Nav
    appSub: 'Suivi de candidatures',
    navDashboard: 'Dashboard',
    navCandidatures: 'Candidatures',
    navCalendar: 'Calendrier',
    navDocuments: 'Documents',
    navProfile: 'Profil',
    darkMode: 'Mode sombre',
    lightMode: 'Mode clair',
    signOut: 'Déconnexion',
    exitDemo: 'Quitter la démo',
    demoVisitor: 'Visiteur (Démo)',
    demoBannerTitle: 'Mode Démo :',
    demoBannerDesc: 'vous explorez des données fictives. Les modifications restent locales.',
    createMyAccount: 'Créer mon compte',

    // Notifications
    notifications: 'Notifications',
    markAllRead: 'Tout marquer lu',
    noNotifications: 'Aucune notification pour le moment.',
    notifInterviewTomorrow: 'Entretien demain',
    notifInterviewToday: 'Entretien aujourd’hui',
    notifFollowUp: 'À relancer',
    daysAgo: 'j',

    // Status labels (display only — DB value stays French)
    statusAll: 'Tous',
    status_aPostuler: 'À postuler',
    status_envoye: 'Envoyé',
    status_entretien: 'Entretien',
    status_offre: 'Offre',
    status_refus: 'Refus',

    // Login
    loginWelcome: 'Bon retour',
    loginCreateTitle: 'Créer un compte',
    loginSubtitle: 'Connectez-vous pour suivre vos candidatures.',
    signupSubtitle: 'Gardez une trace claire de toutes vos opportunités.',
    tabLogin: 'Connexion',
    tabSignup: 'Inscription',
    emailLabel: 'Email',
    passwordLabel: 'Mot de passe',
    btnSignIn: 'Se connecter',
    btnSignUp: 'Créer mon compte',
    orDivider: 'ou découvrir sans compte',
    tryDemo: 'Essayer la démo (recruteurs)',

    // Dashboard
    dashboardTitle: 'Dashboard',
    dashboardSubtitle: 'Vue d’ensemble de votre recherche d’emploi',
    addCandidature: 'Ajouter une candidature',
    statSent: 'Envoyées',
    statInterviews: 'Entretiens',
    statOffers: 'Offres',
    statRejected: 'Refus',
    totalLabel: 'au total',
    responseRate: 'Taux de réponse',
    toApplyLabel: 'à postuler',
    congratsLabel: 'Félicitations !',
    keepGoingLabel: 'Continuez ainsi',
    weeklyGoalTitle: 'Objectif de la semaine',
    editGoal: 'Modifier l’objectif',
    recentTitle: 'Dernières candidatures',
    seeAll: 'Voir tout',
    breakdownTitle: 'Répartition par statut',
    emptyDashboardTitle: 'Aucune candidature pour le moment',
    emptyDashboardDesc: 'Ajoutez votre première candidature pour commencer le suivi.',
    followUpAlertTitle: 'à relancer (envoyée(s) depuis plus de 7 jours)',

    // Candidatures Page
    candidaturesTitle: 'Mes candidatures',
    candidaturesSubtitle: 'Filtrez par statut, recherchez par entreprise et mettez à jour l’avancement en un clic.',
    exportCsv: 'Exporter CSV',
    searchPlaceholder: 'Rechercher par entreprise ou poste...',
    resetFilters: 'Réinitialiser',
    emptyListTitle: 'Aucune candidature enregistrée',
    emptyFilterTitle: 'Aucun résultat ne correspond à vos filtres',
    emptyListDesc: 'Cliquez sur "Ajouter une candidature" pour enregistrer votre premier envoi.',
    emptyFilterDesc: 'Essayez de modifier votre recherche ou de réinitialiser les filtres.',
    details: 'Détails',
    viewOffer: 'Voir l’offre',
    toFollowUp: 'À relancer',

    // Calendar & Profile headers
    calendarTitle: 'Calendrier',
    calendarSubtitle: 'Visualisez vos entretiens planifiés et vos dates de relance (J+7).',
    profileTitle: 'Mon profil',
    profileSubtitle: 'Configurez votre CV par défaut, vos liens pro et votre objectif hebdomadaire.',

    // Documents
    documentsTitle: 'Documents & Images',
    documentsSubtitle: 'Importez vos images, diplômes, certificats ou CV (stockés de façon sécurisée sur Supabase).',
    uploadFiles: 'Importer des fichiers',
    uploading: 'Importation...',
    docFilterAll: 'Tous',
    docFilterImages: 'Images',
    docEmptyTitle: 'Aucun fichier importé',
    docEmptyDesc: 'Importez des images (PNG, JPG, WEBP) ou des PDF (max 10 Mo par fichier).',
    open: 'Ouvrir',
  },
  en: {
    // Brand & Nav
    appSub: 'Job application tracker',
    navDashboard: 'Dashboard',
    navCandidatures: 'Applications',
    navCalendar: 'Calendar',
    navDocuments: 'Documents',
    navProfile: 'Profile',
    darkMode: 'Dark mode',
    lightMode: 'Light mode',
    signOut: 'Sign out',
    exitDemo: 'Exit demo',
    demoVisitor: 'Visitor (Demo)',
    demoBannerTitle: 'Demo Mode:',
    demoBannerDesc: 'you are exploring sample data. Changes stay local.',
    createMyAccount: 'Create my account',

    // Notifications
    notifications: 'Notifications',
    markAllRead: 'Mark all read',
    noNotifications: 'No notifications right now.',
    notifInterviewTomorrow: 'Interview tomorrow',
    notifInterviewToday: 'Interview today',
    notifFollowUp: 'Follow up',
    daysAgo: 'd',

    // Status labels (display only — DB value stays French)
    statusAll: 'All',
    status_aPostuler: 'To apply',
    status_envoye: 'Applied',
    status_entretien: 'Interview',
    status_offre: 'Offer',
    status_refus: 'Rejected',

    // Login
    loginWelcome: 'Welcome back',
    loginCreateTitle: 'Create an account',
    loginSubtitle: 'Sign in to track your job applications.',
    signupSubtitle: 'Keep a clear record of all your opportunities.',
    tabLogin: 'Sign in',
    tabSignup: 'Sign up',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    btnSignIn: 'Sign in',
    btnSignUp: 'Create account',
    orDivider: 'or explore without an account',
    tryDemo: 'Try the demo (recruiters)',

    // Dashboard
    dashboardTitle: 'Dashboard',
    dashboardSubtitle: 'Overview of your job search',
    addCandidature: 'Add application',
    statSent: 'Applied',
    statInterviews: 'Interviews',
    statOffers: 'Offers',
    statRejected: 'Rejected',
    totalLabel: 'total',
    responseRate: 'Response rate',
    toApplyLabel: 'to apply',
    congratsLabel: 'Congratulations!',
    keepGoingLabel: 'Keep going',
    weeklyGoalTitle: 'Weekly goal',
    editGoal: 'Edit goal',
    recentTitle: 'Recent applications',
    seeAll: 'See all',
    breakdownTitle: 'Status breakdown',
    emptyDashboardTitle: 'No applications yet',
    emptyDashboardDesc: 'Add your first application to start tracking.',
    followUpAlertTitle: 'to follow up (sent more than 7 days ago)',

    // Candidatures Page
    candidaturesTitle: 'My applications',
    candidaturesSubtitle: 'Filter by status, search by company, and update progress in one click.',
    exportCsv: 'Export CSV',
    searchPlaceholder: 'Search by company or role...',
    resetFilters: 'Reset',
    emptyListTitle: 'No applications saved',
    emptyFilterTitle: 'No results match your filters',
    emptyListDesc: 'Click "Add application" to save your first entry.',
    emptyFilterDesc: 'Try changing your search or resetting the filters.',
    details: 'Details',
    viewOffer: 'View offer',
    toFollowUp: 'Follow up',

    // Calendar & Profile headers
    calendarTitle: 'Calendar',
    calendarSubtitle: 'View your scheduled interviews and follow-up dates (D+7).',
    profileTitle: 'My profile',
    profileSubtitle: 'Set your default resume, portfolio links, and weekly goal.',

    // Documents
    documentsTitle: 'Documents & Images',
    documentsSubtitle: 'Upload your images, diplomas, certificates, or resumes (stored securely on Supabase).',
    uploadFiles: 'Upload files',
    uploading: 'Uploading...',
    docFilterAll: 'All',
    docFilterImages: 'Images',
    docEmptyTitle: 'No files uploaded yet',
    docEmptyDesc: 'Upload images (PNG, JPG, WEBP) or PDFs (max 10 MB per file).',
    open: 'Open',
  },
};

const STATUT_KEY_MAP = {
  Tous: 'statusAll',
  'À postuler': 'status_aPostuler',
  Envoyé: 'status_envoye',
  Entretien: 'status_entretien',
  Offre: 'status_offre',
  Refus: 'status_refus',
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('job-tracker-lang');
    return saved === 'en' ? 'en' : 'fr';
  });

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    localStorage.setItem('job-tracker-lang', lang);
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'fr' ? 'en' : 'fr'));
  }, []);

  const t = useCallback(
    (key) => TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.fr[key] ?? key,
    [lang]
  );

  const translateStatut = useCallback(
    (statut) => {
      const key = STATUT_KEY_MAP[statut];
      return key ? t(key) : statut;
    },
    [t]
  );

  const value = useMemo(
    () => ({ lang, setLang, toggleLang, t, translateStatut }),
    [lang, toggleLang, t, translateStatut]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage doit être utilisé dans LanguageProvider.');
  }
  return context;
}
