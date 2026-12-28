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
    // Ignore
  }
}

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

    const stepMs = 380;
    timersRef.current = [
      window.setTimeout(() => setStep(1), stepMs),
      window.setTimeout(() => setStep(2), stepMs * 2),
      window.setTimeout(() => {
        markIntroSeen();
        setLifting(true);
      }, stepMs * 3),
      window.setTimeout(() => finishIntro(), stepMs * 3 + 460),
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
    timersRef.current = [window.setTimeout(() => finishIntro(), 280)];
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
      transition={{ duration: lifting ? 0.44 : 0, ease: [0.76, 0, 0.24, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#15110F] text-[#EFE6D2] px-6 border-b border-[#F7C843]/40"
    >
      <div className="paper-grain" aria-hidden="true" />
      <button
        type="button"
        data-cursor="skip"
        onClick={handleSkip}
        className="poster-btn-secondary absolute top-7 right-7 sm:top-10 sm:right-10"
      >
        {SITE_CONTENT.hero.introSkipLabel}
      </button>

      <p className="poster-eyebrow mb-6 m-0 text-[#F7C843]">
        Tirupati · {SITE_CONTENT.siteTitle}
      </p>

      <div className="relative h-32 sm:h-44 flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.span
            key={currentDigit}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24 }}
            className="poster-display text-[6rem] sm:text-[8.5rem] leading-none text-[#F7C843] select-none"
          >
            {currentDigit}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="mt-5 w-28 h-[2px] bg-[#EFE6D2]/20 overflow-hidden" aria-hidden="true">
        <motion.div
          className="h-full"
          style={{ background: 'linear-gradient(90deg, #E0452F, #E8862E, #F7C843)' }}
          initial={{ scaleX: 0, transformOrigin: 'left' }}
          animate={{ scaleX: (step + 1) / numbers.length }}
          transition={{ duration: 0.34 }}
        />
      </div>
    </motion.div>
  );
}
