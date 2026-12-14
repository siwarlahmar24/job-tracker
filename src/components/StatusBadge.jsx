import { getStatutConfig } from '../constants/statuts';
import { useLanguage } from '../context/LanguageContext';

export default function StatusBadge({ statut }) {
  const config = getStatutConfig(statut);
  const { translateStatut } = useLanguage();

  return (
    <span
      className="status-badge"
      style={{
        color: config.color,
        backgroundColor: config.bg,
        borderColor: config.border,
      }}
    >
      <span
        className="status-dot"
        style={{ backgroundColor: config.color }}
        aria-hidden="true"
      />
      {translateStatut(statut)}
    </span>
  );
}
