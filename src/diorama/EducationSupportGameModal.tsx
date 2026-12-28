import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatStarRow } from './cityScore';

type GamePhase = 'start' | 'playing' | 'end';
type EduRole = 'Volunteer' | 'Expert' | 'Sponsor';

interface ChildCase {
  id: 'aisha' | 'mateo' | 'priya';
  name: string;
  age: number;
  place: string;
  level: string;
  goal: string;
  need: string;
  pickCount: 1 | 2;
  correctRoles: EduRole[];
  successReason: string;
  wrongReason: string;
}

/**
 * Sample profiles sourced directly from github.com/Silpika29/eduforall-global
 * (src/lib/children-data.ts) and roles from src/components/edu/Roles.tsx.
 */
const CHILD_CASES: ChildCase[] = [
  {
    id: 'aisha',
    name: 'Aisha',
    age: 11,
    place: 'Nairobi, Kenya',
    level: 'Grade 5 · Reading',
    goal: 'Become a marine biologist',
    need: 'English mentor',
    pickCount: 1,
    correctRoles: ['Volunteer'],
    successReason: 'Volunteers mentor 1-on-1, lead study groups, and track child growth.',
    wrongReason: 'Aisha needs an English mentor for 1-on-1 reading — pick Volunteer.',
  },
  {
    id: 'mateo',
    name: 'Mateo',
    age: 9,
    place: 'Lima, Peru',
    level: 'Grade 3 · Math',
    goal: 'Build flying machines',
    need: 'Math expert · Tablet',
    pickCount: 2,
    correctRoles: ['Expert', 'Sponsor'],
    successReason: 'Experts share subject knowledge; Sponsors fund a child’s year and learning tablet.',
    wrongReason: 'Mateo needs both Expert (Math curriculum) and Sponsor (tablet funding).',
  },
  {
    id: 'priya',
    name: 'Priya',
    age: 13,
    place: 'Dhaka, Bangladesh',
    level: 'Grade 7 · STEM',
    goal: 'Engineer for clean water',
    need: 'Career mentor',
    pickCount: 1,
    correctRoles: ['Expert'],
    successReason: 'Experts provide career guidance, train volunteers, and build curriculums.',
    wrongReason: 'Priya needs career guidance — pick Expert.',
  },
];

const ROLE_OPTIONS: Array<{ id: EduRole; short: string; color: string }> = [
  { id: 'Volunteer', short: 'Mentor 1-on-1 · Study groups', color: '#3E8C84' },
  { id: 'Expert', short: 'Curriculums · Career guidance', color: '#E8862E' },
  { id: 'Sponsor', short: 'Fund a year · Tablet & tools', color: '#E0452F' },
];

const REPO_URL = 'https://github.com/Silpika29/eduforall-global';

interface EducationSupportGameModalProps {
  open: boolean;
  onClose: () => void;
  bestStars: number;
  onRecordStars: (stars: number) => void;
  onNextProject: () => void;
}

