import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { X, Upload, FileText, Trash2 } from 'lucide-react';
import { STATUTS } from '../constants/statuts';
import { selectProfile } from '../store/profileSlice';

const MAX_CV_SIZE = 5 * 1024 * 1024; // 5 Mo

const getInitialForm = (profile) => ({
  entreprise: '',
  poste: '',
  lien: '',
  portfolio_url: profile?.portfolio_url || '',
  statut: 'Envoyé',
  date: new Date().toISOString().split('T')[0],
  date_entretien: '',
  notes: '',
});

export default function CandidatureFormModal({ isOpen, onClose, onSubmit }) {
  const profile = useSelector(selectProfile);
  const [form, setForm] = useState(() => getInitialForm(profile));
  const [cvFile, setCvFile] = useState(null);
  const [useDefaultCv, setUseDefaultCv] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setForm(getInitialForm(profile));
      setCvFile(null);
      setUseDefaultCv(Boolean(profile?.default_cv_name));
      setError('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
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
    setCvFile(file);
    setUseDefaultCv(false);
  };

  const handleRemoveFile = () => {
    setCvFile(null);
    setUseDefaultCv(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.entreprise.trim() || !form.poste.trim()) {
      setError('Veuillez renseigner au moins l’entreprise et le poste.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        cvFile,
        defaultCvPath: useDefaultCv ? profile?.default_cv_path : null,
        defaultCvName: useDefaultCv ? profile?.default_cv_name : null,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Impossible d’enregistrer la candidature.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayedCvName = cvFile
    ? cvFile.name
    : useDefaultCv
    ? `${profile.default_cv_name} (par défaut)`
    : null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-add-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="modal-add-title" className="modal-title">
            Ajouter une candidature
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error" style={{ marginBottom: 16 }}>
                {error}
              </div>
            )}

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="entreprise" className="form-label">
                  Entreprise *
                </label>
                <input
                  id="entreprise"
                  name="entreprise"
                  type="text"
                  className="form-input"
                  placeholder="Ex: Vermeg, Sofrecom..."
                  value={form.entreprise}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="poste" className="form-label">
                  Poste *
                </label>
                <input
                  id="poste"
                  name="poste"
                  type="text"
                  className="form-input"
                  placeholder="Ex: Développeur React Junior"
                  value={form.poste}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="statut" className="form-label">
                  Statut
                </label>
                <select
                  id="statut"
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
                <label htmlFor="date" className="form-label">
                  Date de candidature
                </label>
                <input
                  id="date"
                  name="date"
                  type="date"
                  className="form-input"
                  value={form.date}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="date_entretien" className="form-label">
                  Date d’entretien (Calendrier)
                </label>
                <input
                  id="date_entretien"
                  name="date_entretien"
                  type="date"
                  className="form-input"
                  value={form.date_entretien}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="portfolio_url_modal" className="form-label">
                  Portfolio envoyé
                </label>
                <input
                  id="portfolio_url_modal"
                  name="portfolio_url"
                  type="url"
                  className="form-input"
                  placeholder="https://mon-portfolio.vercel.app"
                  value={form.portfolio_url}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group full">
                <label htmlFor="lien" className="form-label">
                  Lien de l’offre
                </label>
                <input
                  id="lien"
                  name="lien"
                  type="url"
                  className="form-input"
                  placeholder="https://linkedin.com/jobs/..."
                  value={form.lien}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group full">
                <label htmlFor="cv-upload" className="form-label">
                  CV envoyé (PDF, optionnel — max 5 Mo)
                </label>
                <div className="cv-upload-box">
                  <div className="cv-file-info">
                    <FileText size={18} style={{ flexShrink: 0 }} />
                    <span className="cv-file-name">
                      {displayedCvName || 'Aucun fichier sélectionné'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {displayedCvName && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={handleRemoveFile}
                        aria-label="Retirer le fichier"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                    <label
                      htmlFor="cv-upload"
                      className="btn btn-secondary btn-sm"
                      style={{ cursor: 'pointer' }}
                    >
                      <Upload size={15} />
                      {displayedCvName ? 'Changer' : 'Choisir un PDF'}
                    </label>
                    <input
                      ref={fileInputRef}
                      id="cv-upload"
                      type="file"
                      accept="application/pdf"
                      onChange={handleFileChange}
                      style={{ display: 'none' }}
                    />
                  </div>
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="notes" className="form-label">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  className="form-textarea"
                  placeholder="Nom du recruteur, salaire souhaité, retour d'entretien..."
                  value={form.notes}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
