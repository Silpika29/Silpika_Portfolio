import { useEffect } from 'react';

/**
 * Subtle editorial scroll-enter transition for phones (< 768px).
 * Skips automatically on desktop or when prefers-reduced-motion is active.
 */
export function useMobileComicPopIn(prefersReducedMotion: boolean) {
  useEffect(() => {
    if (prefersReducedMotion || typeof window === 'undefined') return;

    const mq = window.matchMedia('(max-width: 767px)');
    if (!mq.matches) return;

    const SELECTOR = 'main article, main section > div > header, main .poster-plate';

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          if (!el.classList.contains('comic-pop-in')) {
            el.classList.add('comic-pop-in');
          }
          observer.unobserve(el);
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -24px 0px' },
    );

    document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => observer.observe(el));

    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches('article, .poster-plate')) {
            observer.observe(node);
          }
          node.querySelectorAll<HTMLElement>(SELECTOR).forEach((child) => observer.observe(child));
        });
      });
    });

    const mainEl = document.getElementById('main-content');
    if (mainEl) mutationObserver.observe(mainEl, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [prefersReducedMotion]);
}
