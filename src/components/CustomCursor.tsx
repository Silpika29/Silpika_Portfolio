import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface CustomCursorProps {
  prefersReducedMotion: boolean;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [draggable="true"], summary, label';
const TEXT_INPUT_SELECTOR = 'input, textarea, select, [contenteditable="true"], [role="textbox"]';

/**
 * Playful sticker-style custom cursor — desktop fine pointers only.
 * Automatically disabled on touch devices, text inputs, and reduced motion.
 */
export function CustomCursor({ prefersReducedMotion }: CustomCursorProps) {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || typeof window === 'undefined') {
      setEnabled(false);
      return;
    }

    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove('has-custom-cursor');
      return;
    }

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    document.documentElement.classList.add('has-custom-cursor');

    const dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3.out' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3.out' });
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.24, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.24, ease: 'power3.out' });

    let isVisible = false;

    const show = () => {
      if (isVisible) return;
      isVisible = true;
      dot.style.opacity = '1';
      ring.style.opacity = '1';
    };

    const hide = () => {
      isVisible = false;
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;

      const target = event.target instanceof Element ? event.target : null;
      const inTextInput = Boolean(target?.closest(TEXT_INPUT_SELECTOR));
      const isInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));

      if (inTextInput) {
        hide();
        return;
      }

      show();
      dotX(event.clientX);
      dotY(event.clientY);
      ringX(event.clientX);
      ringY(event.clientY);

      ring.dataset.active = isInteractive ? 'true' : 'false';
      dot.dataset.active = isInteractive ? 'true' : 'false';
    };

    const handleDown = () => {
      ring.dataset.pressed = 'true';
    };

    const handleUp = () => {
      ring.dataset.pressed = 'false';
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);

    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', hide);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[120]" aria-hidden="true">
      <div
        ref={ringRef}
        data-active="false"
        data-pressed="false"
        className="custom-cursor-ring fixed top-0 left-0 opacity-0"
      />
      <div
        ref={dotRef}
        data-active="false"
        className="custom-cursor-dot fixed top-0 left-0 opacity-0"
      />
    </div>
  );
}
