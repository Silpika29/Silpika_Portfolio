import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { APPROVED_NARL_BULLETS } from './chapters';

interface AboutLaptopModalProps {
  open: boolean;
  instantReveal?: boolean;
  onClose: () => void;
}

const AUTO_TYPE_LINE = 'print("hello")';

const KEY_ROWS: string[][] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', '(', ')', '"'],
];

const PINNED_NOTES = [
  {
    id: 'who',
    label: '01 · Who I am',
    title: 'Silpika Jattimyni',
    accent: '#F7C843',
    body: 'AI/ML Engineer from Tirupati building intelligent applications with Python, Java, SQL, and Machine Learning.',
  },
  {
    id: 'study',
    label: '02 · What I study',
    title: 'B.Tech AI & ML',
    accent: '#3E8C84',
    body: 'Panimalar Engineering College, Chennai (2023 – 2027), CGPA 8.86/10. Co-founder & VP of GLITCH Club.',
  },
  {
    id: 'narl',
    label: '03 · What I did',
    title: 'NARL, ISRO Intern',
    accent: '#E8862E',
    bullets: APPROVED_NARL_BULLETS,
  },
] as const;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function AboutLaptopModal({
  open,
  instantReveal = false,
  onClose,
}: AboutLaptopModalProps) {
  const [code, setCode] = useState('');
  const [hasRun, setHasRun] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [visibleNotes, setVisibleNotes] = useState(0);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [autoTyping, setAutoTyping] = useState(false);

  const userInteractedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const keyPulseTimerRef = useRef<number | null>(null);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (keyPulseTimerRef.current !== null) {
      window.clearTimeout(keyPulseTimerRef.current);
      keyPulseTimerRef.current = null;
    }
  }, []);

  const flashPressedKey = useCallback((k: string) => {
    setPressedKey(k.toLowerCase());
    if (keyPulseTimerRef.current !== null) window.clearTimeout(keyPulseTimerRef.current);
    keyPulseTimerRef.current = window.setTimeout(() => setPressedKey(null), 130);
  }, []);

  const triggerRun = useCallback(() => {
    clearAllTimers();
    userInteractedRef.current = true;
    setAutoTyping(false);
    setHasRun(true);
    const rm = prefersReducedMotion();
    if (rm) {
      setFlashOn(false);
      setVisibleNotes(PINNED_NOTES.length);
      return;
    }
    setFlashOn(true);
    setVisibleNotes(0);
    timersRef.current.push(window.setTimeout(() => setFlashOn(false), 260));
    PINNED_NOTES.forEach((_, i) => {
      timersRef.current.push(window.setTimeout(() => setVisibleNotes(i + 1), 180 + i * 260));
    });
  }, [clearAllTimers]);

  const resetTyping = useCallback(() => {
    clearAllTimers();
    userInteractedRef.current = false;
    setCode('');
    setHasRun(false);
    setFlashOn(false);
    setVisibleNotes(0);
    setAutoTyping(false);

    // Idle 6s auto-type: types print("hello") character by character
    const idleId = window.setTimeout(() => {
      if (userInteractedRef.current) return;
      setAutoTyping(true);
      const rm = prefersReducedMotion();
      if (rm) {
        setCode(AUTO_TYPE_LINE);
        setAutoTyping(false);
        return;
      }
      let idx = 0;
      const step = () => {
        if (userInteractedRef.current) return;
        idx += 1;
        const ch = AUTO_TYPE_LINE[idx - 1];
        setCode(AUTO_TYPE_LINE.slice(0, idx));
        if (ch) flashPressedKey(ch);
        if (idx < AUTO_TYPE_LINE.length) {
          timersRef.current.push(window.setTimeout(step, 85));
        } else {
          setAutoTyping(false);
        }
      };
      step();
    }, 6000);
    timersRef.current.push(idleId);
  }, [clearAllTimers, flashPressedKey]);

  useEffect(() => {
    if (!open) {
      clearAllTimers();
      return;
    }
    if (instantReveal) {
      clearAllTimers();
      userInteractedRef.current = true;
      setCode(AUTO_TYPE_LINE);
      setHasRun(true);
      setFlashOn(false);
      setVisibleNotes(PINNED_NOTES.length);
      setAutoTyping(false);
    } else {
      resetTyping();
    }
    return clearAllTimers;
  }, [open, instantReveal, clearAllTimers, resetTyping]);

  const pressChar = useCallback(
    (ch: string) => {
      if (hasRun) return;
      userInteractedRef.current = true;
      setAutoTyping(false);
      flashPressedKey(ch);
      if (ch === 'Backspace') {
        setCode((prev) => prev.slice(0, -1));
      } else if (ch === 'Space') {
        setCode((prev) => (prev.length < 38 ? `${prev} ` : prev));
      } else {
        setCode((prev) => (prev.length < 38 ? `${prev}${ch}` : prev));
      }
    },
    [flashPressedKey, hasRun],
  );

  // Real physical keyboard support
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return; // Handled globally in App.tsx
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!hasRun) triggerRun();
        return;
      }
      if (hasRun) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        pressChar('Backspace');
      } else if (e.key === ' ') {
        e.preventDefault();
        pressChar('Space');
      } else if (e.key.length === 1) {
        pressChar(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, hasRun, pressChar, triggerRun]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-laptop-title"
          data-about-laptop-modal
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#15110F]/92 p-0 sm:p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full sm:h-auto sm:max-w-[940px] sm:max-h-[94vh] overflow-y-auto bg-[#1B1614] border-0 sm:border sm:border-[#EFE6D2]/28 text-[#EFE6D2] flex flex-col gap-4 p-4 sm:p-6"
          >
            {/* Header + illustrated mini desk lamp brightening on Run */}
            <div className="flex items-center justify-between gap-2 sm:gap-3 border-b border-[#EFE6D2]/18 pb-3">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                {/* Tiny desk lamp SVG that brightens on Run */}
                <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-11 sm:h-11 shrink-0" aria-hidden="true">
                  {hasRun && <circle cx="24" cy="24" r="22" fill="#F7C843" opacity="0.28" />}
                  <rect x="14" y="38" width="20" height="5" rx="2" fill="#332D2A" />
                  <line x1="20" y1="38" x2="26" y2="18" stroke="#5A524C" strokeWidth="3.5" strokeLinecap="round" />
                  <polygon points="16,18 34,12 38,24 18,26" fill={hasRun ? '#F7C843' : '#9A692C'} />
                  <circle cx="28" cy="24" r="4.5" fill={hasRun ? '#FFF6C8' : '#756649'} />
                </svg>
                <div className="min-w-0">
                  <h2 id="about-laptop-title" className="poster-display text-[21px] sm:text-[36px] leading-none m-0 truncate">
                    about_silpika.py
                  </h2>
                  <p className="poster-body text-[12px] sm:text-[14px] text-[#F7C843] m-0 mt-1">
                    {hasRun
                      ? 'Lamp brightened — 3 notes pinned.'
                      : autoTyping
                        ? 'Auto-typing print("hello")…'
                        : 'Type on your keyboard or tap the keys below, then press Run.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-about-close
                onClick={onClose}
                className="poster-btn-secondary min-h-[60px] px-3.5 sm:px-5 text-[14px] sm:text-[16px] shrink-0"
              >
                Close
              </button>
            </div>

            {/* Laptop Screen */}
            <div
              data-about-screen
              className={`border-2 p-4 sm:p-5 font-mono text-[18px] sm:text-[22px] transition-colors duration-200 min-h-[96px] flex flex-col justify-center gap-1 ${
                flashOn
                  ? 'bg-[#3C3522] border-[#FFF3B0]'
                  : hasRun
                    ? 'bg-[#172624] border-[#3E8C84]'
                    : 'bg-[#111517] border-[#EFE6D2]/30'
              }`}
            >
              <div className="flex items-center gap-2 text-[#8AE0D8]">
                <span className="text-[#F7C843] font-bold">&gt;</span>
                <span data-about-code className="text-[#EFE6D2] break-all">
                  {code || <span className="text-[#EFE6D2]/38">print("hello")</span>}
                </span>
                {!hasRun && <span className="inline-block w-2.5 h-6 bg-[#F7C843] align-middle" aria-hidden="true" />}
              </div>
              {hasRun && (
                <p data-about-output className="text-[15px] text-[#8EF0D6] m-0 mt-1">
                  signal: hello from Tirupati — notes pinned below.
                </p>
              )}
            </div>

            {/* Either on-screen keyboard (before Run) OR 3 pinned paper notes (after Run) */}
            {!hasRun ? (
              <div className="flex flex-col gap-2" data-about-keyboard>
                {KEY_ROWS.map((row, ri) => (
                  <div key={ri} className="flex justify-center gap-1 sm:gap-1.5 flex-wrap">
                    {row.map((k) => {
                      const active = pressedKey === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          data-key={k}
                          onClick={() => pressChar(k)}
                          style={{
                            transform: active ? 'translateY(3px)' : 'translateY(0)',
                          }}
                          className={`min-w-[30px] sm:min-w-[48px] h-[48px] border font-mono text-[16px] sm:text-[18px] font-bold transition-transform cursor-pointer ${
                            active
                              ? 'bg-[#F7C843] text-[#15110F] border-[#F7C843]'
                              : 'bg-[#15110F] text-[#EFE6D2] border-[#EFE6D2]/28 hover:border-[#F7C843]'
                          }`}
                        >
                          {k}
                        </button>
                      );
                    })}
                  </div>
                ))}
                <div className="flex justify-center items-center gap-2 pt-1 flex-wrap">
                  <button
                    type="button"
                    data-key="Space"
                    onClick={() => pressChar('Space')}
                    style={{ transform: pressedKey === 'space' ? 'translateY(3px)' : 'translateY(0)' }}
                    className={`min-w-[140px] sm:min-w-[200px] h-[48px] border font-mono text-[15px] font-semibold cursor-pointer ${
                      pressedKey === 'space'
                        ? 'bg-[#F7C843] text-[#15110F] border-[#F7C843]'
                        : 'bg-[#15110F] text-[#EFE6D2] border-[#EFE6D2]/28 hover:border-[#F7C843]'
                    }`}
                  >
                    Space
                  </button>
                  <button
                    type="button"
                    data-key="Backspace"
                    onClick={() => pressChar('Backspace')}
                    style={{ transform: pressedKey === 'backspace' ? 'translateY(3px)' : 'translateY(0)' }}
                    className={`min-w-[74px] h-[48px] border font-mono text-[16px] font-semibold cursor-pointer ${
                      pressedKey === 'backspace'
                        ? 'bg-[#F7C843] text-[#15110F] border-[#F7C843]'
                        : 'bg-[#15110F] text-[#EFE6D2] border-[#EFE6D2]/28 hover:border-[#F7C843]'
                    }`}
                  >
                    ⌫
                  </button>
                  <button
                    type="button"
                    data-about-run
                    onClick={triggerRun}
                    className="poster-btn-primary min-h-[60px] px-8 text-[18px]"
                  >
                    Run
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {PINNED_NOTES.map((note, idx) => {
                    const shown = idx < visibleNotes;
                    return (
                      <motion.div
                        key={note.id}
                        data-about-note={note.id}
                        initial={prefersReducedMotion() ? false : { opacity: 0, y: 14, rotate: idx % 2 === 0 ? -1.5 : 1.5 }}
                        animate={
                          shown
                            ? { opacity: 1, y: 0, rotate: idx === 1 ? 0 : idx === 0 ? -1 : 1 }
                            : { opacity: 0, y: 12 }
                        }
                        transition={{ duration: prefersReducedMotion() ? 0 : 0.25 }}
                        style={{ borderTopColor: note.accent }}
                        className="border border-[#EFE6D2]/25 border-t-4 bg-[#26201C] p-4 flex flex-col gap-2"
                      >
                        <span className="poster-eyebrow text-[12px]" style={{ color: note.accent }}>
                          {note.label}
                        </span>
                        <h3 className="poster-display text-[24px] leading-tight m-0 text-[#EFE6D2]">
                          {note.title}
                        </h3>
                        {'body' in note ? (
                          <p className="poster-body text-[17px] text-[#EFE6D2]/88 m-0 leading-snug">
                            {note.body}
                          </p>
                        ) : (
                          <ul className="list-disc marker:text-[#F7C843] poster-body text-[15px] text-[#EFE6D2]/88 pl-4 m-0 flex flex-col gap-1 leading-snug">
                            {note.bullets.map((b) => (
                              <li key={b}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    data-about-type-again
                    onClick={resetTyping}
                    className="poster-btn-primary min-h-[60px] px-7 text-[18px]"
                  >
                    Type again
                  </button>
                  <button
                    type="button"
                    data-about-close-bottom
                    onClick={onClose}
                    className="poster-btn-secondary min-h-[60px] px-7 text-[18px]"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
