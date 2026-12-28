import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatStarRow } from './cityScore';

type GamePhase = 'start' | 'playing' | 'end';
type StoryStage = 'meet' | 'walk' | 'expert' | 'sponsor' | 'classroom';
type ExpertId = 'science' | 'robots' | 'code';
type SponsorChoice = 'suggestion' | 'materials' | 'money';

interface ChildStory {
  id: 'aisha' | 'mateo' | 'priya';
  name: string;
  age: number;
  place: string;
  level: string;
  interests: string[];
  goal: string;
  shirtColor: string;
  correctExpert: ExpertId;
  wrongHint: string;
}

/**
 * Sample profiles sourced directly from github.com/Silpika29/eduforall-global
 * (src/lib/children-data.ts). Concept demo — not real children.
 */
const CHILD_STORIES: ChildStory[] = [
  {
    id: 'aisha',
    name: 'Aisha',
    age: 11,
    place: 'Nairobi, Kenya',
    level: 'Grade 5 · Reading',
    interests: ['Stories', 'Science', 'Drawing'],
    goal: 'Become a marine biologist',
    shirtColor: '#3E8C84',
    correctExpert: 'science',
    wrongHint: 'Aisha’s interests are Stories, Science, and Drawing — try Science.',
  },
  {
    id: 'mateo',
    name: 'Mateo',
    age: 9,
    place: 'Lima, Peru',
    level: 'Grade 3 · Math',
    interests: ['Robots', 'Music', 'Football'],
    goal: 'Build flying machines',
    shirtColor: '#E8862E',
    correctExpert: 'robots',
    wrongHint: 'Mateo’s interests are Robots, Music, and Football — try Robots.',
  },
  {
    id: 'priya',
    name: 'Priya',
    age: 13,
    place: 'Dhaka, Bangladesh',
    level: 'Grade 7 · STEM',
    interests: ['Code', 'Stars', 'Poetry'],
    goal: 'Engineer for clean water',
    shirtColor: '#C96B7D',
    correctExpert: 'code',
    wrongHint: 'Priya’s interests are Code, Stars, and Poetry — try Code.',
  },
];

const EXPERT_CARDS: Array<{ id: ExpertId; title: string; subtitle: string }> = [
  { id: 'science', title: 'Science Expert', subtitle: 'Nature, oceans & experiments' },
  { id: 'robots', title: 'Robots Expert', subtitle: 'Simple machines & engineering' },
  { id: 'code', title: 'Code Expert', subtitle: 'Logic, loops & starter projects' },
];

