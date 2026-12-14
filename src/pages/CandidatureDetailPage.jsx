import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  ExternalLink,
  Save,
  Trash2,
  CheckCircle2,
  FileText,
  Upload,
  Eye,
} from 'lucide-react';
import {
  updateCandidature,
  deleteCandidature,
  getCvSignedUrl,
  selectAllCandidatures,
  selectHasLoaded,
  selectLoading,
} from '../store/candidaturesSlice';
import { STATUTS } from '../constants/statuts';
import StatusBadge from '../components/StatusBadge';

const MAX_CV_SIZE = 5 * 1024 * 1024; // 5 Mo

export default function CandidatureDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);

  const items = useSelector(selectAllCandidatures);
  const hasLoaded = useSelector(selectHasLoaded);
  const loading = useSelector(selectLoading);

  const candidature = items.find((c) => c.id === id);

  const [form, setForm] = useState({
    entreprise: '',
    poste: '',
    lien: '',
    portfolio_url: '',
    statut: 'Envoyé',
    date: '',
    date_entretien: '',
    notes: '',
  });
  const [newCvFile, setNewCvFile] = useState(null);
  const [removeExistingCv, setRemoveExistingCv] = useState(false);
  const [openingCv, setOpeningCv] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (candidature) {
      setForm({
        entreprise: candidature.entreprise || '',
        poste: candidature.poste || '',
        lien: candidature.lien || '',
        portfolio_url: candidature.portfolio_url || '',
        statut: candidature.statut || 'Envoyé',
        date: candidature.date || '',
        date_entretien: candidature.date_entretien || '',
        notes: candidature.notes || '',
      });
      setNewCvFile(null);
      setRemoveExistingCv(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [candidature]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setSavedMsg('');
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
    if (!candidature?.cv_path) return;
    setOpeningCv(true);
    setError('');
    try {
      const signedUrl = await getCvSignedUrl(candidature.cv_path);
      if (signedUrl) window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message);
    } finally {
      setOpeningCv(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');

    if (!form.entreprise.trim() || !form.poste.trim()) {
      setError('L’entreprise et le poste sont obligatoires.');
      return;
    }

    setSaving(true);
    try {
      const result = await dispatch(
        updateCandidature({
          id,
          changes: form,
          cvFile: newCvFile,
          removeExistingCv,
          oldCvPath: candidature.cv_path,
        })
      );
      if (updateCandidature.rejected.match(result)) {
        setError(result.payload || 'Erreur lors de la sauvegarde.');
      } else {
        setSavedMsg('Modifications enregistrées avec succès.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer la candidature chez "${candidature.entreprise}" ?`
    );
    if (!confirmed) return;

    setDeleting(true);
    const result = await dispatch(
      deleteCandidature({ id, cvPath: candidature.cv_path })
    );
    if (deleteCandidature.fulfilled.match(result)) {
      navigate('/candidatures', { replace: true });
    } else {
      setError(result.payload || 'Erreur lors de la suppression.');
      setDeleting(false);
    }
  };

  if (loading && !hasLoaded) {
    return (
      <div className="spinner-center">
        <div className="spinner" />
        <span>Chargement de la candidature...</span>
      </div>
    );
  }

  if (hasLoaded && !candidature) {
    return (
      <div className="card empty-state">
        <h2 className="empty-title">Candidature introuvable</h2>
        <p className="empty-desc">
          Cette candidature a peut-être été supprimée ou n’existe pas.
        </p>
        <Link to="/candidatures" className="btn btn-primary">
          <ArrowLeft size={16} />
          Retour aux candidatures
        </Link>
      </div>
    );
  }

  if (!candidature) return null;

  const displayedCvName = newCvFile
    ? newCvFile.name
    : removeExistingCv
    ? null
    : candidature.cv_name;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to="/candidatures" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} />
          Retour à la liste
        </Link>
      </div>

      <div className="card detail-card">
        <div className="detail-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 className="page-title">{candidature.entreprise}</h1>
              <StatusBadge statut={form.statut} />
            </div>
            <p className="page-subtitle" style={{ marginTop: 6 }}>
              {candidature.poste}
            </p>
          </div>

          <div className="detail-actions">
            {form.lien && (
              <a
                href={form.lien}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink size={15} />
                Ouvrir l’offre
              </a>
            )}
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleDelete}
              disabled={deleting}
            >
              <Trash2 size={15} />
              {deleting ? 'Suppression...' : 'Supprimer'}
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        {savedMsg && (
          <div className="alert alert-success" style={{ marginBottom: 16 }}>
            <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="detail-entreprise" className="form-label">
                Entreprise *
              </label>
              <input
                id="detail-entreprise"
                name="entreprise"
                type="text"
                className="form-input"
                value={form.entreprise}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="detail-poste" className="form-label">
                Poste *
              </label>
              <input
                id="detail-poste"
                name="poste"
                type="text"
                className="form-input"
                value={form.poste}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="detail-statut" className="form-label">
                Statut
              </label>
              <select
                id="detail-statut"
                name="statut"
                className="form-select"
                value={form.statut}
                onChange={handleChange}
              >
                {STATUTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="detail-date" className="form-label">
                Date de candidature
              </label>
              <input
                id="detail-date"
                name="date"
                type="date"
                className="form-input"
                value={form.date}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="detail-date-entretien" className="form-label">
                Date d’entretien (Calendrier)
              </label>
              <input
                id="detail-date-entretien"
                name="date_entretien"
                type="date"
                className="form-input"
                value={form.date_entretien}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="detail-portfolio" className="form-label">
                Lien Portfolio envoyé
              </label>
              <input
                id="detail-portfolio"
                name="portfolio_url"
                type="url"
                className="form-input"
                placeholder="https://mon-portfolio.vercel.app"
                value={form.portfolio_url}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full">
              <label htmlFor="detail-lien" className="form-label">
                Lien de l’offre
              </label>
              <input
                id="detail-lien"
                name="lien"
                type="url"
                className="form-input"
                placeholder="https://..."
                value={form.lien}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full">
              <label htmlFor="detail-cv" className="form-label">
                CV associé (PDF, max 5 Mo)
              </label>
              <div className="cv-upload-box">
                <div className="cv-file-info">
                  <FileText size={18} style={{ flexShrink: 0 }} />
                  <span className="cv-file-name">
                    {displayedCvName || 'Aucun CV attaché'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {candidature.cv_path && !newCvFile && !removeExistingCv && (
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
                    htmlFor="detail-cv"
                    className="btn btn-secondary btn-sm"
                    style={{ cursor: 'pointer' }}
                  >
                    <Upload size={15} />
                    {displayedCvName ? 'Remplacer' : 'Ajouter un PDF'}
                  </label>
                  <input
                    ref={fileInputRef}
                    id="detail-cv"
                    type="file"
                    accept="application/pdf"
                    onChange={handleCvChange}
                    style={{ display: 'none' }}
                  />
                </div>
              </div>
            </div>

            <div className="form-group full">
              <label htmlFor="detail-notes" className="form-label">
                Notes (recruteur, salaire, retours...)
              </label>
              <textarea
                id="detail-notes"
                name="notes"
                className="form-textarea"
                style={{ minHeight: 140 }}
                value={form.notes}
                onChange={handleChange}
                placeholder="Ajoutez vos notes ici..."
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
