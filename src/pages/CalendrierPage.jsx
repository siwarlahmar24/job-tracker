import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ChevronLeft,
  ChevronRight,
  CalendarPlus,
  Clock,
  Calendar as CalendarIcon,
  Plus,
  Trash2,
  X,
  GripVertical,
} from 'lucide-react';
import {
  selectAllCandidatures,
  updateCandidature,
} from '../store/candidaturesSlice';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { formatDateFr } from '../constants/statuts';

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

const EVENT_TYPE_OPTIONS = [
  { value: 'rdv', label: 'RDV / Call' },
  { value: 'entretien', label: 'Entretien' },
  { value: 'relance', label: 'Relance' },
  { value: 'deadline', label: 'Échéance' },
];

function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToYMD(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days);
  return toYMD(d);
}

function diffDaysYMD(startStr, endStr) {
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 0;
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
}

function buildGoogleCalendarUrl(event) {
  const cleanStart = event.start_date.replace(/-/g, '');
  const nextEnd =
    addDaysToYMD(event.end_date || event.start_date, 1)?.replace(/-/g, '') ||
    cleanStart;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${cleanStart}/${nextEnd}`,
    details: event.notes || 'Planifié via Job Tracker',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export default function CalendrierPage() {
  const dispatch = useDispatch();
  const { user, isDemo } = useAuth();
  const items = useSelector(selectAllCandidatures);
  const today = new Date();
  const todayStr = toYMD(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  // RDV personnalisés (table calendar_events)
  const [customEvents, setCustomEvents] = useState([]);
  const [error, setError] = useState('');

  // Modal création RDV / période
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    event_type: 'rdv',
    start_date: todayStr,
    end_date: todayStr,
    notes: '',
  });

  // Drag & Drop d'un événement existant
  const [draggedEvent, setDraggedEvent] = useState(null);
  const [dropTargetDate, setDropTargetDate] = useState(null);

  // Sélection de période (cliquer-glisser sur les cases du calendrier)
  const [isSelectingRange, setIsSelectingRange] = useState(false);
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);

  // Charger les RDV personnalisés
  useEffect(() => {
    let active = true;

    async function loadEvents() {
      if (isDemo) {
        if (active) {
          setCustomEvents([
            {
              id: 'demo-ev-1',
              title: 'Préparation test technique',
              event_type: 'rdv',
              start_date: addDaysToYMD(todayStr, 1) || todayStr,
              end_date: addDaysToYMD(todayStr, 3) || todayStr,
              notes: 'Réviser React Hooks, Redux Toolkit et SQL.',
            },
          ]);
        }
        return;
      }

      if (!isSupabaseConfigured || !supabase || !user) return;

      const { data, error: fetchErr } = await supabase
        .from('calendar_events')
        .select('*')
        .order('start_date', { ascending: true });

      if (!active) return;
      if (fetchErr) {
        // Ne pas bloquer le calendrier des entretiens si la migration n'est pas encore exécutée
        console.warn('calendar_events non disponible:', fetchErr.message);
      } else {
        setCustomEvents(data || []);
      }
    }

    loadEvents();
    return () => {
      active = false;
    };
  }, [user, isDemo, todayStr]);

  // Terminer la sélection de période même si on relâche la souris hors de la grille
  useEffect(() => {
    const handleMouseUp = () => {
      if (isSelectingRange && rangeStart && rangeEnd) {
        const start = rangeStart <= rangeEnd ? rangeStart : rangeEnd;
        const end = rangeStart <= rangeEnd ? rangeEnd : rangeStart;
        setForm({
          title: '',
          event_type: 'rdv',
          start_date: start,
          end_date: end,
          notes: '',
        });
        setError('');
        setModalOpen(true);
      }
      setIsSelectingRange(false);
      setRangeStart(null);
      setRangeEnd(null);
    };

    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, [isSelectingRange, rangeStart, rangeEnd]);

  // Fusionner : entretiens (candidatures) + relances J+7 + RDV personnalisés
  const events = useMemo(() => {
    const list = [];

    for (const c of items) {
      if (c.date_entretien) {
        list.push({
          id: `ent-${c.id}`,
          source: 'candidature',
          candidatureId: c.id,
          type: 'entretien',
          title: `Entretien — ${c.entreprise}`,
          entreprise: c.entreprise,
          poste: c.poste,
          start_date: c.date_entretien,
          end_date: c.date_entretien,
          notes: c.notes,
          draggable: true,
        });
      }
      if (c.statut === 'Envoyé' && c.date) {
        const relanceDate = addDaysToYMD(c.date, 7);
        if (relanceDate) {
          list.push({
            id: `rel-${c.id}`,
            source: 'relance',
            candidatureId: c.id,
            type: 'relance',
            title: `Relance — ${c.entreprise}`,
            entreprise: c.entreprise,
            poste: c.poste,
            start_date: relanceDate,
            end_date: relanceDate,
            notes: `Relancer ${c.entreprise} pour le poste ${c.poste}.`,
            draggable: false,
          });
        }
      }
    }

    for (const ev of customEvents) {
      list.push({
        id: `custom-${ev.id}`,
        dbId: ev.id,
        source: 'custom',
        type: ev.event_type || 'rdv',
        title: ev.title,
        start_date: ev.start_date,
        end_date: ev.end_date || ev.start_date,
        notes: ev.notes,
        draggable: true,
      });
    }

    return list.sort((a, b) => a.start_date.localeCompare(b.start_date));
  }, [items, customEvents]);

  // Mapper chaque jour aux événements qui couvrent cette date (gère les périodes multi-jours!)
  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      const spanDays = Math.min(60, Math.max(0, diffDaysYMD(ev.start_date, ev.end_date)));
      for (let i = 0; i <= spanDays; i += 1) {
        const dStr = addDaysToYMD(ev.start_date, i);
        if (!dStr) continue;
        if (!map[dStr]) map[dStr] = [];
        map[dStr].push(ev);
      }
    }
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const arr = [];
    for (let i = 0; i < startOffset; i += 1) {
      arr.push({ key: `empty-${i}`, empty: true });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      arr.push({
        key: dateStr,
        day: d,
        dateStr,
        isToday: dateStr === todayStr,
        dayEvents: eventsByDate[dateStr] || [],
      });
    }
    return arr;
  }, [viewYear, viewMonth, eventsByDate, todayStr]);

  const isDateInSelection = (dateStr) => {
    if (!isSelectingRange || !rangeStart || !rangeEnd) return false;
    const start = rangeStart <= rangeEnd ? rangeStart : rangeEnd;
    const end = rangeStart <= rangeEnd ? rangeEnd : rangeStart;
    return dateStr >= start && dateStr <= end;
  };

  // Drag & drop pour déplacer un événement vers un autre jour
  const handleEventDragStart = (e, ev) => {
    e.stopPropagation();
    if (!ev.draggable) return;
    setDraggedEvent(ev);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', ev.id);
  };

  const handleCellDrop = async (e, targetDate) => {
    e.preventDefault();
    e.stopPropagation();
    setDropTargetDate(null);
    if (!draggedEvent) return;

    const moving = draggedEvent;
    setDraggedEvent(null);

    if (moving.start_date === targetDate) return;

    // 1. Entretien lié à une candidature -> met à jour date_entretien
    if (moving.source === 'candidature') {
      dispatch(
        updateCandidature({
          id: moving.candidatureId,
          changes: { date_entretien: targetDate },
        })
      );
      return;
    }

    // 2. RDV personnalisé -> décale start_date et end_date en gardant la durée
    if (moving.source === 'custom') {
      const duration = Math.max(0, diffDaysYMD(moving.start_date, moving.end_date));
      const newEnd = addDaysToYMD(targetDate, duration) || targetDate;

      setCustomEvents((prev) =>
        prev.map((item) =>
          item.id === moving.dbId
            ? { ...item, start_date: targetDate, end_date: newEnd }
            : item
        )
      );

      if (!isDemo && supabase) {
        const { error: updErr } = await supabase
          .from('calendar_events')
          .update({ start_date: targetDate, end_date: newEnd })
          .eq('id', moving.dbId);
        if (updErr) setError(`Impossible de déplacer le RDV : ${updErr.message}`);
      }
    }
  };

  const handleOpenNewModal = (dateStr = todayStr) => {
    setForm({
      title: '',
      event_type: 'rdv',
      start_date: dateStr,
      end_date: dateStr,
      notes: '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Veuillez donner un titre au rendez-vous.');
      return;
    }
    const start = form.start_date;
    const end = form.end_date && form.end_date >= start ? form.end_date : start;

    setSaving(true);
    setError('');

    try {
      if (isDemo) {
        setCustomEvents((prev) => [
          ...prev,
          {
            id: `demo-ev-${Date.now()}`,
            title: form.title.trim(),
            event_type: form.event_type,
            start_date: start,
            end_date: end,
            notes: form.notes.trim() || null,
          },
        ]);
        setModalOpen(false);
        return;
      }

      const { data, error: insErr } = await supabase
        .from('calendar_events')
        .insert([
          {
            user_id: user.id,
            title: form.title.trim(),
            event_type: form.event_type,
            start_date: start,
            end_date: end,
            notes: form.notes.trim() || null,
          },
        ])
        .select()
        .single();

      if (insErr) {
        setError(
          `Erreur (${insErr.message}). Vérifiez que supabase/migration_calendar_events.sql a été exécuté.`
        );
        return;
      }

      setCustomEvents((prev) => [...prev, data]);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCustomEvent = async (dbId) => {
    setCustomEvents((prev) => prev.filter((item) => item.id !== dbId));
    if (!isDemo && supabase) {
      await supabase.from('calendar_events').delete().eq('id', dbId);
    }
  };

  const goPrev = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const upcomingEvents = events.filter((e) => e.end_date >= todayStr).slice(0, 8);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Calendrier</h1>
          <p className="page-subtitle">
            Glissez un événement pour le déplacer, ou glissez sur plusieurs jours
            pour planifier une période.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => handleOpenNewModal(todayStr)}
          >
            <Plus size={16} />
            Nouveau RDV
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={goPrev} aria-label="Mois précédent">
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontWeight: 700, minWidth: 136, textAlign: 'center', fontSize: '0.94rem' }}>
            {MONTHS_FR[viewMonth]} {viewYear}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={goNext} aria-label="Mois suivant">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {error && !modalOpen && (
        <div className="alert alert-error" style={{ marginBottom: 14 }}>
          {error}
        </div>
      )}

      <div className="calendar-legend">
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#4f46e5' }} />
          RDV / Call
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#d97706' }} />
          Entretien
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#2563eb' }} />
          Relance (J+7)
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#dc2626' }} />
          Échéance
        </span>
      </div>

      <div className="card calendar-card" style={{ userSelect: 'none' }}>
        <div className="calendar-grid calendar-weekdays">
          {WEEKDAYS.map((day) => (
            <div key={day} className="calendar-weekday">
              {day}
            </div>
          ))}
        </div>

        <div className="calendar-grid">
          {cells.map((cell) =>
            cell.empty ? (
              <div key={cell.key} className="calendar-cell empty" />
            ) : (
              <div
                key={cell.key}
                className={[
                  'calendar-cell',
                  cell.isToday ? 'today' : '',
                  isDateInSelection(cell.dateStr) ? 'range-selected' : '',
                  dropTargetDate === cell.dateStr ? 'drop-target' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onMouseDown={() => {
                  setIsSelectingRange(true);
                  setRangeStart(cell.dateStr);
                  setRangeEnd(cell.dateStr);
                }}
                onMouseEnter={() => {
                  if (isSelectingRange) setRangeEnd(cell.dateStr);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (draggedEvent && dropTargetDate !== cell.dateStr) {
                    setDropTargetDate(cell.dateStr);
                  }
                }}
                onDragLeave={() => {
                  if (dropTargetDate === cell.dateStr) setDropTargetDate(null);
                }}
                onDrop={(e) => handleCellDrop(e, cell.dateStr)}
              >
                <div className="calendar-day-num">{cell.day}</div>
                <div className="calendar-events">
                  {cell.dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      draggable={ev.draggable}
                      onDragStart={(e) => handleEventDragStart(e, ev)}
                      onDragEnd={() => {
                        setDraggedEvent(null);
                        setDropTargetDate(null);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      className={`calendar-event ${ev.type} ${ev.draggable ? 'draggable' : ''}`}
                      title={
                        ev.draggable
                          ? `${ev.title} (glisser pour déplacer)`
                          : ev.title
                      }
                    >
                      {ev.draggable && (
                        <GripVertical
                          size={10}
                          style={{ opacity: 0.6, flexShrink: 0 }}
                        />
                      )}
                      {ev.candidatureId ? (
                        <Link
                          to={`/candidatures/${ev.candidatureId}`}
                          style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
                        >
                          {ev.entreprise || ev.title}
                        </Link>
                      ) : (
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {ev.title}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      </div>

      <section className="card section-card" style={{ marginTop: 20 }}>
        <div className="section-header">
          <h2 className="section-title">Prochains événements & périodes</h2>
        </div>

        {upcomingEvents.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px 16px' }}>
            <div className="empty-icon">
              <CalendarIcon size={22} />
            </div>
            <p className="empty-desc" style={{ marginBottom: 0 }}>
              Cliquez sur un jour ou glissez sur une période pour créer votre
              premier rendez-vous.
            </p>
          </div>
        ) : (
          <div className="upcoming-list">
            {upcomingEvents.map((ev) => (
              <div key={ev.id} className="upcoming-item">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`event-type-pill ${ev.type}`}>
                      {ev.type === 'relance' ? (
                        <>
                          <Clock size={12} /> Relance
                        </>
                      ) : ev.type === 'entretien' ? (
                        <>
                          <CalendarIcon size={12} /> Entretien
                        </>
                      ) : ev.type === 'deadline' ? (
                        'Échéance'
                      ) : (
                        'RDV'
                      )}
                    </span>
                    {ev.candidatureId ? (
                      <Link
                        to={`/candidatures/${ev.candidatureId}`}
                        style={{ fontWeight: 700 }}
                      >
                        {ev.title}
                      </Link>
                    ) : (
                      <strong>{ev.title}</strong>
                    )}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {ev.start_date === ev.end_date
                      ? formatDateFr(ev.start_date)
                      : `Du ${formatDateFr(ev.start_date)} au ${formatDateFr(ev.end_date)}`}
                    {ev.notes ? ` · ${ev.notes}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <a
                    href={buildGoogleCalendarUrl(ev)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <CalendarPlus size={15} />
                    Google Calendar
                  </a>
                  {ev.source === 'custom' && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDeleteCustomEvent(ev.dbId)}
                      aria-label={`Supprimer ${ev.title}`}
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal création RDV / Période */}
      {modalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Planifier un RDV / une période</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setModalOpen(false)}
                aria-label="Fermer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEvent}>
              <div className="modal-body">
                {error && (
                  <div className="alert alert-error" style={{ marginBottom: 14 }}>
                    {error}
                  </div>
                )}

                <div className="form-grid">
                  <div className="form-group full">
                    <label htmlFor="ev-title" className="form-label">
                      Titre du RDV *
                    </label>
                    <input
                      id="ev-title"
                      type="text"
                      className="form-input"
                      placeholder="Ex: Call RH Vermeg, Test technique..."
                      value={form.title}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      required
                      autoFocus
                    />
                  </div>

                  <div className="form-group full">
                    <label htmlFor="ev-type" className="form-label">
                      Type
                    </label>
                    <select
                      id="ev-type"
                      className="form-select"
                      value={form.event_type}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, event_type: e.target.value }))
                      }
                    >
                      {EVENT_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="ev-start" className="form-label">
                      Date de début
                    </label>
                    <input
                      id="ev-start"
                      type="date"
                      className="form-input"
                      value={form.start_date}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          start_date: e.target.value,
                          end_date:
                            prev.end_date < e.target.value
                              ? e.target.value
                              : prev.end_date,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="ev-end" className="form-label">
                      Date de fin (période)
                    </label>
                    <input
                      id="ev-end"
                      type="date"
                      className="form-input"
                      min={form.start_date}
                      value={form.end_date}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, end_date: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="form-group full">
                    <label htmlFor="ev-notes" className="form-label">
                      Notes (optionnel)
                    </label>
                    <textarea
                      id="ev-notes"
                      className="form-textarea"
                      placeholder="Lien Google Meet, adresse, points à préparer..."
                      value={form.notes}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, notes: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Enregistrement...' : 'Ajouter au calendrier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
