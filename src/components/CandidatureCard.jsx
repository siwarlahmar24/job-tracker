import { Link } from 'react-router-dom';
import {
  Calendar,
  ExternalLink,
  ArrowRight,
  Clock,
  FileText,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { STATUTS, formatDateFr } from '../constants/statuts';
import { getDaysSince, needsFollowUp } from '../utils/helpers';
import { useLanguage } from '../context/LanguageContext';

export default function CandidatureCard({ candidature, onStatusChange }) {
  const { t, translateStatut } = useLanguage();
  const initial = candidature.entreprise?.charAt(0).toUpperCase() || '?';
  const showFollowUp = needsFollowUp(candidature, 7);
  const days = showFollowUp ? getDaysSince(candidature.date) : 0;

  return (
    <article className="card candidature-card">
      <div className="cc-header">
        <div className="cc-company-wrap">
          <div className="cc-avatar" aria-hidden="true">
            {initial}
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 className="cc-company">{candidature.entreprise}</h3>
            <p className="cc-poste">{candidature.poste}</p>
          </div>
        </div>
        <StatusBadge statut={candidature.statut} />
      </div>

      <div className="cc-meta">
        <span className="cc-meta-item">
          <Calendar size={14} />
          {formatDateFr(candidature.date)}
        </span>

        {showFollowUp && (
          <span className="followup-pill" title="Envoyée depuis plus de 7 jours">
            <Clock size={12} />
            {t('toFollowUp')} ({days}{t('daysAgo')})
          </span>
        )}

        {candidature.cv_name && (
          <span className="cv-pill" title={candidature.cv_name}>
            <FileText size={12} />
            {candidature.cv_name}
          </span>
        )}

        {candidature.lien && (
          <a
            href={candidature.lien}
            target="_blank"
            rel="noopener noreferrer"
            className="cc-meta-item cc-link"
          >
            <ExternalLink size={14} />
            {t('viewOffer')}
          </a>
        )}
      </div>

      {candidature.notes && <p className="cc-notes">{candidature.notes}</p>}

      <div className="cc-footer">
        <select
          className="status-select-compact"
          value={candidature.statut}
          onChange={(e) => onStatusChange(candidature.id, e.target.value)}
          aria-label={`Changer le statut pour ${candidature.entreprise}`}
        >
          {STATUTS.map((s) => (
            <option key={s} value={s}>
              {translateStatut(s)}
            </option>
          ))}
        </select>

        <Link
          to={`/candidatures/${candidature.id}`}
          className="btn btn-secondary btn-sm"
        >
          {t('details')}
          <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
}
