import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface CustomCursorProps {
  prefersReducedMotion: boolean;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [draggable="true"], summary';
const TEXT_INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [role="textbox"]';

function getCursorWord(el: Element): string {
  const explicit = el.getAttribute('data-cursor');
  if (explicit) return explicit;
  if (el.getAttribute('draggable') === 'true') return 'drag';
  if (el.tagName === 'A') return 'open';
  const type = el.getAttribute('type');
  if (type === 'submit') return 'send';
  return 'tap';
}

/**
 * Desktop-only editorial custom cursor that displays a short action word
 * when hovering clickable elements. Automatically disabled on touch devices,
 * text inputs, and when prefers-reduced-motion is active.
 */
export function CustomCursor({ prefersReducedMotion }: CustomCursorProps) {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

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
    const pill = pillRef.current;
    const label = labelRef.current;
    if (!dot || !pill || !label) return;

    document.documentElement.classList.add('has-custom-cursor');

    const dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3.out' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3.out' });
    const pillX = gsap.quickTo(pill, 'x', { duration: 0.22, ease: 'power3.out' });
    const pillY = gsap.quickTo(pill, 'y', { duration: 0.22, ease: 'power3.out' });

    let isVisible = false;

    const show = () => {
      if (isVisible) return;
      isVisible = true;
      dot.style.opacity = '1';
      pill.style.opacity = '1';
    };

    const hide = () => {
      isVisible = false;
      dot.style.opacity = '0';
      pill.style.opacity = '0';
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;

      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(TEXT_INPUT_SELECTOR)) {
        hide();
        return;
      }

      show();
      dotX(event.clientX);
      dotY(event.clientY);
      pillX(event.clientX);
      pillY(event.clientY);

      const interactive = target?.closest(INTERACTIVE_SELECTOR) ?? null;
      if (interactive) {
        const word = getCursorWord(interactive);
        if (label.textContent !== word) {
          label.textContent = word;
        }
        pill.dataset.active = 'true';
        dot.dataset.active = 'true';
      } else {
        if (label.textContent !== '') {
          label.textContent = '';
        }
        pill.dataset.active = 'false';
        dot.dataset.active = 'false';
      }
    };

    const handleDown = () => {
      pill.dataset.pressed = 'true';
    };

    const handleUp = () => {
      pill.dataset.pressed = 'false';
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
    <div className="pointer-events-none fixed inset-0 z-[130]" aria-hidden="true">
      <div
        ref={pillRef}
        data-active="false"
        data-pressed="false"
        className="custom-cursor-pill fixed top-0 left-0 opacity-0"
      >
        <span ref={labelRef} />
      </div>
      <div
        ref={dotRef}
        data-active="false"
        className="custom-cursor-dot fixed top-0 left-0 opacity-0"
      />
    </div>
  );
}
