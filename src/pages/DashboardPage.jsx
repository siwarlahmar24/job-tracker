import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plus,
  Send,
  CalendarClock,
  Trophy,
  XCircle,
  ArrowRight,
  Briefcase,
  Clock,
  Target,
} from 'lucide-react';
import {
  addCandidature,
  selectAllCandidatures,
  selectCandidatureStats,
  selectFollowUpCandidatures,
  selectLoading,
  selectError,
} from '../store/candidaturesSlice';
import { selectProfile } from '../store/profileSlice';
import { useLanguage } from '../context/LanguageContext';
import { STATUTS, getStatutConfig, formatDateFr } from '../constants/statuts';
import { getDaysSince } from '../utils/helpers';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import CandidatureFormModal from '../components/CandidatureFormModal';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { t, translateStatut } = useLanguage();
  const items = useSelector(selectAllCandidatures);
  const stats = useSelector(selectCandidatureStats);
  const followUps = useSelector(selectFollowUpCandidatures);
  const profile = useSelector(selectProfile);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const [modalOpen, setModalOpen] = useState(false);

  const recentItems = items.slice(0, 5);
  const sentThisWeek = items.filter((item) => getDaysSince(item.date) < 7).length;
  const weeklyGoal = Math.max(1, Number(profile?.weekly_goal) || 5);
  const goalPct = Math.min(100, Math.round((sentThisWeek / weeklyGoal) * 100));

  const handleAdd = async (formData) => {
    const result = await dispatch(addCandidature(formData));
    if (addCandidature.rejected.match(result)) {
      throw new Error(result.payload || 'Erreur lors de l’ajout.');
    }
  };

  const countByStatut = {
    'À postuler': stats.aPostuler,
    Envoyé: stats.envoye,
    Entretien: stats.entretien,
    Offre: stats.offre,
    Refus: stats.refus,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('dashboardTitle')}</h1>
          <p className="page-subtitle">
            {t('dashboardSubtitle')} ({stats.total}).
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModalOpen(true)}
        >
          <Plus size={18} />
          {t('addCandidature')}
        </button>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 20 }}>
          {error}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="spinner-center">
          <div className="spinner" />
          <span>Chargement de vos statistiques...</span>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label={t('statSent')}
              value={stats.envoye}
              helper={`${stats.total} ${t('totalLabel')}`}
              icon={Send}
              color="#2563eb"
              bg="#eff6ff"
            />
            <StatCard
              label={t('statInterviews')}
              value={stats.entretien}
              helper={`${t('responseRate')} : ${stats.tauxReponse}%`}
              icon={CalendarClock}
              color="#d97706"
              bg="#fffbeb"
            />
            <StatCard
              label={t('statOffers')}
              value={stats.offre}
              helper={stats.offre > 0 ? t('congratsLabel') : t('keepGoingLabel')}
              icon={Trophy}
              color="#059669"
              bg="#ecfdf5"
            />
            <StatCard
              label={t('statRejected')}
              value={stats.refus}
              helper={`${stats.aPostuler} ${t('toApplyLabel')}`}
              icon={XCircle}
              color="#dc2626"
              bg="#fef2f2"
            />
          </div>

          <section className="card goal-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                <Target size={18} style={{ color: 'var(--primary)' }} />
                {t('weeklyGoalTitle')} : {sentThisWeek} / {weeklyGoal}
              </div>
              <Link to="/profil" className="btn btn-ghost btn-sm">
                {t('editGoal')}
              </Link>
            </div>
            <div className="progress-track" style={{ height: 10 }}>
              <div
                className="progress-fill"
                style={{
                  width: `${goalPct}%`,
                  backgroundColor: goalPct >= 100 ? 'var(--success)' : 'var(--primary)',
                }}
              />
            </div>
          </section>

          {followUps.length > 0 && (
            <section className="card followup-banner">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--warning)' }}>
                <Clock size={18} />
                <span>
                  {followUps.length} candidature{followUps.length > 1 ? 's' : ''} à relancer
                  (envoyée{followUps.length > 1 ? 's' : ''} depuis plus de 7 jours)
                </span>
              </div>
              <div className="followup-list">
                {followUps.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    to={`/candidatures/${item.id}`}
                    className="followup-item"
                  >
                    <span>
                      <strong>{item.entreprise}</strong> — {item.poste}
                    </span>
                    <span className="followup-pill">
                      {getDaysSince(item.date)} jours
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="dashboard-grid">
            <section className="card section-card">
              <div className="section-header">
                <h2 className="section-title">{t('recentTitle')}</h2>
                <Link to="/candidatures" className="btn btn-ghost btn-sm">
                  {t('seeAll')}
                  <ArrowRight size={14} />
                </Link>
              </div>

              {recentItems.length === 0 ? (
                <div className="empty-state" style={{ padding: '28px 16px' }}>
                  <div className="empty-icon">
                    <Briefcase size={24} />
                  </div>
                  <h3 className="empty-title">{t('emptyDashboardTitle')}</h3>
                  <p className="empty-desc">
                    {t('emptyDashboardDesc')}
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setModalOpen(true)}
                  >
                    <Plus size={16} />
                    {t('addCandidature')}
                  </button>
                </div>
              ) : (
                <div className="recent-list">
                  {recentItems.map((item) => (
                    <Link
                      key={item.id}
                      to={`/candidatures/${item.id}`}
                      className="recent-item"
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="recent-title">{item.entreprise}</div>
                        <div className="recent-sub">
                          {item.poste} · {formatDateFr(item.date)}
                        </div>
                      </div>
                      <StatusBadge statut={item.statut} />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="card section-card">
              <div className="section-header">
                <h2 className="section-title">{t('breakdownTitle')}</h2>
              </div>

              {STATUTS.map((statut) => {
                const count = countByStatut[statut] || 0;
                const pct =
                  stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                const cfg = getStatutConfig(statut);

                return (
                  <div key={statut} className="pipeline-row">
                    <div className="pipeline-meta">
                      <span>{translateStatut(statut)}</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: cfg.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        </>
      )}

      <CandidatureFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAdd}
      />
    </div>
  );
}
