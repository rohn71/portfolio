import React, { useEffect, useState } from 'react';
import './ModeToggle.css';

const KEY = 'portfolio-mode';
const PAGE = { dark: '#000f1d', light: '#f4efe3' }; // the page colour, for the browser's UI

const current = () => (document.documentElement.dataset.mode === 'light' ? 'light' : 'dark');

function apply(mode) {
  const root = document.documentElement;
  if (mode === 'light') root.dataset.mode = 'light';
  else delete root.dataset.mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAGE[mode]);
}

// the visitor's local time of day: light by day, dark at night (index.html uses the same hours)
const DAY_START = 6, DAY_END = 18; // 6 am to 6 pm
const byClock = () => {
  const h = new Date().getHours();
  return h >= DAY_START && h < DAY_END ? 'light' : 'dark';
};

const saved = () => {
  try { return localStorage.getItem(KEY); } catch { return null; } // storage blocked: use the clock
};

/**
 * Light / dark. The first mode is set before paint by the script in index.html (the
 * visitor's saved choice, otherwise the time of day); this button switches it and remembers
 * it. Until the visitor chooses, an open page follows the clock across dawn and dusk.
 */
export default function ModeToggle() {
  const [mode, setMode] = useState(current);

  useEffect(() => {
    const follow = () => {
      if (saved()) return;
      const next = byClock();
      if (next !== current()) { apply(next); setMode(next); }
    };
    const timer = setInterval(follow, 60 * 1000);
    document.addEventListener('visibilitychange', follow);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', follow); };
  }, []);

  const toggle = () => {
    const next = mode === 'light' ? 'dark' : 'light';
    apply(next);
    setMode(next);
    try { localStorage.setItem(KEY, next); } catch { /* private mode: it still switches */ }
  };

  const toLight = mode === 'dark';
  return (
    <button
      type="button"
      className="mode-toggle"
      onClick={toggle}
      aria-label={toLight ? 'Switch to light mode' : 'Switch to dark mode'}
      title={toLight ? 'Light mode' : 'Dark mode'}
    >
      {toLight ? (
        // sun: what you'll switch to
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </g>
        </svg>
      ) : (
        // moon
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M20 14.6A8 8 0 0 1 9.4 4a8 8 0 1 0 10.6 10.6Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
