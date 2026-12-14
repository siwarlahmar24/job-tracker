import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Save,
  Upload,
  FileText,
  Trash2,
  Eye,
  Copy,
  Check,
  CheckCircle2,
  Bell,
  Target,
  Camera,
} from 'lucide-react';
import {
  selectProfile,
  selectProfileError,
  saveProfile,
} from '../store/profileSlice';
import { getCvSignedUrl } from '../store/candidaturesSlice';
import { useAuth } from '../context/AuthContext';

const MAX_CV_SIZE = 5 * 1024 * 1024; // 5 Mo

export default function ProfilPage() {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const profile = useSelector(selectProfile);
  const storeError = useSelector(selectProfileError);
  const fileInputRef = useRef(null);
  const avatarInputRef = useRef(null);

  const [form, setForm] = useState({
    full_name: '',
    portfolio_url: '',
    linkedin_url: '',
    github_url: '',
    weekly_goal: 5,
    email_reminders: true,
  });
  const [newCvFile, setNewCvFile] = useState(null);
  const [removeExistingCv, setRemoveExistingCv] = useState(false);
  const [newAvatarFile, setNewAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [removeExistingAvatar, setRemoveExistingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openingCv, setOpeningCv] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    setForm({
      full_name: profile.full_name || '',
      portfolio_url: profile.portfolio_url || '',
      linkedin_url: profile.linkedin_url || '',
      github_url: profile.github_url || '',
      weekly_goal: profile.weekly_goal || 5,
      email_reminders: profile.email_reminders ?? true,
    });
    setNewCvFile(null);
    setRemoveExistingCv(false);
    setNewAvatarFile(null);
    setAvatarPreview(profile.avatar_url || null);
    setRemoveExistingAvatar(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (avatarInputRef.current) avatarInputRef.current.value = '';
  }, [profile]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setSavedMsg('');
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner une image (PNG, JPG, WEBP).');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('La photo de profil ne doit pas dépasser 2 Mo.');
      e.target.value = '';
      return;
    }
    setError('');
    setSavedMsg('');
    setNewAvatarFile(file);
    setRemoveExistingAvatar(false);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleCvChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('Veuillez sélectionner un fichier PDF uniquement.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_CV_SIZE) {
      setError('Le fichier CV ne doit pas dépasser 5 Mo.');
      e.target.value = '';
      return;
    }
    setError('');
    setSavedMsg('');
    setNewCvFile(file);
    setRemoveExistingCv(false);
  };

  const handleOpenCv = async () => {
    if (!profile.default_cv_path) return;
    setOpeningCv(true);
    setError('');
    try {
      const url = await getCvSignedUrl(profile.default_cv_path);
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message);
    } finally {
      setOpeningCv(false);
    }
  };

  const handleCopy = async (key, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // Fallback silencieux si clipboard indisponible
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setSaving(true);

    try {
      const result = await dispatch(
        saveProfile({
          fields: form,
          cvFile: newCvFile,
          removeExistingCv,
          oldCvPath: profile.default_cv_path,
          avatarFile: newAvatarFile,
          removeExistingAvatar,
          oldAvatarPath: profile.avatar_path,
        })
      );
      if (saveProfile.rejected.match(result)) {
        setError(result.payload || 'Erreur lors de la sauvegarde du profil.');
      } else {
        setSavedMsg(
          'Profil enregistré ! Votre CV et votre portfolio seront pré-sélectionnés par défaut lors de vos prochaines candidatures.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const displayedCvName = newCvFile
    ? newCvFile.name
    : removeExistingCv
    ? null
    : profile.default_cv_name;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mon profil</h1>
          <p className="page-subtitle">
            Configurez votre CV par défaut, vos liens pro et votre objectif
            hebdomadaire.
          </p>
        </div>
      </div>

      {(error || storeError) && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          {error || storeError}
        </div>
      )}

      {savedMsg && (
        <div className="alert alert-success" style={{ marginBottom: 16 }}>
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{savedMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card detail-card">
        {/* Photo de profil */}
        <div className="avatar-upload-section">
          <div className="profile-avatar-lg">
            {avatarPreview ? (
              <img src={avatarPreview} alt="Photo de profil" />
            ) : (
              <span>
                {(form.full_name || user?.email || 'U').charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
              Photo de profil
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              PNG, JPG ou WEBP — max 2 Mo
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              <label
                htmlFor="avatar-upload"
                className="btn btn-secondary btn-sm"
                style={{ cursor: 'pointer' }}
              >
                <Camera size={15} />
                {avatarPreview ? 'Changer la photo' : 'Importer une photo'}
              </label>
              <input
                ref={avatarInputRef}
                id="avatar-upload"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                style={{ display: 'none' }}
              />
              {avatarPreview && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setNewAvatarFile(null);
                    setAvatarPreview(null);
                    setRemoveExistingAvatar(true);
                    if (avatarInputRef.current) avatarInputRef.current.value = '';
                    setSavedMsg('');
                  }}
                >
                  <Trash2 size={15} />
                  Supprimer
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="profile-name" className="form-label">
              Nom complet
            </label>
            <input
              id="profile-name"
              name="full_name"
              type="text"
              className="form-input"
              placeholder="Ex: Siwar Lahmar"
              value={form.full_name}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email du compte</label>
            <input
              type="email"
              className="form-input"
              value={user?.email || ''}
              disabled
              style={{ opacity: 0.75 }}
            />
          </div>

          {/* CV par défaut */}
          <div className="form-group full">
            <label htmlFor="default-cv-upload" className="form-label">
              CV par défaut (PDF, max 5 Mo — pré-sélectionné à chaque ajout)
            </label>
            <div className="cv-upload-box">
              <div className="cv-file-info">
                <FileText size={18} style={{ flexShrink: 0 }} />
                <span className="cv-file-name">
                  {displayedCvName || 'Aucun CV par défaut enregistré'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {profile.default_cv_path && !newCvFile && !removeExistingCv && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleOpenCv}
                    disabled={openingCv}
                  >
                    <Eye size={15} />
                    {openingCv ? 'Ouverture...' : 'Voir'}
                  </button>
                )}
                {displayedCvName && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setNewCvFile(null);
                      setRemoveExistingCv(true);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                      setSavedMsg('');
                    }}
                  >
                    <Trash2 size={15} />
                    Retirer
                  </button>
                )}
                <label
                  htmlFor="default-cv-upload"
                  className="btn btn-secondary btn-sm"
                  style={{ cursor: 'pointer' }}
                >
                  <Upload size={15} />
                  {displayedCvName ? 'Remplacer' : 'Importer un PDF'}
                </label>
                <input
                  ref={fileInputRef}
                  id="default-cv-upload"
                  type="file"
                  accept="application/pdf"
                  onChange={handleCvChange}
                  style={{ display: 'none' }}
                />
              </div>
            </div>
          </div>

          {/* Portfolio */}
          <div className="form-group full">
            <label htmlFor="portfolio_url" className="form-label">
              Lien Portfolio (pré-rempli par défaut sur vos candidatures)
            </label>
            <div className="input-with-copy">
              <input
                id="portfolio_url"
                name="portfolio_url"
                type="url"
                className="form-input"
                placeholder="https://mon-portfolio.vercel.app"
                value={form.portfolio_url}
                onChange={handleChange}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleCopy('portfolio', form.portfolio_url)}
                disabled={!form.portfolio_url}
                title="Copier le lien"
              >
                {copiedKey === 'portfolio' ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
          </div>

          {/* LinkedIn */}
          <div className="form-group">
            <label htmlFor="linkedin_url" className="form-label">
              LinkedIn
            </label>
            <div className="input-with-copy">
              <input
                id="linkedin_url"
                name="linkedin_url"
                type="url"
                className="form-input"
                placeholder="https://linkedin.com/in/..."
                value={form.linkedin_url}
                onChange={handleChange}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleCopy('linkedin', form.linkedin_url)}
                disabled={!form.linkedin_url}
                title="Copier le lien"
              >
                {copiedKey === 'linkedin' ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
          </div>

          {/* GitHub */}
          <div className="form-group">
            <label htmlFor="github_url" className="form-label">
              GitHub
            </label>
            <div className="input-with-copy">
              <input
                id="github_url"
                name="github_url"
                type="url"
                className="form-input"
                placeholder="https://github.com/..."
                value={form.github_url}
                onChange={handleChange}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleCopy('github', form.github_url)}
                disabled={!form.github_url}
                title="Copier le lien"
              >
                {copiedKey === 'github' ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
          </div>

          {/* Objectif hebdomadaire */}
          <div className="form-group">
            <label htmlFor="weekly_goal" className="form-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Target size={15} />
              Objectif hebdomadaire (candidatures / semaine)
            </label>
            <input
              id="weekly_goal"
              name="weekly_goal"
              type="number"
              min="1"
              max="100"
              className="form-input"
              value={form.weekly_goal}
              onChange={handleChange}
            />
          </div>

          {/* Notifications Email */}
          <div className="form-group" style={{ justifyContent: 'center' }}>
            <label className="checkbox-card" htmlFor="email_reminders">
              <input
                id="email_reminders"
                name="email_reminders"
                type="checkbox"
                checked={form.email_reminders}
                onChange={handleChange}
              />
              <span>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Bell size={14} /> Rappels par email
                </strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Recevoir une alerte la veille d’un entretien et pour les relances J+7.
                </div>
              </span>
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} />
            {saving ? 'Enregistrement...' : 'Enregistrer le profil'}
          </button>
        </div>
      </form>
    </div>
  );
}
