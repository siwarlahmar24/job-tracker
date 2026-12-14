export const STATUTS = [
  'À postuler',
  'Envoyé',
  'Entretien',
  'Offre',
  'Refus',
];

export const STATUT_CONFIG = {
  'À postuler': {
    label: 'À postuler',
    color: '#64748b',
    bg: '#f1f5f9',
    border: '#cbd5e1',
  },
  Envoyé: {
    label: 'Envoyé',
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
  },
  Entretien: {
    label: 'Entretien',
    color: '#d97706',
    bg: '#fffbeb',
    border: '#fde68a',
  },
  Offre: {
    label: 'Offre',
    color: '#059669',
    bg: '#ecfdf5',
    border: '#a7f3d0',
  },
  Refus: {
    label: 'Refus',
    color: '#dc2626',
    bg: '#fef2f2',
    border: '#fecaca',
  },
};

export function getStatutConfig(statut) {
  return STATUT_CONFIG[statut] || STATUT_CONFIG['À postuler'];
}

export function formatDateFr(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
