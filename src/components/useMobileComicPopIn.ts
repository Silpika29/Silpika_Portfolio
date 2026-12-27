import { useEffect } from 'react';

/**
 * Adds snappy comic-style pop-in animations on scroll for phones (< 768px).
 * Skips automatically on desktop or when prefers-reduced-motion is active.
 * Elements stay readable by default; the class only animates once as each enters view.
 */
export function useMobileComicPopIn(prefersReducedMotion: boolean) {
  useEffect(() => {
    if (prefersReducedMotion || typeof window === 'undefined') return;

    const mq = window.matchMedia('(max-width: 767px)');
    if (!mq.matches) return;

    const targets = document.querySelectorAll<HTMLElement>(
      'main article, main section > div > header, main .sticker-card, main .sticker-card-space',
    );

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

    targets.forEach((el) => observer.observe(el));

    // Also observe newly mounted lazy-loaded sections
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches('article, .sticker-card, .sticker-card-space')) {
            observer.observe(node);
          }
          node
            .querySelectorAll<HTMLElement>(
              'article, section > div > header, .sticker-card, .sticker-card-space',
            )
            .forEach((child) => observer.observe(child));
        });
      });
    });

    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      mutationObserver.observe(mainEl, { childList: true, subtree: true });
    }

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [prefersReducedMotion]);
}
