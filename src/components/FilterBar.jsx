import { Search, X } from 'lucide-react';
import { STATUTS } from '../constants/statuts';
import { useLanguage } from '../context/LanguageContext';

export default function FilterBar({
  search,
  statut,
  onSearchChange,
  onStatutChange,
  onReset,
  totalCount,
  filteredCount,
}) {
  const { t, translateStatut } = useLanguage();
  const hasActiveFilter = search.trim() !== '' || statut !== 'Tous';

  return (
    <div className="card filter-bar">
      <div className="filter-top">
        <div className="search-box">
          <Search size={17} className="search-icon" aria-hidden="true" />
          <input
            type="text"
            className="search-input"
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={t('searchPlaceholder')}
          />
        </div>

        <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          {filteredCount} / {totalCount}
        </span>

        {hasActiveFilter && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
            <X size={15} />
            {t('resetFilters')}
          </button>
        )}
      </div>

      <div className="filter-pills" role="group" aria-label="Filtrer par statut">
        {['Tous', ...STATUTS].map((item) => (
          <button
            key={item}
            type="button"
            className={`filter-pill ${statut === item ? 'active' : ''}`}
            onClick={() => onStatutChange(item)}
          >
            {translateStatut(item)}
          </button>
        ))}
      </div>
    </div>
  );
}
