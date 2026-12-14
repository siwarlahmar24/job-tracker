import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Briefcase, AlertTriangle, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageSelector from '../components/LanguageSelector';

export default function LoginPage() {
  const { user, signIn, signUp, enterDemoMode, isConfigured } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error: signInError } = await signIn(email.trim(), password);
        if (signInError) {
          setError(
            signInError.message === 'Invalid login credentials'
              ? 'Email ou mot de passe incorrect.'
              : signInError.message
          );
          return;
        }
        navigate('/', { replace: true });
      } else {
        const { data, error: signUpError } = await signUp(email.trim(), password);
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        // Si la confirmation d'email est désactivée dans Supabase, l'utilisateur est connecté directement
        if (data?.session) {
          navigate('/', { replace: true });
        } else {
          setMessage(
            'Compte créé ! Vérifiez votre boîte email pour confirmer votre inscription, puis connectez-vous.'
          );
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', top: 16, right: 16 }}>
          <LanguageSelector compact />
        </div>

        <div className="auth-brand">
          <div className="brand-icon" aria-hidden="true">
            <Briefcase size={20} />
          </div>
          <div>
            <div className="brand-title" style={{ fontSize: '1.2rem' }}>
              Job Tracker
            </div>
          </div>
        </div>

        <h1 className="auth-title">
          {mode === 'login' ? t('loginWelcome') : t('loginCreateTitle')}
        </h1>
        <p className="auth-subtitle">
          {mode === 'login' ? t('loginSubtitle') : t('signupSubtitle')}
        </p>

        {!isConfigured && (
          <div className="alert alert-warning" style={{ marginBottom: 16 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Configuration Supabase requise :</strong> copiez{' '}
              <code>.env.example</code> vers <code>.env</code> et ajoutez vos
              clés <code>VITE_SUPABASE_URL</code> et{' '}
              <code>VITE_SUPABASE_ANON_KEY</code>.
            </div>
          </div>
        )}

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
              setMessage('');
            }}
          >
            {t('tabLogin')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setMode('signup');
              setError('');
              setMessage('');
            }}
          >
            {t('tabSignup')}
          </button>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        {message && (
          <div className="alert alert-success" style={{ marginBottom: 16 }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label htmlFor="auth-email" className="form-label">
              {t('emailLabel')}
            </label>
            <input
              id="auth-email"
              type="email"
              className="form-input"
              placeholder="vous@exemple.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password" className="form-label">
              {t('passwordLabel')}
            </label>
            <input
              id="auth-password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || !isConfigured}
          >
            {submitting
              ? '...'
              : mode === 'login'
              ? t('btnSignIn')
              : t('btnSignUp')}
          </button>
        </form>

        <div className="auth-divider">{t('orDivider')}</div>

        <button
          type="button"
          className="btn btn-secondary btn-block"
          onClick={() => {
            enterDemoMode();
            navigate('/', { replace: true });
          }}
        >
          <Sparkles size={16} />
          {t('tryDemo')}
        </button>
      </div>
    </div>
  );
}
