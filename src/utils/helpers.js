// Utilitaires pour l'export CSV et les rappels de relance

export function exportCandidaturesToCSV(candidatures) {
  const headers = ['Entreprise', 'Poste', 'Statut', 'Date', 'Lien', 'CV', 'Notes'];

  const escapeCell = (value) => {
    const str = value == null ? '' : String(value);
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const rows = candidatures.map((c) => [
    escapeCell(c.entreprise),
    escapeCell(c.poste),
    escapeCell(c.statut),
    escapeCell(c.date),
    escapeCell(c.lien || ''),
    escapeCell(c.cv_name || ''),
    escapeCell(c.notes || ''),
  ]);

  // BOM UTF-8 (\uFEFF) pour que Excel affiche bien les accents français
  const csvContent =
    '\uFEFF' + [headers.map(escapeCell).join(';'), ...rows.map((r) => r.join(';'))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().split('T')[0];

  link.href = url;
  link.setAttribute('download', `candidatures_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getDaysSince(dateStr) {
  if (!dateStr) return 0;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return 0;
  const now = new Date();
  const diffMs = now.getTime() - target.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function needsFollowUp(candidature, thresholdDays = 7) {
  return (
    candidature?.statut === 'Envoyé' &&
    getDaysSince(candidature.date) >= thresholdDays
  );
}
