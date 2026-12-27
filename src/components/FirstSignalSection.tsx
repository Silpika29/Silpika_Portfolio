import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT, type SignalSticker } from '../content';
import {
  DeskLampSvg,
  MiniPlantSvg,
  NightWindowSvg,
  PenCupSvg,
  SteamingMugSvg,
  StickerIconSvg,
} from './StudyDeskArtwork';
import { DoodleArrowSvg } from './Stickers';

interface FirstSignalSectionProps {
  prefersReducedMotion: boolean;
}

const KEY_ROWS: string[][] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', '('],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '"', ')'],
];

const ACCENT_BG: Record<SignalSticker['accent'], string> = {
  marigold: 'var(--color-marigold)',
  coral: 'var(--color-coral)',
  teal: 'var(--color-teal)',
  cream: 'var(--color-cream)',
};

const STICKER_TILTS = ['-rotate-3', 'rotate-2', '-rotate-1', 'rotate-3', '-rotate-2', 'rotate-1'];

const MAX_CODE_LEN = 42;

function normalizeKeyToken(char: string): string {
  if (char === ' ') return 'SPACE';
  if (char === 'Backspace') return 'BACKSPACE';
  if (char === 'Enter') return 'ENTER';
  return char.toUpperCase();
}

export function FirstSignalSection({ prefersReducedMotion }: FirstSignalSectionProps) {
  const { firstSignal } = SITE_CONTENT;

  const sectionRef = useRef<HTMLElement | null>(null);
  const interactiveRef = useRef<HTMLDivElement | null>(null);
  const autoIndexRef = useRef(0);

  const [code, setCode] = useState(() =>
    prefersReducedMotion ? firstSignal.autoTypeLine : '',
  );
  const [hasUserTyped, setHasUserTyped] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [autoDone, setAutoDone] = useState(prefersReducedMotion);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [hasRun, setHasRun] = useState(prefersReducedMotion);
  const [terminalNote, setTerminalNote] = useState<string>(
    prefersReducedMotion ? firstSignal.outputMessage : '',
  );

  const pressTimerRef = useRef<number | null>(null);
  const hasAutoRunRef = useRef(false);

  const flashKey = useCallback((token: string) => {
    setPressedKey(token);
    if (pressTimerRef.current) {
      window.clearTimeout(pressTimerRef.current);
    }
    pressTimerRef.current = window.setTimeout(() => {
      setPressedKey(null);
    }, 135);
  }, []);

  const triggerRun = useCallback(
    (sourceText?: string) => {
      const text = (sourceText ?? code).trim();
      flashKey('ENTER');

      if (!text) {
        setTerminalNote(firstSignal.emptyRunMessage);
        return;
      }

      setHasRun(true);
      setBurstKey((k) => k + 1);
      setTerminalNote(firstSignal.outputMessage);
    },
    [code, firstSignal.emptyRunMessage, firstSignal.outputMessage, flashKey],
  );

  const appendChar = useCallback(
    (char: string, fromUser: boolean) => {
      if (fromUser) setHasUserTyped(true);
      flashKey(normalizeKeyToken(char));
      setCode((prev) => (prev.length < MAX_CODE_LEN ? prev + char : prev));
    },
    [flashKey],
  );

  const handleBackspace = useCallback(
    (fromUser: boolean) => {
      if (fromUser) setHasUserTyped(true);
      flashKey('BACKSPACE');
      setCode((prev) => prev.slice(0, -1));
    },
    [flashKey],
  );

  const handleClear = useCallback(() => {
    setHasUserTyped(true);
    autoIndexRef.current = 0;
    setCode('');
    setTerminalNote('');
    setHasRun(false);
  }, []);

  // Track when First Signal enters/leaves the viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.3 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Slow self-typing when section comes into view and nobody types yet
  useEffect(() => {
    if (prefersReducedMotion || !isInView || hasUserTyped || autoDone) return;

    const target = firstSignal.autoTypeLine;
    let timerId: number;

    const typeNext = () => {
      if (autoIndexRef.current >= target.length) {
        setAutoDone(true);
        return;
      }
      const nextChar = target[autoIndexRef.current];
      autoIndexRef.current += 1;
      flashKey(normalizeKeyToken(nextChar));
      setCode(target.slice(0, autoIndexRef.current));
      const delay = nextChar === ' ' ? 175 : 95 + (autoIndexRef.current % 3) * 28;
      timerId = window.setTimeout(typeNext, delay);
    };

    timerId = window.setTimeout(typeNext, autoIndexRef.current === 0 ? 600 : 120);

    return () => window.clearTimeout(timerId);
  }, [prefersReducedMotion, isInView, hasUserTyped, autoDone, firstSignal.autoTypeLine, flashKey]);

  // Gently burst stickers once after auto-typing finishes if nobody interacted
  useEffect(() => {
    if (prefersReducedMotion || !autoDone || hasUserTyped || hasAutoRunRef.current || !isInView) {
      return;
    }
    const timerId = window.setTimeout(() => {
      hasAutoRunRef.current = true;
      setHasRun(true);
      setBurstKey((k) => k + 1);
      setTerminalNote(firstSignal.outputMessage);
    }, 780);

    return () => window.clearTimeout(timerId);
  }, [prefersReducedMotion, autoDone, hasUserTyped, isInView, firstSignal.outputMessage]);

  // Real keyboard listener — NEVER blocks normal page scrolling or browser shortcuts!
  useEffect(() => {
    if (!isInView) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Never intercept browser/OS shortcuts
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const active = document.activeElement;
      const isExternalInput =
        active instanceof HTMLElement &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable);
      if (isExternalInput) return;

      const isFocusedInsideDesk =
        active instanceof Node && interactiveRef.current?.contains(active);

      // Never capture scrolling / navigation keys
      if (
        event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight' ||
        event.key === 'PageUp' ||
        event.key === 'PageDown' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === 'Tab' ||
        event.key === 'Escape'
      ) {
        return;
      }

      if (event.key === 'Backspace') {
        if (isFocusedInsideDesk || !active || active === document.body) {
          event.preventDefault();
          handleBackspace(true);
        }
        return;
      }

      if (event.key === 'Enter') {
        // Let native buttons handle Enter if one of them has focus (Run/Clear/key button)
        if (active instanceof HTMLButtonElement) return;
        if (isFocusedInsideDesk || !active || active === document.body) {
          event.preventDefault();
          setHasUserTyped(true);
          triggerRun();
        }
        return;
      }

      // Only intercept Space when user explicitly focused the laptop editor/desk area
      if (event.key === ' ') {
        if (isFocusedInsideDesk && !(active instanceof HTMLButtonElement)) {
          event.preventDefault();
          appendChar(' ', true);
        }
        return;
      }

      // Printable single characters (letters, punctuation, digits)
      if (event.key.length === 1) {
        appendChar(event.key, true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInView, appendChar, handleBackspace, triggerRun]);

  // Cleanup key press highlight timer on unmount
  useEffect(() => {
    return () => {
      if (pressTimerRef.current) {
        window.clearTimeout(pressTimerRef.current);
      }
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="chapter-first-signal"
      data-chapter-id="first-signal"
      data-chapter-index={1}
      aria-labelledby="heading-first-signal"
      className="study-desk-backdrop relative w-full py-20 sm:py-28 pl-4 pr-12 sm:px-10 md:px-14 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-5xl flex flex-col items-center">
        {/* Chapter header */}
        <div className="text-center max-w-2xl mb-8 sm:mb-10">
          <span className="sticker-pill inline-flex items-center gap-2 bg-[var(--color-coral)] text-[var(--color-cream)] px-3.5 py-1 font-note text-xs sm:text-sm font-bold mb-4">
            {firstSignal.chapterBadge}
          </span>
          <h2
            id="heading-first-signal"
            className="font-display text-4xl sm:text-5xl md:text-6xl text-[var(--color-cream)] m-0"
            style={{ textShadow: '4px 4px 0 var(--color-night)' }}
          >
            {firstSignal.heading}
          </h2>
          <p className="mt-3 font-body text-base sm:text-lg text-[var(--color-cream)] opacity-95 m-0">
            {firstSignal.subtitle}
          </p>
          <p className="mt-1 font-note text-sm sm:text-base text-[var(--color-marigold)] m-0">
            “{firstSignal.introNote}”
          </p>
        </div>

        {/* Sticker burst board floating right above the laptop */}
        <div
          className="relative w-full max-w-4xl min-h-[168px] sm:min-h-[188px] mb-5 sm:mb-7 flex items-center justify-center"
          aria-live="polite"
        >
          <AnimatePresence mode="popLayout">
            {hasRun ? (
              <motion.ul
                key={burstKey}
                className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 list-none m-0 p-0"
                initial={prefersReducedMotion ? false : 'hidden'}
                animate="visible"
                variants={{
                  hidden: {},
                  visible: {
                    transition: {
                      staggerChildren: prefersReducedMotion ? 0 : 0.065,
                    },
                  },
                }}
              >
                {firstSignal.stickers.map((sticker, idx) => (
                  <motion.li
                    key={`${burstKey}-${sticker.id}`}
                    variants={
                      prefersReducedMotion
                        ? {
                            hidden: { opacity: 1, y: 0, scale: 1 },
                            visible: { opacity: 1, y: 0, scale: 1 },
                          }
                        : {
                            hidden: {
                              opacity: 0,
                              y: 95,
                              scale: 0.35,
                              rotate: idx % 2 === 0 ? -16 : 16,
                            },
                            visible: {
                              opacity: 1,
                              y: 0,
                              scale: 1,
                              rotate: idx % 2 === 0 ? -1.8 : 1.6,
                              transition: {
                                type: 'spring',
                                stiffness: 320,
                                damping: 18,
                              },
                            },
                          }
                    }
                    className={`sticker-card bg-[var(--color-cream)] text-[var(--color-night)] p-3.5 sm:p-4 flex flex-col gap-1.5 ${STICKER_TILTS[idx % STICKER_TILTS.length]}`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-8 h-8 rounded-xl border-2 border-[var(--color-night)] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: ACCENT_BG[sticker.accent] }}
                      >
                        <StickerIconSvg icon={sticker.icon} className="w-5 h-5" />
                      </span>
                      <span className="font-display text-base sm:text-lg leading-tight text-[var(--color-night)] break-words">
                        {sticker.label}
                      </span>
                    </div>
                    <p className="font-note text-xs sm:text-sm leading-snug text-[var(--color-night)] m-0">
                      {sticker.caption}
                    </p>
                  </motion.li>
                ))}
              </motion.ul>
            ) : (
              <motion.div
                key="waiting-pill"
                initial={{ opacity: 0.85 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="sticker-pill-light bg-[var(--color-night)]/85 text-[var(--color-cream)] px-4 py-2 font-note text-xs sm:text-sm font-bold text-center"
              >
                {hasUserTyped ? firstSignal.typingHint : firstSignal.idleHint}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Illustrated Night-Time Study Desk + Interactive Laptop */}
        <div
          ref={interactiveRef}
          data-first-signal-interactive
          className="relative w-full max-w-4xl pt-6 sm:pt-10"
        >
          {/* Wall window (background right) */}
          <div className="pointer-events-none hidden md:block absolute -top-6 right-8 z-0 opacity-95">
            <NightWindowSvg className="w-28 h-32 lg:w-32 lg:h-36" />
          </div>

          {/* Desk lamp (background left, angled light cone onto laptop) */}
          <div className="pointer-events-none hidden sm:block absolute -top-2 -left-2 md:left-0 z-10">
            <DeskLampSvg className="w-24 h-30 md:w-32 md:h-40" />
          </div>

          {/* Laptop Assembly */}
          <div className="relative z-20 mx-auto w-full max-w-2xl">
            {/* Laptop Lid / Screen */}
            <div className="rounded-t-[1.6rem] border-[4px] border-[var(--color-night)] bg-[var(--color-night)] p-2.5 sm:p-4 shadow-[0_6px_0_rgba(20,22,58,0.45)]">
              {/* Webcam bezel dot */}
              <div className="flex justify-center mb-2" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-teal)] border border-[var(--color-cream)]" />
              </div>

              {/* Screen glass */}
              <div className="rounded-2xl border-[3px] border-[var(--color-cream)] bg-[var(--color-night-soft)] p-3 sm:p-5 text-[var(--color-cream)]">
                {/* Editor top chrome */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b-2 border-[var(--color-cream)]/25">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[var(--color-coral)] border border-[var(--color-night)]" aria-hidden="true" />
                    <span className="w-3 h-3 rounded-full bg-[var(--color-marigold)] border border-[var(--color-night)]" aria-hidden="true" />
                    <span className="w-3 h-3 rounded-full bg-[var(--color-teal)] border border-[var(--color-night)]" aria-hidden="true" />
                    <span className="ml-1 font-note text-xs sm:text-sm font-bold text-[var(--color-cream)]">
                      {firstSignal.terminalLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClear}
                      className="rounded-full border-2 border-[var(--color-cream)] bg-transparent text-[var(--color-cream)] px-3 py-1 font-note text-xs font-bold cursor-pointer hover:bg-[var(--color-cream)] hover:text-[var(--color-night)] transition-colors"
                    >
                      {firstSignal.clearLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerRun()}
                      className="rounded-full border-2 border-[var(--color-night)] bg-[var(--color-marigold)] text-[var(--color-night)] px-3.5 py-1 font-note text-xs sm:text-sm font-bold shadow-[2px_2px_0_var(--color-cream)] cursor-pointer hover:bg-[var(--color-coral)] hover:text-[var(--color-cream)] active:translate-y-0.5 transition-colors"
                    >
                      ▶ {hasRun ? firstSignal.rerunLabel : firstSignal.runLabel}
                    </button>
                  </div>
                </div>

                {/* Focusable code input display */}
                <div
                  role="textbox"
                  tabIndex={0}
                  aria-label="Interactive code line. Type with your keyboard or tap the on-screen keys below, then press Enter or Run."
                  className="min-h-[46px] rounded-xl bg-[var(--color-night)] border-2 border-[var(--color-teal)]/60 px-3 py-2.5 flex items-center gap-2 font-mono text-sm sm:text-base text-[var(--color-cream)] break-all cursor-text"
                >
                  <span className="text-[var(--color-marigold)] font-bold shrink-0" aria-hidden="true">
                    {firstSignal.terminalPrompt}
                  </span>
                  <span className="min-w-0">
                    {code || (
                      <span className="text-[var(--color-cream)]/45 italic font-body text-xs sm:text-sm">
                        type a first line…
                      </span>
                    )}
                    <span
                      className="terminal-cursor inline-block w-2 h-4 sm:h-5 bg-[var(--color-marigold)] align-middle ml-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>

                {/* Output line */}
                <div className="mt-3 min-h-[26px] font-note text-xs sm:text-sm flex flex-wrap items-center gap-1.5">
                  {terminalNote ? (
                    <>
                      <span className="text-[var(--color-teal)] font-bold">
                        {firstSignal.outputPrefix}
                      </span>
                      <span className="text-[var(--color-cream)]">{terminalNote}</span>
                    </>
                  ) : (
                    <span className="text-[var(--color-cream)]/65">
                      {hasUserTyped ? firstSignal.typingHint : firstSignal.idleHint}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Laptop Hinge + On-Screen Tactile Keyboard Base */}
            <div className="relative rounded-b-[1.6rem] rounded-t-md border-[4px] border-t-0 border-[var(--color-night)] bg-[var(--color-cream)] px-2 sm:px-5 pt-3 pb-4 shadow-[0_8px_0_var(--color-night)]">
              {/* Cute hinge notch */}
              <div
                className="mx-auto w-20 h-1.5 rounded-full bg-[var(--color-night)]/30 mb-3"
                aria-hidden="true"
              />

              {/* Compact dipping keys */}
              <div className="flex flex-col gap-1.5 sm:gap-2 select-none" role="group" aria-label="On-screen laptop keyboard">
                {KEY_ROWS.map((row, rowIndex) => (
                  <div
                    key={rowIndex}
                    className="flex items-center justify-center gap-1 sm:gap-1.5"
                  >
                    {row.map((keyChar) => {
                      const isPressed = pressedKey === normalizeKeyToken(keyChar);
                      return (
                        <button
                          key={keyChar}
                          type="button"
                          data-pressed={isPressed ? 'true' : 'false'}
                          onClick={() => appendChar(keyChar.toLowerCase(), true)}
                          aria-label={`Type ${keyChar}`}
                          className="desk-key bg-[var(--color-cream-warm)] text-[var(--color-night)] font-body font-bold text-[11px] sm:text-xs h-8 sm:h-9 min-w-0 flex-1 max-w-[44px] flex items-center justify-center cursor-pointer px-0.5"
                        >
                          {keyChar}
                        </button>
                      );
                    })}
                  </div>
                ))}

                {/* Bottom row: Space, Backspace, Run */}
                <div className="flex items-center justify-center gap-1.5 sm:gap-2 mt-0.5">
                  <button
                    type="button"
                    data-pressed={pressedKey === 'SPACE' ? 'true' : 'false'}
                    onClick={() => appendChar(' ', true)}
                    aria-label="Type space"
                    className="desk-key bg-[var(--color-cream-warm)] text-[var(--color-night)] font-note font-bold text-[11px] sm:text-xs h-8 sm:h-9 flex-[3] max-w-[220px] flex items-center justify-center cursor-pointer"
                  >
                    space
                  </button>
                  <button
                    type="button"
                    data-pressed={pressedKey === 'BACKSPACE' ? 'true' : 'false'}
                    onClick={() => handleBackspace(true)}
                    aria-label="Backspace"
                    className="desk-key bg-[var(--color-teal)] text-[var(--color-night)] font-body font-bold text-xs sm:text-sm h-8 sm:h-9 flex-1 max-w-[68px] flex items-center justify-center cursor-pointer"
                  >
                    ⌫
                  </button>
                  <button
                    type="button"
                    data-pressed={pressedKey === 'ENTER' ? 'true' : 'false'}
                    onClick={() => {
                      setHasUserTyped(true);
                      triggerRun();
                    }}
                    className="desk-key bg-[var(--color-coral)] text-[var(--color-cream)] font-note font-bold text-xs sm:text-sm h-8 sm:h-9 flex-[1.6] max-w-[116px] flex items-center justify-center cursor-pointer"
                  >
                    Run ↵
                  </button>
                </div>
              </div>
            </div>

            {/* Study desk surface slab underneath the laptop with mug, pen cup & plant */}
            <div className="relative -mx-2 sm:-mx-6 md:-mx-12 h-7 sm:h-8 rounded-full border-[4px] border-[var(--color-night)] bg-[var(--color-marigold)] shadow-[0_6px_0_var(--color-night)] mt-[-6px] z-[-1]" aria-hidden="true">
              {/* Desk props resting along the desk edge */}
              <div className="hidden sm:block absolute left-8 bottom-3">
                <SteamingMugSvg className="w-14 h-18 md:w-16 md:h-20" />
              </div>
              <div className="hidden md:block absolute right-24 bottom-3">
                <PenCupSvg className="w-12 h-18 lg:w-14 lg:h-20" />
              </div>
              <div className="hidden sm:block absolute right-6 bottom-3">
                <MiniPlantSvg className="w-14 h-18 md:w-16 md:h-20" />
              </div>
            </div>

            {/* Compact mobile desk props row so 375px still gets the cozy study desk charm */}
            <div className="flex sm:hidden items-end justify-center gap-6 mt-3" aria-hidden="true">
              <SteamingMugSvg className="w-12 h-15" />
              <PenCupSvg className="w-10 h-15" />
              <MiniPlantSvg className="w-12 h-15" />
            </div>
          </div>
        </div>

        {/* Doodle arrow down toward Satellites */}
        <div className="mt-10 sm:mt-12 flex flex-col items-center gap-1" aria-hidden="true">
          <DoodleArrowSvg
            variant="right"
            strokeColor="var(--color-cream)"
            className="w-12 h-16 sm:w-14 sm:h-20"
          />
          <span className="font-note text-xs font-bold text-[var(--color-marigold)]">
            next chapter
          </span>
        </div>
      </div>
    </section>
  );
}