export function EducationSupportGameModal({
  open,
  onClose,
  bestStars,
  onRecordStars,
  onNextProject,
}: EducationSupportGameModalProps) {
  const [phase, setPhase] = useState<GamePhase>('start');
  const [caseIdx, setCaseIdx] = useState(0);
  const [selected, setSelected] = useState<EduRole[]>([]);
  const [stars, setStars] = useState(0);
  const [missedCurrent, setMissedCurrent] = useState(false);
  const [connected, setConnected] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [tone, setTone] = useState<'none' | 'ok' | 'bad'>('none');
  const [shakeKey, setShakeKey] = useState(0);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const recordedRef = useRef(false);

  const current = CHILD_CASES[caseIdx];

  const clearTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const resetGame = useCallback((toPhase: GamePhase) => {
    clearTimer();
    recordedRef.current = false;
    setPhase(toPhase);
    setCaseIdx(0);
    setSelected([]);
    setStars(0);
    setMissedCurrent(false);
    setConnected(false);
    setFeedback('');
    setTone('none');
  }, []);

  const toggleRole = useCallback(
    (role: EduRole) => {
      if (phase !== 'playing' || connected) return;
      setSelected((prev) => {
        if (prev.includes(role)) return prev.filter((r) => r !== role);
        // For Pick 1 cards, swap cleanly; for Pick 2, allow up to 2 toggled roles
        if (current.pickCount === 1) return [role];
        if (prev.length >= 2) return [prev[1], role];
        return [...prev, role];
      });
    },
    [connected, current.pickCount, phase],
  );

  const handleConnect = useCallback(() => {
    if (phase !== 'playing' || connected) return;
    if (selected.length !== current.pickCount) {
      setTone('bad');
      setFeedback(`Select ${current.pickCount} role${current.pickCount === 2 ? 's' : ''} before connecting.`);
      setShakeKey((k) => k + 1);
      return;
    }
    const right =
      current.correctRoles.length === selected.length &&
      current.correctRoles.every((r) => selected.includes(r));

    if (right) {
      if (!missedCurrent) setStars((s) => s + 1);
      setConnected(true);
      setTone('ok');
      setFeedback(
        missedCurrent
          ? `Connected! ${current.successReason} (No star — took more than one try.)`
          : `Connected on the first try! +1 star. ${current.successReason}`,
      );
      clearTimer();
      advanceTimerRef.current = window.setTimeout(() => {
        setConnected(false);
        setSelected([]);
        setMissedCurrent(false);
        setFeedback('');
        setTone('none');
        if (caseIdx + 1 >= CHILD_CASES.length) {
          setPhase('end');
        } else {
          setCaseIdx((i) => i + 1);
        }
      }, 1250);
    } else {
      setMissedCurrent(true);
      setTone('bad');
      setFeedback(current.wrongReason);
      setShakeKey((k) => k + 1);
    }
  }, [caseIdx, connected, current, missedCurrent, phase, selected]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing' || connected) return;
      if (e.key === '1') {
        e.preventDefault();
        toggleRole('Volunteer');
      } else if (e.key === '2') {
        e.preventDefault();
        toggleRole('Expert');
      } else if (e.key === '3') {
        e.preventDefault();
        toggleRole('Sponsor');
      } else if (e.key === 'Enter' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
        e.preventDefault();
        handleConnect();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [connected, handleConnect, open, phase, toggleRole]);

  useEffect(() => {
    if (!open) resetGame('start');
    return () => clearTimer();
  }, [open, resetGame]);

  useEffect(() => {
    if (phase !== 'end') return;
    if (!recordedRef.current) {
      recordedRef.current = true;
      onRecordStars(stars);
    }
  }, [onRecordStars, phase, stars]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edu-game-title"
          data-edu-game-modal
          className="fixed inset-0 z-[115] flex items-center justify-center sm:p-5"
        >
          <motion.button
            type="button"
            aria-label="Close Match the Thread game"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0E0B0A]/84 border-0 cursor-pointer"
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            data-edu-game-panel
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full h-full sm:w-[1000px] sm:h-[600px] bg-[#15110F] sm:border-2 border-[#E8862E] text-[#EFE6D2] flex flex-col justify-between p-4 sm:p-5 overflow-y-auto shadow-[0_24px_80px_rgba(0,0,0,0.82)] outline-none"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D2]/20 pb-2.5">
              <div>
                <span className="inline-block poster-body text-[14px] font-bold uppercase tracking-[0.12em] text-[#E8862E]">
                  Demo · Match the Thread
                </span>
                <h3 id="edu-game-title" className="poster-display text-[26px] sm:text-[30px] leading-none m-0">
                  Education Support
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {phase === 'playing' && (
                  <>
                    <span
                      data-edu-progress
                      className="border border-[#EFE6D2]/30 bg-[#1E1815] px-3 py-1.5 poster-body text-[16px] font-semibold"
                    >
                      Profile {caseIdx + 1} of {CHILD_CASES.length}
                    </span>
                    <span
                      data-edu-stars-hud
                      className="border border-[#F7C843]/55 bg-[#1E1815] px-3 py-1.5 poster-body text-[16px] font-semibold text-[#F7C843]"
                    >
                      ★ {stars}/{CHILD_CASES.length}
                    </span>
                  </>
                )}
                <button
                  type="button"
                  data-edu-close
                  onClick={onClose}
                  className="border border-[#EFE6D2]/35 bg-[#1E1815] hover:border-[#F7C843] text-[#EFE6D2] hover:text-[#F7C843] px-4 min-h-[48px] poster-body text-[16px] font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {phase === 'start' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-6">
                <span className="border border-[#F7C843]/60 bg-[#1E1815] px-3 py-1 poster-body text-[14px] font-bold uppercase tracking-[0.12em] text-[#F7C843]">
                  Sample profiles from the prototype
                </span>
                <p className="poster-display text-[clamp(28px,5vw,44px)] leading-tight m-0 max-w-xl">
                  Connect each learner to the right support role.
                </p>
                <p className="poster-body text-[18px] text-[#EFE6D2]/84 m-0 max-w-lg leading-relaxed">
                  One card needs two roles — toggle both before pressing Connect. Earn a star for each profile matched on the first try.
                </p>
                <button
                  type="button"
                  data-edu-start
                  onClick={() => resetGame('playing')}
                  className="poster-btn-primary min-h-[60px] px-9 text-[18px]"
                >
                  Start
                </button>
              </div>
            )}

            {phase === 'playing' && (
              <div className="flex-1 flex flex-col justify-between gap-3 py-3">
                {/* Sample profile card + glowing lantern thread indicator */}
                <div className="border-2 border-[#EFE6D2]/25 bg-[#1B1715] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="border border-[#3E8C84]/70 bg-[#15110F] px-2.5 py-0.5 poster-body text-[13px] font-bold uppercase tracking-wider text-[#6CE0D4]">
                        Sample profiles from the prototype
                      </span>
                      <span
                        data-edu-pick-badge
                        className={`px-2.5 py-0.5 poster-body text-[14px] font-bold uppercase tracking-wider ${
                          current.pickCount === 2
                            ? 'bg-[#F7C843] text-[#15110F]'
                            : 'border border-[#EFE6D2]/35 text-[#EFE6D2]'
                        }`}
                      >
                        Pick {current.pickCount}
                      </span>
                    </div>
                    <p data-edu-child-name className="poster-display text-[28px] sm:text-[32px] leading-tight m-0 text-[#EFE6D2]">
                      {current.name} <span className="poster-body text-[18px] font-normal text-[#EFE6D2]/75">({current.age}, {current.place})</span>
                    </p>
                    <p className="poster-body text-[18px] text-[#EFE6D2]/86 m-0">
                      {current.level} · Goal: {current.goal}
                    </p>
                    <p className="poster-body text-[18px] font-bold text-[#F7C843] m-0">
                      Need: {current.need}
                    </p>
                  </div>

                  {/* Lantern thread status SVG */}
                  <svg viewBox="0 0 180 76" className="w-[160px] h-[68px] shrink-0 hidden sm:block" aria-hidden="true">
                    {ROLE_OPTIONS.map((r, i) => {
                      const active = selected.includes(r.id);
                      const y = 14 + i * 24;
                      return (
                        <g key={r.id}>
                          <circle cx="16" cy={y} r="7" fill={active ? r.color : '#3A322D'} />
                          <path
                            d={`M23 ${y} Q90 ${y} 142 38`}
                            stroke={connected && active ? '#F7C843' : active ? r.color : '#3A322D'}
                            strokeWidth={connected && active ? 4 : active ? 2.5 : 1.5}
                            fill="none"
                          />
                        </g>
                      );
                    })}
                    <circle cx="152" cy="38" r={connected ? 18 : 13} fill={connected ? '#F7C843' : '#6A5638'} opacity={connected ? 0.35 : 0.25} />
                    <circle cx="152" cy="38" r="10" fill={connected ? '#F7C843' : '#C6A364'} />
                  </svg>
                </div>

                {/* Role toggle cards + Connect button */}
                <motion.div
                  key={`${caseIdx}-${shakeKey}`}
                  animate={shakeKey > 0 && tone === 'bad' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.34 }}
                  className="flex flex-col gap-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {ROLE_OPTIONS.map((role, idx) => {
                      const isPicked = selected.includes(role.id);
                      return (
                        <button
                          key={role.id}
                          type="button"
                          data-edu-role={role.id}
                          aria-pressed={isPicked}
                          onClick={() => toggleRole(role.id)}
                          className={`min-h-[60px] px-4 py-3 text-left border-2 cursor-pointer transition-colors ${
                            isPicked
                              ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                              : 'border-[#EFE6D2]/32 bg-[#1E1815] text-[#EFE6D2] hover:border-[#F7C843]'
                          }`}
                        >
                          <p className="poster-body text-[18px] font-bold m-0">
                            <span className={isPicked ? 'text-[#15110F]/70 mr-1.5' : 'text-[#F7C843] mr-1.5'}>
                              {idx + 1}.
                            </span>
                            {role.id}
                          </p>
                          <p className={`poster-body text-[14px] m-0 mt-0.5 ${isPicked ? 'text-[#15110F]/85' : 'text-[#EFE6D2]/75'}`}>
                            {role.short}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      data-edu-connect
                      onClick={handleConnect}
                      className="poster-btn-primary min-h-[60px] px-8 text-[18px]"
                    >
                      Connect ({selected.length}/{current.pickCount})
                    </button>
                    <span className="poster-body text-[15px] text-[#EFE6D2]/68">
                      Keys 1–3 toggle · Connect or Enter · Esc to close
                    </span>
                  </div>
                </motion.div>

                <p
                  data-edu-feedback
                  aria-live="polite"
                  className={`poster-body text-[18px] font-semibold m-0 min-h-[28px] border-t border-[#EFE6D2]/15 pt-2 ${
                    tone === 'ok'
                      ? 'text-[#6FE3A8]'
                      : tone === 'bad'
                        ? 'text-[#FF8573]'
                        : 'text-[#EFE6D2]/70'
                  }`}
                >
                  {feedback || 'Match on the first try to earn a star.'}
                </p>
              </div>
            )}

            {phase === 'end' && (
              <div
                data-edu-end-card
                className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-4"
              >
                <span className="border border-[#3E8C84]/70 bg-[#1E1815] px-3 py-1 poster-body text-[14px] font-bold uppercase tracking-[0.12em] text-[#6CE0D4]">
                  Sample profiles from the prototype
                </span>
                <p
                  data-edu-end-stars
                  aria-label={`${stars} of 3 stars`}
                  className="poster-body text-[28px] tracking-[0.14em] text-[#F7C843] m-0"
                >
                  {formatStarRow(stars)}
                  <span className="ml-2 text-[14px] tracking-normal text-[#EFE6D2]/75">
                    Best {Math.max(bestStars, stars)}/3
                  </span>
                </p>
                <h4 className="poster-display text-[36px] sm:text-[44px] leading-none m-0">
                  {stars}/3 first-try matches
                </h4>
                <p className="poster-body text-[18px] text-[#EFE6D2]/86 max-w-xl m-0">
                  eduforall-global pairs React, TypeScript, Vite, and Supabase role-based dashboards for volunteers, experts, and sponsors.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    data-edu-replay
                    onClick={() => resetGame('playing')}
                    className="poster-btn-primary min-h-[60px] px-7 text-[18px]"
                  >
                    Play again
                  </button>
                  <button
                    type="button"
                    data-next-project="education-support"
                    onClick={onNextProject}
                    className="poster-btn-secondary min-h-[60px] px-7 text-[18px]"
                  >
                    Next project
                  </button>
                  <a
                    href={REPO_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="poster-btn-secondary no-underline min-h-[60px] px-7 text-[18px]"
                  >
                    GitHub
                  </a>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
