import React, { useEffect, useState } from 'react';
import { useThemeContext } from '../hooks/ThemeContext';
import './Navbar.css';

const LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Work', href: '#work' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

const Sun = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
);
const Moon = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 12.4A7 7 0 0 1 7.6 3.5a7 7 0 1 0 8.9 8.9z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
);

export default function Navbar() {
  const [theme, toggle] = useThemeContext();
  const [solid, setSolid] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      entries => entries.forEach(e => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    LINKS.forEach(l => {
      const el = document.getElementById(l.href.slice(1));
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const next = theme === 'dark' ? 'light' : 'dark';

  return (
    <header className={`nav${solid ? ' nav--solid' : ''}`}>
      <div className="nav-inner">
        <a href="#top" className="nav-logo" aria-label="Rohhun Laiju, back to top">
          <img src="/images/logo.png" alt="" width="36" height="36" />
        </a>
        <nav aria-label="Sections" className="nav-right">
          <ul className="nav-links">
            {LINKS.map(l => (
              <li key={l.href}>
                <a href={l.href} aria-current={active === l.href.slice(1) ? 'true' : undefined}>{l.label}</a>
              </li>
            ))}
          </ul>
          <button type="button" className="theme-btn" onClick={toggle} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
        </nav>
      </div>
    </header>
  );
}
