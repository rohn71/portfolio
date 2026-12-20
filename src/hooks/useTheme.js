import { useCallback, useEffect, useState } from 'react';

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

// The visitor's pick wins; otherwise follow the system.
export function useTheme() {
  const read = () => {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
    return systemDark() ? 'dark' : 'light';
  };
  const [theme, setTheme] = useState(read);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (!document.documentElement.hasAttribute('data-theme')) setTheme(mq.matches ? 'dark' : 'light');
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked: still works for this visit */ }
      return next;
    });
  }, []);

  return [theme, toggle];
}
