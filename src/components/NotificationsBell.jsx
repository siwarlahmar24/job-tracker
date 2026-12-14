import { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Bell, Calendar, Clock, CheckCheck } from 'lucide-react';
import { selectAllCandidatures } from '../store/candidaturesSlice';
import { useLanguage } from '../context/LanguageContext';
import { getDaysSince, needsFollowUp } from '../utils/helpers';

const READ_KEY = 'job-tracker-read-notifs';

function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function NotificationsBell() {
  const { t } = useLanguage();
  const items = useSelector(selectAllCandidatures);
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(READ_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const notifications = useMemo(() => {
    const today = new Date();
    const todayStr = toYMD(today);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const tomorrowStr = toYMD(tomorrow);

    const list = [];

    for (const c of items) {
      if (c.date_entretien === todayStr) {
        list.push({
          id: `int-today-${c.id}-${todayStr}`,
          candidatureId: c.id,
          type: 'entretien',
          title: t('notifInterviewToday'),
          subtitle: `${c.entreprise} — ${c.poste}`,
        });
      } else if (c.date_entretien === tomorrowStr) {
        list.push({
          id: `int-tmrw-${c.id}-${tomorrowStr}`,
          candidatureId: c.id,
          type: 'entretien',
          title: t('notifInterviewTomorrow'),
          subtitle: `${c.entreprise} — ${c.poste}`,
        });
      }

      if (needsFollowUp(c, 7)) {
        list.push({
          id: `rel-${c.id}-${c.date}`,
          candidatureId: c.id,
          type: 'relance',
          title: `${t('notifFollowUp')} (${getDaysSince(c.date)}${t('daysAgo')})`,
          subtitle: `${c.entreprise} — ${c.poste}`,
        });
      }
    }

    return list;
  }, [items, t]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const markAllAsRead = () => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    setReadIds(allIds);
    localStorage.setItem(READ_KEY, JSON.stringify(allIds));
  };

  const markOneRead = (id) => {
    if (!readIds.includes(id)) {
      const next = [...readIds, id];
      setReadIds(next);
      localStorage.setItem(READ_KEY, JSON.stringify(next));
    }
    setOpen(false);
  };

  return (
    <div className="notif-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="btn btn-ghost btn-sm notif-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('notifications')}
        style={{ position: 'relative' }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="notif-badge" aria-label={`${unreadCount} non lues`}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="card notif-dropdown" role="menu">
          <div className="notif-header">
            <strong>{t('notifications')}</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={markAllAsRead}
                style={{ fontSize: '0.75rem', padding: '4px 8px' }}
              >
                <CheckCheck size={14} />
                {t('markAllRead')}
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="notif-empty">{t('noNotifications')}</div>
          ) : (
            <div className="notif-list">
              {notifications.map((n) => {
                const isUnread = !readIds.includes(n.id);
                return (
                  <Link
                    key={n.id}
                    to={`/candidatures/${n.candidatureId}`}
                    className={`notif-item ${isUnread ? 'unread' : ''}`}
                    onClick={() => markOneRead(n.id)}
                  >
                    <div
                      className={`notif-icon ${n.type}`}
                      aria-hidden="true"
                    >
                      {n.type === 'entretien' ? (
                        <Calendar size={14} />
                      ) : (
                        <Clock size={14} />
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="notif-item-title">{n.title}</div>
                      <div className="notif-item-sub">{n.subtitle}</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
