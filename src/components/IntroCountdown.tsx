import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';

const INTRO_SESSION_KEY = 'mission-to-orbit:intro-seen';

interface IntroCountdownProps {
  prefersReducedMotion: boolean;
  onComplete: () => void;
}

function hasSeenIntroThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Refined, quiet ~2.4s night-poster countdown curtain (once per session) with Skip link.
 * Automatically bypassed under prefers-reduced-motion.
 */
export function IntroCountdown({
  prefersReducedMotion,
  onComplete,
}: IntroCountdownProps) {
  const numbers = SITE_CONTENT.hero.introCountdown;
  const [shouldShow, setShouldShow] = useState(
    () => !prefersReducedMotion && !hasSeenIntroThisSession(),
  );
  const [step, setStep] = useState(0);
  const [lifting, setLifting] = useState(false);
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearTimers();
    markIntroSeen();
    document.body.style.overflow = '';
    setShouldShow(false);
    onComplete();
  }, [clearTimers, onComplete]);

  useEffect(() => {
    if (!shouldShow || prefersReducedMotion) {
      if (prefersReducedMotion && shouldShow) {
        markIntroSeen();
        setShouldShow(false);
      }
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const stepMs = 600;
    timersRef.current = [
      window.setTimeout(() => setStep(1), stepMs),
      window.setTimeout(() => setStep(2), stepMs * 2),
      window.setTimeout(() => {
        markIntroSeen();
        setLifting(true);
      }, stepMs * 3),
      window.setTimeout(() => {
        finishIntro();
      }, stepMs * 3 + 640),
    ];

    return () => {
      clearTimers();
      document.body.style.overflow = prevOverflow;
    };
  }, [prefersReducedMotion, shouldShow, onComplete, clearTimers, finishIntro]);

  const handleSkip = () => {
    if (completedRef.current) return;
    clearTimers();
    markIntroSeen();
    setLifting(true);
    document.body.style.overflow = '';
    timersRef.current = [
      window.setTimeout(() => {
        finishIntro();
      }, 360),
    ];
  };

  if (!shouldShow) return null;

  const currentDigit = numbers[step] ?? numbers[numbers.length - 1];

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={SITE_CONTENT.hero.introLabel}
      initial={{ y: '0%' }}
      animate={{ y: lifting ? '-100%' : '0%' }}
      transition={{ duration: lifting ? 0.62 : 0, ease: [0.76, 0, 0.24, 1] }}
      className="hero-poster-theme fixed inset-0 z-[90] flex flex-col items-center justify-center px-6 border-b border-[#EFE6D2]/20"
    >
      {/* Subtle archival paper grain */}
      <div className="poster-grain pointer-events-none fixed inset-0" aria-hidden="true" />

      {/* Quiet hairline poster frame */}
      <div
        className="pointer-events-none absolute inset-5 sm:inset-8 border border-[#EFE6D2]/12"
        aria-hidden="true"
      />

      {/* Restrained Skip button */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-7 right-7 sm:top-10 sm:right-10 poster-body text-xs tracking-[0.2em] uppercase text-[#EFE6D2]/75 hover:text-[#E8862E] bg-transparent border border-[#EFE6D2]/25 hover:border-[#E8862E] px-3.5 py-1.5 cursor-pointer transition-colors"
      >
        {SITE_CONTENT.hero.introSkipLabel}
      </button>

      {/* Small coordinate/title line */}
      <p className="poster-body text-[11px] sm:text-xs tracking-[0.3em] uppercase text-[#EFE6D2]/55 mb-6 m-0">
        {SITE_CONTENT.profile.location} · {SITE_CONTENT.siteTitle}
      </p>

      {/* Sculptural editorial countdown numeral */}
      <div className="relative h-36 sm:h-48 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.span
            key={currentDigit}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 1.04 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="poster-display text-[6.5rem] sm:text-[9rem] leading-none text-[#EFE6D2] select-none"
          >
            {currentDigit}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Hairline progress bar */}
      <div className="mt-6 w-28 h-px bg-[#EFE6D2]/20 overflow-hidden" aria-hidden="true">
        <motion.div
          className="h-full bg-[#E8862E]"
          initial={{ scaleX: 0, transformOrigin: 'left' }}
          animate={{ scaleX: (step + 1) / numbers.length }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
    </motion.div>
  );
}