const SPONSOR_CARDS: Array<{ id: SponsorChoice; title: string; objectLabel: string }> = [
  { id: 'suggestion', title: 'Suggestion', objectLabel: 'Advice note' },
  { id: 'materials', title: 'Study materials', objectLabel: 'Books & tablet' },
  { id: 'money', title: 'Money', objectLabel: 'School bag' },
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
  const [childIdx, setChildIdx] = useState(0);
  const [stage, setStage] = useState<StoryStage>('meet');
  const [stars, setStars] = useState(0);
  const [expertMissed, setExpertMissed] = useState(false);
  const [sponsorGift, setSponsorGift] = useState<SponsorChoice | null>(null);
  const [feedback, setFeedback] = useState('');
  const [tone, setTone] = useState<'none' | 'ok' | 'bad'>('none');
  const [shakeKey, setShakeKey] = useState(0);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const walkTimerRef = useRef<number | null>(null);
  const recordedRef = useRef(false);

  const child = CHILD_STORIES[childIdx];

  const clearTimers = () => {
    if (walkTimerRef.current !== null) {
      window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }
  };

  const resetGame = useCallback((toPhase: GamePhase) => {
    clearTimers();
    recordedRef.current = false;
    setPhase(toPhase);
    setChildIdx(0);
    setStage('meet');
    setStars(0);
    setExpertMissed(false);
    setSponsorGift(null);
    setFeedback('');
    setTone('none');
  }, []);

  const handleAssignVolunteer = useCallback(() => {
    if (phase !== 'playing' || stage !== 'meet') return;
    setStage('walk');
    setTone('ok');
    setFeedback(`Volunteer joins ${child.name} on the path to the school.`);
    clearTimers();
    walkTimerRef.current = window.setTimeout(() => {
      setStage('expert');
      setFeedback(`Now pick the expert matching ${child.name}’s interest.`);
    }, 1150);
  }, [child.name, phase, stage]);

  const handlePickExpert = useCallback(
    (id: ExpertId) => {
      if (phase !== 'playing' || stage !== 'expert') return;
      if (id === child.correctExpert) {
        if (!expertMissed) setStars((s) => s + 1);
        setTone('ok');
        setFeedback(
          expertMissed
            ? `Great match! Now choose how a sponsor can help ${child.name}.`
            : `First-try match! +1 star. Now choose how a sponsor can help ${child.name}.`,
        );
        setStage('sponsor');
      } else {
        setExpertMissed(true);
        setTone('bad');
        setFeedback(child.wrongHint);
        setShakeKey((k) => k + 1);
      }
    },
    [child, expertMissed, phase, stage],
  );

  const handlePickSponsor = useCallback(
    (choice: SponsorChoice) => {
      if (phase !== 'playing' || stage !== 'sponsor') return;
      setSponsorGift(choice);
      setStage('classroom');
      setTone('ok');
      const giftText =
        choice === 'suggestion'
          ? 'an advice note'
          : choice === 'materials'
            ? 'books and a tablet'
            : 'a sturdy school bag';
      setFeedback(`${child.name} is in class with ${giftText}! The school window lights up.`);
    },
    [child.name, phase, stage],
  );

  const handleNextChild = useCallback(() => {
    if (stage !== 'classroom') return;
    setSponsorGift(null);
    setExpertMissed(false);
    setFeedback('');
    setTone('none');
    if (childIdx + 1 >= CHILD_STORIES.length) {
      setPhase('end');
    } else {
      setChildIdx((i) => i + 1);
      setStage('meet');
    }
  }, [childIdx, stage]);

  // Keyboard support (Enter / 1-3)
  useEffect(() => {
    if (!open) return;
    const focusT = window.setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      const target = e.target as HTMLElement | null;
      if (stage === 'meet' && e.key === 'Enter' && target?.tagName !== 'BUTTON') {
        e.preventDefault();
        handleAssignVolunteer();
      } else if (stage === 'expert' && ['1', '2', '3'].includes(e.key)) {
        const card = EXPERT_CARDS[Number(e.key) - 1];
        if (card) {
          e.preventDefault();
          handlePickExpert(card.id);
        }
      } else if (stage === 'sponsor' && ['1', '2', '3'].includes(e.key)) {
        const card = SPONSOR_CARDS[Number(e.key) - 1];
        if (card) {
          e.preventDefault();
          handlePickSponsor(card.id);
        }
      } else if (stage === 'classroom' && e.key === 'Enter' && target?.tagName !== 'BUTTON') {
        e.preventDefault();
        handleNextChild();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusT);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleAssignVolunteer, handleNextChild, handlePickExpert, handlePickSponsor, open, phase, stage]);

  useEffect(() => {
    if (!open) resetGame('start');
    return () => clearTimers();
  }, [open, resetGame]);

  useEffect(() => {
    if (phase !== 'end') return;
    if (!recordedRef.current) {
      recordedRef.current = true;
      onRecordStars(stars);
    }
  }, [onRecordStars, phase, stars]);

  const atSchool = stage === 'expert' || stage === 'sponsor' || stage === 'classroom';
  const childX = stage === 'meet' ? 140 : stage === 'walk' ? 545 : 648;
  const volVisible = stage !== 'classroom';
  const volX = stage === 'meet' ? 88 : stage === 'walk' ? 495 : 596;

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
            aria-label="Close From roadside to classroom"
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
                <span className="inline-block poster-body text-[13px] font-bold uppercase tracking-[0.12em] text-[#E8862E]">
                  Concept demo with sample profiles
                </span>
                <h3 id="edu-game-title" className="poster-display text-[24px] sm:text-[28px] leading-none m-0">
                  From roadside to classroom
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {phase === 'playing' && (
                  <>
                    <span
                      data-edu-progress
                      className="border border-[#EFE6D2]/30 bg-[#1E1815] px-3 py-1.5 poster-body text-[16px] font-semibold"
                    >
                      {childIdx + 1} of {CHILD_STORIES.length}
                    </span>
                    <span
                      data-edu-stars-hud
                      className="border border-[#F7C843]/55 bg-[#1E1815] px-3 py-1.5 poster-body text-[16px] font-semibold text-[#F7C843]"
                    >
                      ★ {stars}/{CHILD_STORIES.length}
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
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-6">
                <span className="border border-[#F7C843]/60 bg-[#1E1815] px-3 py-1 poster-body text-[14px] font-bold uppercase tracking-[0.12em] text-[#F7C843]">
                  Concept demo with sample profiles
                </span>
                <p className="poster-display text-[clamp(28px,5vw,44px)] leading-tight m-0 max-w-xl">
                  From roadside to classroom.
                </p>
                <p className="poster-body text-[18px] text-[#EFE6D2]/86 m-0 max-w-lg leading-relaxed">
                  Meet 3 curious learners, pair a volunteer to walk with them to school, match an expert to their interest, and choose how a sponsor helps. Earn a star when the expert matches on the first try.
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
              <div className="flex-1 flex flex-col justify-between gap-3 py-2">
                {/* Profile banner above scene on mobile & compact desktop strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1E1815] border border-[#EFE6D2]/22 px-3.5 py-2">
                  <div>
                    <span data-edu-child-name className="poster-display text-[22px] sm:text-[24px] leading-none text-[#EFE6D2]">
                      {child.name}
                    </span>
                    <span className="ml-2 poster-body text-[15px] text-[#EFE6D2]/75">
                      {child.age} · {child.place} · {child.level}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {child.interests.map((item) => (
                      <span
                        key={item}
                        className="border border-[#3E8C84]/75 bg-[#15110F] px-2.5 py-0.5 poster-body text-[14px] font-semibold text-[#6CE0D4]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Dignified roadside book stall -> path -> glowing school SVG */}
                <div className="border border-[#EFE6D2]/22 bg-[#181312] overflow-hidden rounded-sm">
                  <svg viewBox="0 0 880 185" className="w-full h-[148px] sm:h-[180px] block" aria-hidden="true">
                    {/* Warm dusk sky & crescent moon */}
                    <rect x="0" y="0" width="880" height="185" fill="#1A1514" />
                    <circle cx="440" cy="34" r="16" fill="#F7C843" opacity="0.88" />
                    <circle cx="448" cy="29" r="14" fill="#1A1514" />

                    {/* Ground & connecting stone path */}
                    <rect x="0" y="148" width="880" height="37" fill="#3B3027" />
                    <path d="M165 156 Q400 144 650 156" stroke="#8C7860" strokeWidth="18" fill="none" strokeLinecap="round" />

                    {/* Neat Roadside Book Stall (dignified, tidy, warm lantern) */}
                    <g>
                      <rect x="40" y="88" width="120" height="62" fill="#593C28" />
                      <rect x="34" y="80" width="132" height="12" fill="#E8862E" />
                      {/* Warm hanging stall lantern */}
                      <circle cx="100" cy="100" r="11" fill="#F7C843" opacity="0.3" />
                      <circle cx="100" cy="100" r="5" fill="#FFE89E" />
                      {/* Colorful books neatly stacked on counter */}
                      <rect x="52" y="132" width="18" height="16" fill="#3E8C84" />
                      <rect x="72" y="128" width="18" height="20" fill="#E0452F" />
                      <rect x="92" y="134" width="16" height="14" fill="#F7C843" />
                    </g>

                    {/* Schoolhouse on the right */}
                    <g>
                      <rect x="630" y="64" width="205" height="86" fill="#EFE6D2" />
                      <polygon points="618,66 732,18 846,66" fill="#C9593B" />
                      {/* Bell cupola */}
                      <rect x="718" y="8" width="28" height="18" fill="#EFE6D2" />
                      <circle cx="732" cy="19" r="5" fill="#F7C843" />
                      {/* Door */}
                      <rect x="660" y="102" width="38" height="48" fill="#684226" />
                      {/* Classroom window — lights up warmly when child enters class! */}
                      <rect
                        data-edu-school-window
                        x="722"
                        y="86"
                        width="86"
                        height="44"
                        rx="2"
                        fill={stage === 'classroom' ? '#FFD86D' : '#3C322C'}
                        stroke="#15110F"
                        strokeWidth="2"
                      />
                      <text x="732" y="54" textAnchor="middle" fill="#15110F" fontSize="13" fontWeight="bold" fontFamily="sans-serif">
                        SCHOOL
                      </text>

                      {/* Child visible in classroom window on finale */}
                      {stage === 'classroom' && (
                        <g data-edu-in-class>
                          <circle cx="752" cy="108" r="8" fill="#C68B62" />
                          <path d="M748 110 Q752 114 756 110" stroke="#15110F" strokeWidth="1.6" fill="none" />
                          <rect x="742" y="116" width="20" height="12" fill={child.shirtColor} />
                        </g>
                      )}

                      {/* Sponsor gift object visible inside classroom window! */}
                      {stage === 'classroom' && sponsorGift === 'suggestion' && (
                        <g data-edu-gift="suggestion">
                          <rect x="776" y="100" width="22" height="24" rx="2" fill="#EFE6D2" stroke="#15110F" strokeWidth="1.5" />
                          <line x1="780" y1="107" x2="794" y2="107" stroke="#3E8C84" strokeWidth="2" />
                          <line x1="780" y1="113" x2="794" y2="113" stroke="#3E8C84" strokeWidth="2" />
                          <line x1="780" y1="119" x2="790" y2="119" stroke="#E8862E" strokeWidth="2" />
                        </g>
                      )}
                      {stage === 'classroom' && sponsorGift === 'materials' && (
                        <g data-edu-gift="materials">
                          <rect x="773" y="114" width="16" height="12" fill="#3E8C84" stroke="#15110F" strokeWidth="1.2" />
                          <rect x="777" y="106" width="16" height="9" fill="#E0452F" stroke="#15110F" strokeWidth="1.2" />
                          <rect x="794" y="104" width="10" height="18" rx="1" fill="#15110F" />
                          <rect x="796" y="107" width="6" height="12" fill="#8AE0D8" />
                        </g>
                      )}
                      {stage === 'classroom' && sponsorGift === 'money' && (
                        <g data-edu-gift="money">
                          <rect x="776" y="104" width="24" height="22" rx="4" fill="#E0452F" stroke="#15110F" strokeWidth="1.4" />
                          <path d="M782 104 Q788 95 794 104" stroke="#F7C843" strokeWidth="2.4" fill="none" />
                          <rect x="782" y="114" width="12" height="7" rx="1" fill="#F7C843" />
                        </g>
                      )}
                    </g>

                    {/* Volunteer walking beside child */}
                    {volVisible && (
                      <motion.g
                        initial={false}
                        animate={{ x: volX }}
                        transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <rect x="-10" y="96" width="22" height="32" rx="3" fill="#3E8C84" />
                        <rect x="-8" y="128" width="7" height="22" fill="#EFE6D2" />
                        <rect x="3" y="128" width="7" height="22" fill="#EFE6D2" />
                        <circle cx="1" cy="81" r="12" fill="#C68B62" />
                        <circle cx="-2" cy="79" r="1.8" fill="#15110F" />
                        <circle cx="4" cy="79" r="1.8" fill="#15110F" />
                        <path d="M-3 85 Q1 89 5 85" stroke="#15110F" strokeWidth="1.8" fill="none" />
                      </motion.g>
                    )}

                    {/* Dignified learner reading eagerly (enters school on classroom finale) */}
                    {stage !== 'classroom' && (
                      <motion.g
                        initial={false}
                        animate={{ x: childX }}
                        transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <rect x="-9" y="106" width="20" height="26" rx="3" fill={child.shirtColor} />
                        <rect x="-7" y="132" width="6" height="18" fill="#EFE6D2" />
                        <rect x="3" y="132" width="6" height="18" fill="#EFE6D2" />
                        <circle cx="1" cy="92" r="11" fill="#C68B62" />
                        <circle cx="-2" cy="90" r="1.6" fill="#15110F" />
                        <circle cx="4" cy="90" r="1.6" fill="#15110F" />
                        <path d="M-3 95 Q1 99 5 95" stroke="#15110F" strokeWidth="1.6" fill="none" />
                        {/* Open book held proudly */}
                        <rect x="11" y="109" width="12" height="14" rx="1" fill="#F7C843" stroke="#15110F" strokeWidth="1.2" />
                      </motion.g>
                    )}

                    {/* Subtle warm beacon above school once arrived */}
                    {atSchool && (
                      <circle cx="732" cy="4" r="3" fill="#F7C843" />
                    )}
                  </svg>
                </div>

                {/* Stage-specific interactive cards */}
                <motion.div
                  key={`${childIdx}-${stage}-${shakeKey}`}
                  animate={shakeKey > 0 && tone === 'bad' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.34 }}
                  className="flex flex-col gap-2.5"
                >
                  {stage === 'meet' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="poster-body text-[18px] m-0 text-[#EFE6D2]">
                        <strong>Step 1 · Meet {child.name}:</strong> Reading at the roadside book stall. Goal: {child.goal}.
                      </p>
                      <button
                        type="button"
                        data-edu-assign-volunteer
                        onClick={handleAssignVolunteer}
                        className="poster-btn-primary min-h-[60px] px-7 text-[18px] shrink-0"
                      >
                        Assign volunteer
                      </button>
                    </div>
                  )}

                  {stage === 'walk' && (
                    <p className="poster-body text-[18px] font-semibold text-[#F7C843] m-0 py-3">
                      Walking to the classroom together...
                    </p>
                  )}

                  {stage === 'expert' && (
                    <>
                      <p className="poster-body text-[18px] font-semibold m-0">
                        Step 3 · Pick the expert matching {child.name}’s interest (keys 1–3)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {EXPERT_CARDS.map((card, i) => (
                          <button
                            key={card.id}
                            type="button"
                            data-edu-expert={card.id}
                            onClick={() => handlePickExpert(card.id)}
                            className="min-h-[60px] px-4 py-3 text-left border-2 border-[#EFE6D2]/32 bg-[#1E1815] hover:border-[#F7C843] focus:border-[#F7C843] focus:outline-none text-[#EFE6D2] cursor-pointer transition-colors"
                          >
                            <p className="poster-body text-[18px] font-bold m-0">
                              <span className="text-[#F7C843] mr-1.5">{i + 1}.</span>
                              {card.title}
                            </p>
                            <p className="poster-body text-[14px] text-[#EFE6D2]/75 m-0 mt-0.5">{card.subtitle}</p>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {stage === 'sponsor' && (
                    <>
                      <p className="poster-body text-[18px] font-semibold m-0">
                        Step 4 · Sponsor: choose how to help (all 3 are valid, keys 1–3)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {SPONSOR_CARDS.map((card, i) => (
                          <button
                            key={card.id}
                            type="button"
                            data-edu-sponsor={card.id}
                            onClick={() => handlePickSponsor(card.id)}
                            className="min-h-[60px] px-4 py-3 text-left border-2 border-[#3E8C84]/75 bg-[#1E1815] hover:border-[#F7C843] focus:border-[#F7C843] focus:outline-none text-[#EFE6D2] cursor-pointer transition-colors"
                          >
                            <p className="poster-body text-[18px] font-bold m-0">
                              <span className="text-[#F7C843] mr-1.5">{i + 1}.</span>
                              {card.title}
                            </p>
                            <p className="poster-body text-[14px] text-[#6CE0D4] m-0 mt-0.5">
                              Adds: {card.objectLabel}
                            </p>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {stage === 'classroom' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="poster-body text-[18px] font-semibold text-[#6FE3A8] m-0">
                        {child.name} is in class — window lit!
                        {!expertMissed ? ' (+1 star)' : ' (No star this round)'}
                      </p>
                      <button
                        type="button"
                        data-edu-next-child
                        onClick={handleNextChild}
                        className="poster-btn-primary min-h-[60px] px-7 text-[18px] shrink-0"
                      >
                        {childIdx + 1 >= CHILD_STORIES.length ? 'See summary' : 'Next child'}
                      </button>
                    </div>
                  )}
                </motion.div>

                <p
                  data-edu-feedback
                  aria-live="polite"
                  className={`poster-body text-[17px] font-semibold m-0 min-h-[26px] border-t border-[#EFE6D2]/15 pt-1.5 ${
                    tone === 'ok'
                      ? 'text-[#6FE3A8]'
                      : tone === 'bad'
                        ? 'text-[#FF8573]'
                        : 'text-[#EFE6D2]/68'
                  }`}
                >
                  {feedback || 'Concept demo with sample profiles · Esc to close.'}
                </p>
              </div>
            )}

            {phase === 'end' && (
              <div
                data-edu-end-card
                className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-4"
              >
                <span className="border border-[#3E8C84]/70 bg-[#1E1815] px-3 py-1 poster-body text-[14px] font-bold uppercase tracking-[0.12em] text-[#6CE0D4]">
                  Concept demo with sample profiles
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
                  {stars}/3 first-try classroom matches
                </h4>
                <p className="poster-body text-[18px] text-[#EFE6D2]/86 max-w-xl m-0">
                  Three sample learners moved from roadside reading into a lit classroom with volunteer, expert, and sponsor support.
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
