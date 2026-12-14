import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

function FlagFR() {
  return (
    <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true" style={{ borderRadius: 2, flexShrink: 0, display: 'block' }}>
      <rect width="6.67" height="14" x="0" y="0" fill="#002395" />
      <rect width="6.67" height="14" x="6.67" y="0" fill="#ffffff" />
      <rect width="6.67" height="14" x="13.33" y="0" fill="#ed2939" />
    </svg>
  );
}

function FlagGB() {
  return (
    <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true" style={{ borderRadius: 2, flexShrink: 0, display: 'block' }}>
      <rect width="20" height="14" fill="#012169" />
      <path d="M0 0 L20 14 M20 0 L0 14" stroke="#ffffff" strokeWidth="2.6" />
      <path d="M0 0 L20 14 M20 0 L0 14" stroke="#c8102e" strokeWidth="1.3" />
      <path d="M10 0 V14 M0 7 H20" stroke="#ffffff" strokeWidth="4.2" />
      <path d="M10 0 V14 M0 7 H20" stroke="#c8102e" strokeWidth="2.4" />
    </svg>
  );
}

const LANGUAGES = [
  { code: 'fr', label: 'Français', short: 'FR', Flag: FlagFR },
  { code: 'en', label: 'English', short: 'EN', Flag: FlagGB },
];

export default function LanguageSelector({ compact = false, dropUp = false }) {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const CurrentFlag = current.Flag;

  return (
    <div className="lang-select-wrapper" ref={ref}>
      <button
        type="button"
        className="btn btn-secondary btn-sm lang-select-btn"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <CurrentFlag />
        <span>{compact ? current.short : current.label}</span>
        <ChevronDown
          size={14}
          style={{
            opacity: 0.7,
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 150ms ease',
          }}
        />
      </button>

      {open && (
        <div
          className={`card lang-select-menu ${dropUp ? 'drop-up' : ''}`}
          role="listbox"
        >
          {LANGUAGES.map((item) => {
            const FlagIcon = item.Flag;
            const selected = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={selected}
                className={`lang-option ${selected ? 'active' : ''}`}
                onClick={() => {
                  setLang(item.code);
                  setOpen(false);
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <FlagIcon />
                  <span>{item.label}</span>
                </span>
                {selected && <Check size={14} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
