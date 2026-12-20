import { useEffect } from 'react';

// One reveal for the whole page: rise and fade, once.
export function useReveal() {
  useEffect(() => {
    if (!document.documentElement.classList.contains('js-motion')) return undefined;
    const io = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }),
      { rootMargin: '0px 0px -10% 0px' }
    );
    document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
}
