# Job Tracker — Suivi de candidatures

Application web moderne construite avec **React**, **Redux Toolkit**, **React Router** et **Supabase** pour suivre ses candidatures d'emploi de manière claire et sécurisée.

## Fonctionnalités

- **Authentification sécurisée (Supabase Auth)** : inscription, connexion et déconnexion avec isolation complète des données grâce à **Row Level Security (RLS)**.
- **CRUD complet** : ajouter, consulter, modifier et supprimer ses candidatures (`entreprise`, `poste`, `lien`, `statut`, `date`, `notes`).
- **Filtrage & Recherche temps réel** : recherche par entreprise ou poste et filtrage par statut (`À postuler`, `Envoyé`, `Entretien`, `Offre`, `Refus`).
- **Changement de statut rapide** directement depuis la carte d'une candidature.
- **Dashboard** : KPIs (candidatures envoyées, entretiens, offres, refus, taux de réponse), répartition visuelle par statut, **rappel automatique des candidatures à relancer (+7 jours)** et dernières candidatures.
- **Upload de CV (PDF)** via **Supabase Storage** (bucket privé `cvs` avec policies par utilisateur + URLs signées temporaires).
- **Export CSV** compatible Excel (UTF-8 BOM) depuis la liste filtrée.
- **Mode sombre (Dark Mode)** persistant dans `localStorage`.
- **Mode Démo (1 clic)** sur `/login` pour permettre aux recruteurs d’explorer l’application sans créer de compte.
- **Responsive** : interface pensée pour ordinateur et mobile.

## Stack technique

- **Frontend** : React 18, Vite, React Router v7, Redux Toolkit, Lucide Icons
- **Backend / BaaS** : Supabase (PostgreSQL, Auth, Row Level Security)
- **Déploiement** : Vercel (`vercel.json` inclus pour le routing SPA)

## Structure du projet

```text
├── supabase/
│   └── schema.sql                 # Schéma SQL + Policies RLS
├── vercel.json                    # Configuration SPA pour Vercel
├── .env.example                   # Exemple de variables d'environnement
└── src/
    ├── main.jsx                   # Point d'entrée (Redux Provider + AuthProvider)
    ├── App.jsx                    # Configuration des routes (React Router)
    ├── index.css                  # Design system & styles responsives
    ├── lib/
    │   └── supabaseClient.js      # Initialisation du client Supabase
    ├── constants/
    │   └── statuts.js             # Liste, couleurs et helpers des statuts
    ├── context/
    │   └── AuthContext.jsx        # Gestion de session Supabase Auth
    ├── store/
    │   ├── store.js               # Configuration du store Redux
    │   └── candidaturesSlice.js   # Thunks CRUD, filtres & sélecteurs mémoïsés
    ├── components/
    │   ├── ProtectedRoute.jsx     # Redirection vers /login si non connecté
    │   ├── Layout.jsx             # Sidebar responsive + zone principale
    │   ├── StatusBadge.jsx        # Badge de statut réutilisable
    │   ├── StatCard.jsx           # Carte KPI du dashboard
    │   ├── FilterBar.jsx          # Recherche + filtres par statut
    │   ├── CandidatureCard.jsx    # Carte candidature + changement rapide de statut
    │   └── CandidatureFormModal.jsx # Modale d'ajout
    └── pages/
        ├── LoginPage.jsx          # /login
        ├── DashboardPage.jsx      # /
        ├── CandidaturesPage.jsx   # /candidatures
        └── CandidatureDetailPage.jsx # /candidatures/:id
```

## Installation en local

### 1. Installer les dépendances

```bash
npm install
```

### 2. Configurer Supabase

1. Créez un projet gratuit sur [supabase.com](https://supabase.com).
2. Allez dans **SQL Editor** → **New query**.
3. Copiez-collez le contenu de `supabase/schema.sql` et cliquez sur **Run**.
4. *(Optionnel pour tester plus vite)* Dans **Authentication** → **Providers** → **Email**, vous pouvez désactiver temporairement **Confirm email**.
5. Copiez `.env.example` vers `.env` :
   ```bash
   cp .env.example .env
   ```
6. Remplacez les valeurs dans `.env` par celles de **Project Settings** → **API** (`Project URL` et `anon public key`).

### 3. Lancer l'application

```bash
npm run dev
```

## Déploiement sur Vercel

1. Poussez ce projet sur un dépôt **GitHub**.
2. Importez le dépôt sur [vercel.com](https://vercel.com).
3. Ajoutez les variables d'environnement dans **Settings → Environment Variables** :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Cliquez sur **Deploy**. Le fichier `vercel.json` gère automatiquement les routes React Router (`/login`, `/candidatures`, `/candidatures/:id`).
