import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Inbox, Download } from 'lucide-react';
import {
  addCandidature,
  updateCandidature,
  setSearchFilter,
  setStatutFilter,
  resetFilters,
  selectAllCandidatures,
  selectFilteredCandidatures,
  selectFilters,
  selectLoading,
  selectError,
} from '../store/candidaturesSlice';
import { exportCandidaturesToCSV } from '../utils/helpers';
import { useLanguage } from '../context/LanguageContext';
import FilterBar from '../components/FilterBar';
import CandidatureCard from '../components/CandidatureCard';
import CandidatureFormModal from '../components/CandidatureFormModal';

export default function CandidaturesPage() {
  const dispatch = useDispatch();
  const { t } = useLanguage();
  const allItems = useSelector(selectAllCandidatures);
  const filteredItems = useSelector(selectFilteredCandidatures);
  const filters = useSelector(selectFilters);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const [modalOpen, setModalOpen] = useState(false);

  const handleAdd = async (formData) => {
    const result = await dispatch(addCandidature(formData));
    if (addCandidature.rejected.match(result)) {
      throw new Error(result.payload || 'Erreur lors de l’ajout.');
    }
  };

  const handleStatusChange = (id, newStatut) => {
    dispatch(updateCandidature({ id, changes: { statut: newStatut } }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('candidaturesTitle')}</h1>
          <p className="page-subtitle">{t('candidaturesSubtitle')}</p>
        </div>

        <div className="header-actions">
          {allItems.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => exportCandidaturesToCSV(filteredItems)}
            >
              <Download size={16} />
              {t('exportCsv')}
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={18} />
            {t('addCandidature')}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 20 }}>
          {error}
        </div>
      )}

      <FilterBar
        search={filters.search}
        statut={filters.statut}
        onSearchChange={(val) => dispatch(setSearchFilter(val))}
        onStatutChange={(val) => dispatch(setStatutFilter(val))}
        onReset={() => dispatch(resetFilters())}
        totalCount={allItems.length}
        filteredCount={filteredItems.length}
      />

      {loading && allItems.length === 0 ? (
        <div className="spinner-center">
          <div className="spinner" />
          <span>Chargement de vos candidatures...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Inbox size={26} />
          </div>
          <h2 className="empty-title">
            {allItems.length === 0
              ? t('emptyListTitle')
              : t('emptyFilterTitle')}
          </h2>
          <p className="empty-desc">
            {allItems.length === 0
              ? t('emptyListDesc')
              : t('emptyFilterDesc')}
          </p>
          {allItems.length === 0 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setModalOpen(true)}
            >
              <Plus size={18} />
              {t('addCandidature')}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => dispatch(resetFilters())}
            >
              {t('resetFilters')}
            </button>
          )}
        </div>
      ) : (
        <div className="candidatures-grid">
          {filteredItems.map((candidature) => (
            <CandidatureCard
              key={candidature.id}
              candidature={candidature}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}

      <CandidatureFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAdd}
      />
    </div>
  );
}
