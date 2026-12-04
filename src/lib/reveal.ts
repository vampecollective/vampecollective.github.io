/**
 * Fade-in on first entry into the viewport. Elements carry [data-reveal];
 * they are hidden by CSS only while <html> has the .motion class (see the
 * inline script in BaseLayout), so without JS or with reduced motion
 * everything is visible from the start.
 */
declare global {
  interface Window {
    __revealReady?: boolean;
  }
}

export function initReveal(): void {
  window.__revealReady = true;
  const root = document.documentElement;
  if (!root.classList.contains('motion')) return;

  const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0 },
  );
  elements.forEach((el) => observer.observe(el));

  // If the user turns on reduced motion mid-visit, show everything at once.
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    if (e.matches) root.classList.remove('motion');
  });
}
