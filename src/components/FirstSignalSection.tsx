import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT, type StoryNote } from '../content';
import {
  DeskLampSvg,
  MiniPlantSvg,
  NightWindowSvg,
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

function getAccentClasses(accent: StoryNote['accent']) {
  switch (accent) {
    case 'yellow':
      return {
        border: 'border-[#F7C843]',
        topBar: 'bg-[#F7C843]',
        eyebrow: 'text-[#F7C843]',
      };
    case 'saffron':
      return {
        border: 'border-[#E8862E]',
        topBar: 'bg-[#E8862E]',
        eyebrow: 'text-[#E8862E]',
      };
    case 'teal':
      return {
        border: 'border-[#3E8C84]',
        topBar: 'bg-[#3E8C84]',
        eyebrow: 'text-[#3E8C84]',
      };
  }
}

/**
 * SECTION 2 — ABOUT ("First signal")
 * - Heading 100px desktop, one short 20px line below.
 * - Full warm room desk scene with window showing the rounded Tirumala hills.
 * - Large illustrated laptop filling >= 60% of desktop viewport width (max-w-[920px] ≈ 72% at 1280px).
 * - On-screen keys >= 48px tall.
 * - Visitor types & presses Run → 3 big real-story notes appear inside the laptop screen.
 * - Auto-plays itself gently if nobody types; stops on any visitor input.
 */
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
      { threshold: 0.22 },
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
      const delay = nextChar === ' ' ? 140 : 75 + (autoIndexRef.current % 3) * 20;
      timerId = window.setTimeout(typeNext, delay);
    };

    timerId = window.setTimeout(typeNext, autoIndexRef.current === 0 ? 450 : 95);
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
    }, 550);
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
      className="band-first-signal relative w-full py-20 sm:py-28 overflow-x-clip"
    >
      {/* Top header + wall window grouped cleanly in one scene */}
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8 sm:mb-10">
          <header className="text-left max-w-2xl">
            <span className="poster-eyebrow block mb-2.5 text-[#F7C843]">
              {firstSignal.chapterBadge}
            </span>
            <h2
              id="heading-first-signal"
              className="poster-display text-[clamp(3rem,8.4vw,6.25rem)] leading-[0.95] text-[#EFE6D2] m-0"
            >
              {firstSignal.heading}
            </h2>
            <p className="mt-3 poster-body text-[18px] sm:text-[20px] leading-[1.4] text-[#EFE6D2]/90 m-0">
              {firstSignal.subtitle}
            </p>
          </header>

          {/* Large wall window showing the rounded Tirumala hills outside */}
          <div className="shrink-0 flex justify-center md:justify-end">
            <NightWindowSvg className="w-[240px] h-[158px] sm:w-[270px] sm:h-[178px] md:w-[290px] md:h-[190px]" />
          </div>
        </div>
      </div>

      {/* Full-width desk stage holding the LARGE laptop (>= 60% of 1280px viewport) */}
      <div className="relative w-full mt-2">
        <div
          ref={interactiveRef}
          data-first-signal-interactive
          className="relative mx-auto w-full max-w-[1240px] px-2 sm:px-6 flex flex-col items-center"
        >
          {/* Desk lamp grounded on the left side of the desk surface */}
          <div
            className="pointer-events-none hidden lg:block absolute left-4 bottom-[8px] z-20 opacity-95"
            aria-hidden="true"
          >
            <DeskLampSvg className="w-36 h-48" />
          </div>

          {/* LARGE ILLUSTRATED LAPTOP (w-full max-w-[920px] ≈ 72% width at 1280px) */}
          <div
            data-about-laptop
            className="relative z-10 w-full max-w-[920px] mx-auto"
          >
            {/* Laptop Lid / Screen Bezel */}
            <div className="rounded-t-[18px] border-[3px] border-[#EFE6D2]/42 bg-[#140F0D] p-2.5 sm:p-4 md:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              {/* Camera dot */}
              <div className="flex justify-center mb-2" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-[#3E8C84]/75 border border-[#EFE6D2]/30" />
              </div>

              {/* Inner Warm Screen Surface */}
              <div className="border border-[#E8862E]/45 bg-[#1B1410] p-3 sm:p-5 md:p-6">
                {/* Editor Chrome */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#EFE6D2]/18">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E0452F]" aria-hidden="true" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F7C843]" aria-hidden="true" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#3E8C84]" aria-hidden="true" />
                    <span className="poster-body text-[14px] font-semibold tracking-[0.1em] uppercase text-[#F7C843] ml-1">
                      {firstSignal.terminalLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-cursor="clear"
                      onClick={handleClear}
                      className="poster-btn-secondary py-2 px-3.5 text-[14px]"
                    >
                      {firstSignal.clearLabel}
                    </button>
                    <button
                      type="button"
                      data-cursor="run"
                      onClick={() => triggerRun()}
                      className="poster-btn-primary py-2 px-4 text-[14px]"
                    >
                      {hasRun ? firstSignal.rerunLabel : firstSignal.runLabel}
                    </button>
                  </div>
                </div>

                {/* Live focusable code line */}
                <div
                  role="textbox"
                  tabIndex={0}
                  aria-label="Interactive code line. Type with your keyboard or tap the keys below, then press Enter or Run."
                  className="min-h-[52px] bg-[#120D0B] border-2 border-[#E8862E]/65 px-3.5 py-2.5 flex items-center gap-2.5 font-mono text-[16px] sm:text-[18px] text-[#EFE6D2] break-all"
                >
                  <span className="text-[#F7C843] shrink-0 font-bold" aria-hidden="true">
                    {firstSignal.terminalPrompt}
                  </span>
                  <span className="min-w-0">
                    {code || (
                      <span className="text-[#EFE6D2]/48 italic poster-body text-[17px]">
                        type a line…
                      </span>
                    )}
                    <span
                      className="terminal-cursor inline-block w-[8px] h-5 bg-[#F7C843] align-middle ml-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>

                {/* Status line */}
                <div className="mt-2.5 mb-4 min-h-[24px] poster-body text-[15px] flex flex-wrap items-center gap-2">
                  {terminalNote ? (
                    <>
                      <span className="uppercase tracking-[0.12em] text-[14px] font-bold text-[#3E8C84]">
                        {firstSignal.outputPrefix}:
                      </span>
                      <span className="text-[#EFE6D2]/92">{terminalNote}</span>
                    </>
                  ) : (
                    <span className="poster-body text-[15px] text-[#EFE6D2]/75">
                      {hasUserTyped ? firstSignal.typingHint : firstSignal.idleHint}
                    </span>
                  )}
                </div>

                {/* 3 BIG REAL-STORY NOTES revealed inside the laptop screen on Run */}
                <div className="min-h-[190px] flex items-stretch" aria-live="polite">
                  <AnimatePresence mode="popLayout">
                    {hasRun ? (
                      <motion.ul
                        key={burstKey}
                        data-story-notes
                        className="w-full grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4 list-none m-0 p-0"
                        initial={prefersReducedMotion ? false : 'hidden'}
                        animate="visible"
                        variants={{
                          hidden: {},
                          visible: {
                            transition: {
                              staggerChildren: prefersReducedMotion ? 0 : 0.08,
                            },
                          },
                        }}
                      >
                        {firstSignal.storyNotes.map((note) => {
                          const accent = getAccentClasses(note.accent);
                          return (
                            <motion.li
                              key={`${burstKey}-${note.id}`}
                              data-story-note
                              variants={
                                prefersReducedMotion
                                  ? {
                                      hidden: { opacity: 1, y: 0 },
                                      visible: { opacity: 1, y: 0 },
                                    }
                                  : {
                                      hidden: { opacity: 0, y: 18 },
                                      visible: {
                                        opacity: 1,
                                        y: 0,
                                        transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                                      },
                                    }
                              }
                              className={`bg-[#15110F] border-2 ${accent.border} flex flex-col overflow-hidden`}
                            >
                              <div className={`h-1.5 w-full ${accent.topBar}`} aria-hidden="true" />
                              <div className="p-4 sm:p-5 flex flex-col gap-2">
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className={`poster-body text-[14px] font-bold tracking-[0.1em] uppercase ${accent.eyebrow}`}>
                                    {note.label}
                                  </span>
                                  <span className="poster-display text-[22px] leading-none text-[#EFE6D2]/40">
                                    {note.number}
                                  </span>
                                </div>
                                <h3 className="poster-display text-[28px] leading-[1.08] text-[#EFE6D2] m-0">
                                  {note.title}
                                </h3>
                                <p className="poster-body text-[17px] leading-[1.5] text-[#EFE6D2]/88 m-0">
                                  {note.body}
                                </p>
                              </div>
                            </motion.li>
                          );
                        })}
                      </motion.ul>
                    ) : (
                      <motion.div
                        key="waiting-notes"
                        initial={{ opacity: 0.7 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="w-full border border-dashed border-[#EFE6D2]/28 bg-[#15110F]/60 flex flex-col items-center justify-center p-6 text-center gap-2"
                      >
                        <p className="poster-display text-[26px] text-[#EFE6D2]/85 m-0">
                          Ready to run
                        </p>
                        <p className="poster-body text-[17px] text-[#EFE6D2]/72 m-0">
                          Press the yellow Run key to open 3 notes about me.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Laptop Hinge */}
            <div className="h-3 mx-3 bg-[#0E0B0A] border-x-2 border-[#EFE6D2]/28" aria-hidden="true" />

            {/* Laptop Keyboard Deck (keys >= 48px tall on every viewport!) */}
            <div className="rounded-b-[16px] border-[3px] border-t border-[#EFE6D2]/38 bg-[#221B17] px-1.5 sm:px-6 md:px-8 pt-4 pb-5 shadow-[0_18px_42px_rgba(0,0,0,0.62)]">
              <div
                className="flex flex-col gap-1.5 sm:gap-2 select-none"
                role="group"
                aria-label="On-screen keyboard"
              >
                {KEY_ROWS.map((row, rowIndex) => (
                  <div
                    key={rowIndex}
                    className="flex items-center justify-center gap-[3px] sm:gap-2"
                  >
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
                          className="desk-key poster-body text-[15px] sm:text-[17px] font-bold h-12 sm:h-[52px] min-h-[48px] min-w-0 flex-1 max-w-[78px] flex items-center justify-center cursor-pointer px-0"
                        >
                          {keyChar}
                        </button>
                      );
                    })}
                  </div>
                ))}

                {/* Bottom Action Row */}
                <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 mt-1">
                  <button
                    type="button"
                    data-cursor="space"
                    data-pressed={pressedKey === 'SPACE' ? 'true' : 'false'}
                    onClick={() => appendChar(' ', true)}
                    aria-label="Type space"
                    className="desk-key poster-body text-[14px] sm:text-[15px] font-bold tracking-[0.1em] uppercase h-12 sm:h-[52px] min-h-[48px] flex-[3] max-w-[380px] flex items-center justify-center cursor-pointer"
                  >
                    Space
                  </button>
                  <button
                    type="button"
                    data-cursor="delete"
                    data-pressed={pressedKey === 'BACKSPACE' ? 'true' : 'false'}
                    onClick={() => handleBackspace(true)}
                    aria-label="Backspace"
                    className="desk-key poster-body text-[14px] sm:text-[15px] font-bold tracking-[0.1em] uppercase h-12 sm:h-[52px] min-h-[48px] flex-1 max-w-[132px] flex items-center justify-center cursor-pointer"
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
                    className="desk-key desk-key-run poster-body text-[15px] sm:text-[16px] font-bold tracking-[0.12em] uppercase h-12 sm:h-[52px] min-h-[48px] flex-[1.5] max-w-[190px] flex items-center justify-center cursor-pointer"
                  >
                    Run
                  </button>
                </div>
              </div>

              {/* Subtle trackpad notch */}
              <div className="flex justify-center mt-4" aria-hidden="true">
                <div className="w-28 sm:w-40 h-2 rounded-full bg-[#140F0D] border border-[#EFE6D2]/22" />
              </div>
            </div>
          </div>

          {/* Desk surface plank & warm props */}
          <div className="relative w-full max-w-[1160px] mt-0" aria-hidden="true">
            <div className="hidden lg:block absolute right-28 bottom-full mb-0">
              <SteelTumblerSvg className="w-11 h-[60px]" />
            </div>
            <div className="hidden lg:block absolute right-14 bottom-full mb-0">
              <PenCupSvg className="w-11 h-[60px]" />
            </div>
            <div className="hidden lg:block absolute right-1 bottom-full mb-0">
              <MiniPlantSvg className="w-12 h-16" />
            </div>
            <div className="h-4 w-full bg-[#2A1D16] border-t-2 border-b border-[#EFE6D2]/35 shadow-[0_12px_28px_rgba(0,0,0,0.5)]" />
          </div>

          {/* Mobile/tablet props row neatly tucked under desk edge */}
          <div className="flex lg:hidden items-end justify-center gap-8 mt-5" aria-hidden="true">
            <SteelTumblerSvg className="w-10 h-14" />
            <PenCupSvg className="w-10 h-14" />
            <MiniPlantSvg className="w-11 h-14" />
          </div>
        </div>
      </div>
    </section>
  );
}
