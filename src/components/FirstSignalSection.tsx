import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';
import {
  DeskLampSvg,
  MiniPlantSvg,
  NightWindowSvg,
  NoteIconSvg,
  PenCupSvg,
  SteelTumblerSvg,
} from './StudyDeskArtwork';

interface FirstSignalSectionProps {
  prefersReducedMotion: boolean;
}

const KEY_ROWS: string[][] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', '('],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '"', ')'],
];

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
    if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => setPressedKey(null), 130);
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

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsInView(entries[0].isIntersecting);
      },
      { threshold: 0.3 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
      const delay = nextChar === ' ' ? 160 : 90 + (autoIndexRef.current % 3) * 26;
      timerId = window.setTimeout(typeNext, delay);
    };

    timerId = window.setTimeout(typeNext, autoIndexRef.current === 0 ? 550 : 110);
    return () => window.clearTimeout(timerId);
  }, [prefersReducedMotion, isInView, hasUserTyped, autoDone, firstSignal.autoTypeLine, flashKey]);

  useEffect(() => {
    if (prefersReducedMotion || !autoDone || hasUserTyped || hasAutoRunRef.current || !isInView) {
      return;
    }
    const timerId = window.setTimeout(() => {
      hasAutoRunRef.current = true;
      setHasRun(true);
      setBurstKey((k) => k + 1);
      setTerminalNote(firstSignal.outputMessage);
    }, 700);
    return () => window.clearTimeout(timerId);
  }, [prefersReducedMotion, autoDone, hasUserTyped, isInView, firstSignal.outputMessage]);

  useEffect(() => {
    if (!isInView) return;

    const handleKeyDown = (event: KeyboardEvent) => {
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
        if (active instanceof HTMLButtonElement) return;
        if (isFocusedInsideDesk || !active || active === document.body) {
          event.preventDefault();
          setHasUserTyped(true);
          triggerRun();
        }
        return;
      }

      if (event.key === ' ') {
        if (isFocusedInsideDesk && !(active instanceof HTMLButtonElement)) {
          event.preventDefault();
          appendChar(' ', true);
        }
        return;
      }

      if (event.key.length === 1) {
        appendChar(event.key, true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInView, appendChar, handleBackspace, triggerRun]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="chapter-first-signal"
      data-chapter-id="first-signal"
      data-chapter-index={1}
      aria-labelledby="heading-first-signal"
      className="band-first-signal relative w-full py-24 sm:py-32 px-5 sm:px-10 md:px-16 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-5xl flex flex-col items-start sm:items-center">
        {/* Chapter heading */}
        <header className="text-left sm:text-center max-w-2xl mb-10 sm:mb-12">
          <span className="inline-block border border-[#E8862E] bg-[#E8862E]/18 text-[#F7C843] px-3 py-1 poster-body text-[14px] font-semibold tracking-[0.14em] uppercase mb-4">
            1 km · About
          </span>
          <h2
            id="heading-first-signal"
            className="poster-display text-5xl sm:text-6xl text-[#EFE6D2] m-0"
          >
            {firstSignal.heading}
          </h2>
          <p className="mt-3 poster-body text-[17px] sm:text-lg text-[#EFE6D2]/88 m-0">
            {firstSignal.subtitle}
          </p>
          <p className="mt-1 poster-note text-2xl text-[#F7C843] m-0">
            {firstSignal.introNote}
          </p>
        </header>

        {/* Pinned paper notes revealed on Run */}
        <div
          className="relative w-full max-w-4xl min-h-[140px] sm:min-h-[160px] mb-6 sm:mb-8 flex items-center justify-center"
          aria-live="polite"
        >
          <AnimatePresence mode="popLayout">
            {hasRun ? (
              <motion.ul
                key={burstKey}
                className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 list-none m-0 p-0"
                initial={prefersReducedMotion ? false : 'hidden'}
                animate="visible"
                variants={{
                  hidden: {},
                  visible: {
                    transition: {
                      staggerChildren: prefersReducedMotion ? 0 : 0.055,
                    },
                  },
                }}
              >
                {firstSignal.stickers.map((note) => (
                  <motion.li
                    key={`${burstKey}-${note.id}`}
                    variants={
                      prefersReducedMotion
                        ? {
                            hidden: { opacity: 1, y: 0 },
                            visible: { opacity: 1, y: 0 },
                          }
                        : {
                            hidden: { opacity: 0, y: 20 },
                            visible: {
                              opacity: 1,
                              y: 0,
                              transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                            },
                          }
                    }
                    className="poster-plate plate-hatch p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <NoteIconSvg icon={note.icon} className="w-4 h-4 shrink-0" />
                      <span className="poster-display text-lg text-[#EFE6D2] break-words">
                        {note.label}
                      </span>
                    </div>
                    <p className="poster-note text-lg leading-snug text-[#EFE6D2]/82 m-0">
                      {note.caption}
                    </p>
                  </motion.li>
                ))}
              </motion.ul>
            ) : (
              <motion.p
                key="waiting-line"
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="poster-note text-xl text-[#EFE6D2]/70 border-b border-dashed border-[#EFE6D2]/25 pb-1 m-0"
              >
                {hasUserTyped ? firstSignal.typingHint : firstSignal.idleHint}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Desk scene + flat engraved laptop */}
        <div
          ref={interactiveRef}
          data-first-signal-interactive
          className="relative w-full max-w-4xl pt-4 sm:pt-8"
        >
          <div className="pointer-events-none hidden md:block absolute -top-6 right-8 z-0 opacity-90">
            <NightWindowSvg className="w-28 h-36" />
          </div>
          <div className="pointer-events-none hidden sm:block absolute -top-2 left-0 z-10 opacity-90">
            <DeskLampSvg className="w-28 h-36" />
          </div>

          <div className="relative z-20 mx-auto w-full max-w-2xl">
            {/* Screen frame */}
            <div className="border border-[#EFE6D2]/30 bg-[#100D0B] p-3 sm:p-5">
              {/* Editor chrome */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[#EFE6D2]/16">
                <span className="poster-body text-[14px] font-semibold tracking-[0.12em] uppercase text-[#F7C843]">
                  {firstSignal.terminalLabel}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-cursor="clear"
                    onClick={handleClear}
                    className="poster-btn-secondary py-1.5 px-3.5"
                  >
                    {firstSignal.clearLabel}
                  </button>
                  <button
                    type="button"
                    data-cursor="run"
                    onClick={() => triggerRun()}
                    className="poster-btn-primary py-1.5 px-4"
                  >
                    {hasRun ? firstSignal.rerunLabel : firstSignal.runLabel}
                  </button>
                </div>
              </div>

              {/* Focusable terminal line */}
              <div
                role="textbox"
                tabIndex={0}
                aria-label="Interactive code line. Type with your keyboard or tap the keys below, then press Enter or Run."
                className="min-h-[48px] bg-[#15110F] border border-[#E8862E]/50 px-3.5 py-2.5 flex items-center gap-2.5 font-mono text-[16px] text-[#EFE6D2] break-all"
              >
                <span className="text-[#F7C843] shrink-0" aria-hidden="true">
                  {firstSignal.terminalPrompt}
                </span>
                <span className="min-w-0">
                  {code || (
                    <span className="text-[#EFE6D2]/45 italic poster-body text-[15px]">
                      type a line…
                    </span>
                  )}
                  <span
                    className="terminal-cursor inline-block w-[7px] h-4 bg-[#F7C843] align-middle ml-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <div className="mt-3 min-h-[26px] poster-body text-[15px] flex flex-wrap items-center gap-2">
                {terminalNote ? (
                  <>
                    <span className="uppercase tracking-[0.12em] text-[14px] font-semibold text-[#3E8C84]">
                      {firstSignal.outputPrefix}
                    </span>
                    <span className="text-[#EFE6D2]/90">{terminalNote}</span>
                  </>
                ) : (
                  <span className="poster-note text-xl text-[#EFE6D2]/72">
                    {hasUserTyped ? firstSignal.typingHint : firstSignal.idleHint}
                  </span>
                )}
              </div>
            </div>

            {/* Flat engraved keyboard tray */}
            <div className="border border-t-0 border-[#EFE6D2]/22 bg-[#1E1815] px-2 sm:px-5 pt-4 pb-5">
              <div className="flex flex-col gap-1.5 sm:gap-2 select-none" role="group" aria-label="On-screen keyboard">
                {KEY_ROWS.map((row, rowIndex) => (
                  <div key={rowIndex} className="flex items-center justify-center gap-1 sm:gap-1.5">
                    {row.map((keyChar) => {
                      const isPressed = pressedKey === normalizeKeyToken(keyChar);
                      return (
                        <button
                          key={keyChar}
                          type="button"
                          data-cursor="key"
                          data-pressed={isPressed ? 'true' : 'false'}
                          onClick={() => appendChar(keyChar.toLowerCase(), true)}
                          aria-label={`Type ${keyChar}`}
                          className="desk-key poster-body text-[14px] font-semibold h-9 sm:h-10 min-w-0 flex-1 max-w-[46px] flex items-center justify-center cursor-pointer px-0.5"
                        >
                          {keyChar}
                        </button>
                      );
                    })}
                  </div>
                ))}

                <div className="flex items-center justify-center gap-1.5 sm:gap-2 mt-0.5">
                  <button
                    type="button"
                    data-cursor="space"
                    data-pressed={pressedKey === 'SPACE' ? 'true' : 'false'}
                    onClick={() => appendChar(' ', true)}
                    aria-label="Type space"
                    className="desk-key poster-body text-[14px] font-semibold tracking-[0.1em] uppercase h-9 sm:h-10 flex-[3] max-w-[220px] flex items-center justify-center cursor-pointer"
                  >
                    Space
                  </button>
                  <button
                    type="button"
                    data-cursor="delete"
                    data-pressed={pressedKey === 'BACKSPACE' ? 'true' : 'false'}
                    onClick={() => handleBackspace(true)}
                    aria-label="Backspace"
                    className="desk-key poster-body text-[14px] font-semibold tracking-[0.1em] uppercase h-9 sm:h-10 flex-1 max-w-[78px] flex items-center justify-center cursor-pointer"
                  >
                    Del
                  </button>
                  <button
                    type="button"
                    data-cursor="run"
                    data-pressed={pressedKey === 'ENTER' ? 'true' : 'false'}
                    onClick={() => {
                      setHasUserTyped(true);
                      triggerRun();
                    }}
                    className="desk-key poster-body text-[14px] font-bold tracking-[0.12em] uppercase h-9 sm:h-10 flex-[1.5] max-w-[116px] flex items-center justify-center cursor-pointer border-[#F7C843] text-[#F7C843]"
                  >
                    Run
                  </button>
                </div>
              </div>
            </div>

            {/* Study desk horizon line & minimal engraved props */}
            <div className="relative h-px bg-[#EFE6D2]/30 mt-0 -mx-2 sm:-mx-8" aria-hidden="true">
              <div className="hidden sm:block absolute left-8 bottom-0">
                <SteelTumblerSvg className="w-11 h-15" />
              </div>
              <div className="hidden md:block absolute right-24 bottom-0">
                <PenCupSvg className="w-11 h-15" />
              </div>
              <div className="hidden sm:block absolute right-6 bottom-0">
                <MiniPlantSvg className="w-12 h-15" />
              </div>
            </div>

            <div className="flex sm:hidden items-end justify-center gap-6 mt-4" aria-hidden="true">
              <SteelTumblerSvg className="w-10 h-14" />
              <PenCupSvg className="w-10 h-14" />
              <MiniPlantSvg className="w-10 h-14" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
