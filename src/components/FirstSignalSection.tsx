import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT, type StoryNote } from '../content';
import {
  DeskLampSvg,
  MiniPlantSvg,
  NightWindowSvg,
  PaperPinSvg,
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
const IDLE_DELAY_MS = 6000; // Spec: idle 6s -> types by itself

function normalizeKeyToken(char: string): string {
  if (char === ' ') return 'SPACE';
  if (char === 'Backspace') return 'BACKSPACE';
  if (char === 'Enter') return 'ENTER';
  return char.toUpperCase();
}

function getPinColor(accent: StoryNote['accent']): string {
  switch (accent) {
    case 'yellow':
      return '#F7C843';
    case 'teal':
      return '#3E8C84';
    case 'saffron':
      return '#E0452F';
  }
}

function getNoteTilt(idx: number): string {
  if (idx === 0) return 'md:-rotate-[1.4deg]';
  if (idx === 1) return 'md:rotate-[0.9deg]';
  return 'md:-rotate-[1.1deg]';
}

/**
 * SECTION 1 — ABOUT (per sections-spec.md)
 * - 1280px: heading 100px (Rozha One), one line 22px, body 18px, buttons 60px+.
 * - 375px: one column, heading clamp(48px, 13vw, 100px), no sideways scroll.
 * - Night desk: laptop 65% width (832px at 1280px), window with seven hills, steel tumbler, lamp.
 * - Keys >= 48px, pressed key dips (<0.1s reaction).
 * - Physical keyboard captures keys ONLY while the desk is focused.
 * - Press Run: lamp brightens & 3 large paper notes pin up one by one (who I am, what I study, NARL).
 * - Idle 6s: types by itself and runs.
 */
export function FirstSignalSection({ prefersReducedMotion }: FirstSignalSectionProps) {
  const { firstSignal } = SITE_CONTENT;

  const sectionRef = useRef<HTMLElement | null>(null);
  const interactiveRef = useRef<HTMLDivElement | null>(null);
  const autoIndexRef = useRef(0);
  const pressTimerRef = useRef<number | null>(null);
  const idleStartTimerRef = useRef<number | null>(null);
  const hasAutoRunRef = useRef(false);

  const [code, setCode] = useState(() =>
    prefersReducedMotion ? firstSignal.autoTypeLine : '',
  );
  const [hasUserTyped, setHasUserTyped] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [idleTriggered, setIdleTriggered] = useState(false);
  const [autoDone, setAutoDone] = useState(prefersReducedMotion);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [hasRun, setHasRun] = useState(prefersReducedMotion);
  const [deskFocused, setDeskFocused] = useState(false);
  const [terminalNote, setTerminalNote] = useState<string>(
    prefersReducedMotion ? firstSignal.outputMessage : '',
  );

  const flashKey = useCallback((token: string) => {
    setPressedKey(token);
    if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => setPressedKey(null), 110);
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

  const handleSkipToNotes = useCallback(() => {
    setHasUserTyped(true);
    setCode(firstSignal.autoTypeLine);
    setHasRun(true);
    setBurstKey((k) => k + 1);
    setTerminalNote(firstSignal.outputMessage);
  }, [firstSignal.autoTypeLine, firstSignal.outputMessage]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsInView(entries[0].isIntersecting);
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Spec: Idle 6s -> starts typing by itself
  useEffect(() => {
    if (prefersReducedMotion || !isInView || hasUserTyped || idleTriggered || hasRun) return;
    idleStartTimerRef.current = window.setTimeout(() => {
      setIdleTriggered(true);
    }, IDLE_DELAY_MS);
    return () => {
      if (idleStartTimerRef.current) window.clearTimeout(idleStartTimerRef.current);
    };
  }, [prefersReducedMotion, isInView, hasUserTyped, idleTriggered, hasRun]);

  // Self-type after 6s idle
  useEffect(() => {
    if (prefersReducedMotion || !idleTriggered || hasUserTyped || autoDone || !isInView) return;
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
      const delay = nextChar === ' ' ? 130 : 72 + (autoIndexRef.current % 3) * 20;
      timerId = window.setTimeout(typeNext, delay);
    };

    timerId = window.setTimeout(typeNext, 120);
    return () => window.clearTimeout(timerId);
  }, [prefersReducedMotion, idleTriggered, hasUserTyped, autoDone, isInView, firstSignal.autoTypeLine, flashKey]);

  // Auto-run once auto-typing finishes
  useEffect(() => {
    if (prefersReducedMotion || !autoDone || !idleTriggered || hasUserTyped || hasAutoRunRef.current || !isInView) {
      return;
    }
    const timerId = window.setTimeout(() => {
      hasAutoRunRef.current = true;
      setHasRun(true);
      setBurstKey((k) => k + 1);
      setTerminalNote(firstSignal.outputMessage);
    }, 450);
    return () => window.clearTimeout(timerId);
  }, [prefersReducedMotion, autoDone, idleTriggered, hasUserTyped, isInView, firstSignal.outputMessage]);

  // Physical keyboard listens ONLY while the desk/laptop is focused
  useEffect(() => {
    const container = interactiveRef.current;
    if (!container) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const active = document.activeElement;
      if (!(active instanceof Node) || !container.contains(active)) return;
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
        event.preventDefault();
        handleBackspace(true);
        return;
      }

      if (event.key === 'Enter') {
        if (active instanceof HTMLButtonElement) return;
        event.preventDefault();
        setHasUserTyped(true);
        triggerRun();
        return;
      }

      if (event.key === ' ') {
        if (active instanceof HTMLButtonElement) return;
        event.preventDefault();
        appendChar(' ', true);
        return;
      }

      if (event.key.length === 1) {
        appendChar(event.key, true);
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [appendChar, handleBackspace, triggerRun]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
      if (idleStartTimerRef.current) window.clearTimeout(idleStartTimerRef.current);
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
      {/* Subtle warm desk-lamp wash spreading over the whole wall when Run brightens the lamp */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: hasRun ? 1 : 0,
          background:
            'radial-gradient(ellipse 65% 52% at 24% 58%, rgba(247,200,67,0.14) 0%, rgba(232,134,46,0.06) 45%, transparent 78%)',
        }}
        aria-hidden="true"
      />

      {/* Header + Window looking out at the seven hills */}
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8 sm:mb-10">
          <header className="text-left max-w-2xl">
            <span className="poster-eyebrow block mb-2.5 text-[#F7C843]">
              {firstSignal.chapterBadge}
            </span>
            <h2
              id="heading-first-signal"
              className="poster-display text-[clamp(48px,13vw,100px)] leading-[0.95] text-[#EFE6D2] m-0"
            >
              {firstSignal.heading}
            </h2>
            <p className="mt-3 poster-body text-[18px] md:text-[22px] leading-[1.35] text-[#EFE6D2]/90 m-0">
              {firstSignal.subtitle}
            </p>
          </header>

          <div className="shrink-0 flex justify-center md:justify-end">
            <NightWindowSvg className="w-[240px] h-[158px] sm:w-[270px] sm:h-[178px] md:w-[290px] md:h-[190px]" />
          </div>
        </div>
      </div>

      {/* Desk stage: lamp + 65%-wide laptop + steel tumbler + 3 pinned paper notes */}
      <div className="relative z-10 w-full mt-2">
        <div
          ref={interactiveRef}
          data-first-signal-interactive
          onFocusCapture={() => setDeskFocused(true)}
          onBlurCapture={(e) => {
            if (!interactiveRef.current?.contains(e.relatedTarget as Node | null)) {
              setDeskFocused(false);
            }
          }}
          className="relative mx-auto w-full max-w-[1280px] px-2 sm:px-4 flex flex-col items-center"
        >
          {/* Lamp on the left grounded on the desk surface — brightens on Run! */}
          <div className="pointer-events-none hidden lg:block absolute left-4 bottom-[8px] z-20" aria-hidden="true">
            <DeskLampSvg className="w-40 h-52" bright={hasRun} />
          </div>

          {/* LARGE LAPTOP: exactly 65% width on 1280px desktop (832px) */}
          <div
            data-about-laptop
            className={`relative z-10 w-full md:w-[65vw] md:max-w-[832px] mx-auto transition-shadow duration-200 ${
              deskFocused ? 'ring-2 ring-[#F7C843]/70 ring-offset-4 ring-offset-[#15110F] rounded-[18px]' : ''
            }`}
          >
            {/* Lid / Screen */}
            <div className="rounded-t-[18px] border-[3px] border-[#EFE6D2]/44 bg-[#140F0D] p-2.5 sm:p-4 md:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              <div className="flex justify-center mb-2" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-[#3E8C84]/80 border border-[#EFE6D2]/30" />
              </div>

              <div className="border border-[#E8862E]/48 bg-[#1B1410] p-3 sm:p-5">
                {/* Editor bar + 60px+ action buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 mb-4 border-b border-[#EFE6D2]/18">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E0452F]" aria-hidden="true" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F7C843]" aria-hidden="true" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#3E8C84]" aria-hidden="true" />
                    <span className="poster-body text-[14px] font-semibold tracking-[0.1em] uppercase text-[#F7C843] ml-1">
                      {firstSignal.terminalLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!hasRun && (
                      <button
                        type="button"
                        data-about-skip
                        onClick={handleSkipToNotes}
                        className="poster-btn-secondary"
                        style={{ minHeight: '60px', fontSize: '15px', padding: '0 1rem' }}
                      >
                        Skip
                      </button>
                    )}
                    <button
                      type="button"
                      data-cursor="clear"
                      onClick={handleClear}
                      className="poster-btn-secondary"
                      style={{ minHeight: '60px', fontSize: '15px', padding: '0 1.1rem' }}
                    >
                      {firstSignal.clearLabel}
                    </button>
                    <button
                      type="button"
                      data-about-run
                      data-cursor="run"
                      onClick={() => {
                        setHasUserTyped(true);
                        triggerRun();
                      }}
                      className="poster-btn-primary"
                      style={{ minHeight: '60px', fontSize: '16px', padding: '0 1.4rem' }}
                    >
                      {hasRun ? firstSignal.rerunLabel : firstSignal.runLabel}
                    </button>
                  </div>
                </div>

                {/* Focusable terminal line */}
                <div
                  role="textbox"
                  tabIndex={0}
                  data-about-input
                  aria-label="Type any line while focused here, then press Enter or Run."
                  className="min-h-[56px] bg-[#120D0B] border-2 border-[#E8862E]/70 px-3 sm:px-3.5 py-2.5 flex items-center gap-2 font-mono text-[14.5px] sm:text-[18px] text-[#EFE6D2] break-words cursor-text"
                >
                  <span className="text-[#F7C843] shrink-0 font-bold" aria-hidden="true">
                    {firstSignal.terminalPrompt}
                  </span>
                  <span className="min-w-0">
                    {code || (
                      <span className="text-[#EFE6D2]/50 italic poster-body text-[18px]">
                        type any line…
                      </span>
                    )}
                    <span
                      className="terminal-cursor inline-block w-[8px] h-5 bg-[#F7C843] align-middle ml-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>

                {/* Live status */}
                <div className="mt-2.5 mb-4 min-h-[26px] poster-body text-[16px] flex flex-wrap items-center gap-2">
                  {terminalNote ? (
                    <>
                      <span className="uppercase tracking-[0.12em] text-[14px] font-bold text-[#3E8C84]">
                        {firstSignal.outputPrefix}:
                      </span>
                      <span className="text-[#EFE6D2]/92">{terminalNote}</span>
                    </>
                  ) : (
                    <span className="text-[#EFE6D2]/78">
                      {hasUserTyped ? firstSignal.typingHint : firstSignal.idleHint}
                    </span>
                  )}
                </div>

                {/* 3 LARGE PAPER NOTES pinned up one by one when Run is pressed */}
                <div className="min-h-[210px] flex items-stretch" aria-live="polite">
                  <AnimatePresence mode="popLayout">
                    {hasRun ? (
                      <motion.ul
                        key={burstKey}
                        data-story-notes
                        className="w-full grid grid-cols-1 md:grid-cols-3 gap-5 list-none m-0 p-0 pt-2"
                        initial={prefersReducedMotion ? false : 'hidden'}
                        animate="visible"
                        variants={{
                          hidden: {},
                          visible: {
                            transition: {
                              staggerChildren: prefersReducedMotion ? 0 : 0.22,
                            },
                          },
                        }}
                      >
                        {firstSignal.storyNotes.map((note, idx) => (
                          <motion.li
                            key={`${burstKey}-${note.id}`}
                            data-story-note
                            variants={
                              prefersReducedMotion
                                ? {
                                    hidden: { opacity: 1, y: 0, scale: 1 },
                                    visible: { opacity: 1, y: 0, scale: 1 },
                                  }
                                : {
                                    hidden: { opacity: 0, y: -22, scale: 0.94 },
                                    visible: {
                                      opacity: 1,
                                      y: 0,
                                      scale: 1,
                                      transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                                    },
                                  }
                            }
                            className={`relative bg-[#EFE6D2] text-[#15110F] border-2 border-[#15110F] shadow-[0_10px_24px_rgba(0,0,0,0.48)] pt-6 pb-5 px-4 flex flex-col gap-2 ${getNoteTilt(idx)}`}
                            style={{
                              backgroundImage:
                                'repeating-linear-gradient(-35deg, rgba(21,17,15,0.03) 0px, rgba(21,17,15,0.03) 1px, transparent 1px, transparent 7px)',
                            }}
                          >
                            {/* Thumbtack pin at top center */}
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2" aria-hidden="true">
                              <PaperPinSvg color={getPinColor(note.accent)} />
                            </div>
                            <span className="poster-body text-[14px] font-bold tracking-[0.1em] uppercase text-[#7A3E12]">
                              {note.label}
                            </span>
                            <h3 className="poster-display text-[26px] leading-[1.06] text-[#15110F] m-0">
                              {note.title}
                            </h3>
                            <p className="poster-body text-[18px] leading-[1.45] text-[#2B221D] m-0">
                              {note.body}
                            </p>
                          </motion.li>
                        ))}
                      </motion.ul>
                    ) : (
                      <motion.div
                        key="waiting-notes"
                        initial={{ opacity: 0.75 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="w-full border border-dashed border-[#EFE6D2]/30 bg-[#15110F]/65 flex flex-col items-center justify-center p-6 text-center gap-2"
                      >
                        <p className="poster-display text-[28px] text-[#EFE6D2]/88 m-0">
                          Ready to pin 3 notes
                        </p>
                        <p className="poster-body text-[18px] text-[#EFE6D2]/75 m-0">
                          Type a line and press Run — or watch it begin after 6 seconds.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Hinge */}
            <div className="h-3 mx-3 bg-[#0E0B0A] border-x-2 border-[#EFE6D2]/28" aria-hidden="true" />

            {/* Keyboard Deck (all keys >= 48px tall; pressed key dips instantly) */}
            <div className="rounded-b-[16px] border-[3px] border-t border-[#EFE6D2]/40 bg-[#221B17] px-1.5 sm:px-5 md:px-7 pt-4 pb-5 shadow-[0_18px_42px_rgba(0,0,0,0.62)]">
              <div className="flex flex-col gap-1.5 sm:gap-2 select-none" role="group" aria-label="On-screen keyboard">
                {KEY_ROWS.map((row, rowIndex) => (
                  <div key={rowIndex} className="flex items-center justify-center gap-[3px] sm:gap-1.5">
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
                          className="desk-key poster-body text-[15px] sm:text-[17px] font-bold h-12 sm:h-[52px] min-h-[48px] min-w-0 flex-1 max-w-[70px] flex items-center justify-center cursor-pointer px-0"
                        >
                          {keyChar}
                        </button>
                      );
                    })}
                  </div>
                ))}

                <div className="flex items-center justify-center gap-1.5 sm:gap-2 mt-1">
                  <button
                    type="button"
                    data-cursor="space"
                    data-pressed={pressedKey === 'SPACE' ? 'true' : 'false'}
                    onClick={() => appendChar(' ', true)}
                    aria-label="Type space"
                    className="desk-key poster-body text-[14px] sm:text-[15px] font-bold tracking-[0.1em] uppercase h-12 sm:h-[52px] min-h-[48px] flex-[3] max-w-[340px] flex items-center justify-center cursor-pointer"
                  >
                    Space
                  </button>
                  <button
                    type="button"
                    data-cursor="delete"
                    data-pressed={pressedKey === 'BACKSPACE' ? 'true' : 'false'}
                    onClick={() => handleBackspace(true)}
                    aria-label="Backspace"
                    className="desk-key poster-body text-[14px] sm:text-[15px] font-bold tracking-[0.1em] uppercase h-12 sm:h-[52px] min-h-[48px] flex-1 max-w-[120px] flex items-center justify-center cursor-pointer"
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
                    className="desk-key desk-key-run poster-body text-[15px] sm:text-[16px] font-bold tracking-[0.12em] uppercase h-12 sm:h-[52px] min-h-[48px] flex-[1.5] max-w-[180px] flex items-center justify-center cursor-pointer"
                  >
                    Run
                  </button>
                </div>
              </div>

              <div className="flex justify-center mt-4" aria-hidden="true">
                <div className="w-28 sm:w-40 h-2 rounded-full bg-[#140F0D] border border-[#EFE6D2]/22" />
              </div>
            </div>
          </div>

          {/* Desk surface plank & grounded steel tumbler / pen cup / plant */}
          <div className="relative w-full max-w-[1160px] mt-0" aria-hidden="true">
            <div className="hidden lg:block absolute right-[104px] bottom-full mb-0">
              <SteelTumblerSvg className="w-11 h-[60px]" />
            </div>
            <div className="hidden lg:block absolute right-[54px] bottom-full mb-0">
              <PenCupSvg className="w-10 h-[56px]" />
            </div>
            <div className="hidden lg:block absolute right-[4px] bottom-full mb-0">
              <MiniPlantSvg className="w-11 h-[60px]" />
            </div>
            <div className="h-4 w-full bg-[#2A1D16] border-t-2 border-b border-[#EFE6D2]/35 shadow-[0_12px_28px_rgba(0,0,0,0.5)]" />
          </div>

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
