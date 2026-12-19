import React, { useEffect, useState } from 'react';
import './ThemeLab.css';

// colour themes to try (see the [data-theme] blocks at the end of App.css)
const THEMES = [
  { id: 'midnight', label: 'Midnight', page: '#0b1424', card: '#14284a', accent: '#f5c842' },
  { id: 'oxblood',  label: 'Oxblood',  page: '#140b0d', card: '#3a1520', accent: '#e9b949' },
  { id: 'forest',   label: 'Forest',   page: '#0a1512', card: '#15352b', accent: '#f5c842' },
  { id: 'graphite', label: 'Graphite', page: '#0f1012', card: '#1c1e23', accent: '#ff7a45' },
  { id: 'paper',            label: 'Paper · Navy',       page: '#ebe4d6', card: '#14284a', accent: '#f5c842' },
  { id: 'paper-ink',        label: 'Paper · Ink',        page: '#ebe4d6', card: '#1c1b1f', accent: '#f5c842' },
  { id: 'paper-oxblood',    label: 'Paper · Oxblood',    page: '#ebe4d6', card: '#4a1624', accent: '#eebd45' },
  { id: 'paper-forest',     label: 'Paper · Forest',     page: '#ebe4d6', card: '#1d3c30', accent: '#f5c842' },
  { id: 'paper-terracotta', label: 'Paper · Terracotta', page: '#ebe4d6', card: '#a3472c', accent: '#fff1d8' },
];
const KEY = 'portfolio-theme-lab';

function read() {
  try { return localStorage.getItem(KEY) || 'midnight'; } catch { return 'midnight'; }
}

/** Development only: swatches to try colour themes live on the real site. */
export default function ThemeLab() {
  const [theme, setTheme] = useState(read);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'midnight') delete root.dataset.theme;
    else root.dataset.theme = theme;
    try { localStorage.setItem(KEY, theme); } catch { /* private mode: fine */ }
  }, [theme]);

  return (
    <div className="theme-lab" role="radiogroup" aria-label="Colour theme (development only)">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={theme === t.id}
          className={`theme-lab-swatch${theme === t.id ? ' is-on' : ''}`}
          onClick={() => setTheme(t.id)}
          title={t.label}
          style={{ '--p': t.page, '--c': t.card, '--a': t.accent }}
        >
          <span className="sr-only">{t.label}</span>
        </button>
      ))}
      <span className="theme-lab-name">{THEMES.find((t) => t.id === theme)?.label}</span>
    </div>
  );
}
