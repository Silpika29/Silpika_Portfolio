import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatStarRow, starsForNomadCare } from './cityScore';

type GamePhase = 'start' | 'playing' | 'end';
type CaseStep = 1 | 2;
interface Step2Option {
  label: string;
  isEmergencyStyle?: boolean;
}

interface NomadCase {
  id: number;
  language: 'Portuguese' | 'Spanish' | 'French';
  cityLabel: string;
  englishPhrase: string;
  symptomNote: string;
  correctTranslation: string;
  phraseChoices: string[];
  step2Prompt: string;
  step2Options: Step2Option[];
  correctStep2: string;
  step2SuccessReason: string;
  step2WrongHint: (picked: string) => string;
}

const DEFAULT_SPECIALISTS: Step2Option[] = [
  { label: 'General Physician' },
  { label: 'Gastroenterologist' },
  { label: 'ENT Specialist' },
  { label: 'Emergency', isEmergencyStyle: true },
];

/**
 * Cases built strictly from real strings & mappings in github.com/Silpika29/Nomad-Care:
 * - translate_screen.dart: English -> Portuguese / Spanish / French / German
 *   ("I have a fever", "I need a doctor", "I'm allergic to penicillin")
 * - symptom_search_screen.dart: General Physician, Gastroenterologist, ENT Specialist
 * - emergency_screen.dart: Emergency SOS screen
 */
const NOMAD_CASES: NomadCase[] = [
  {
    id: 1,
    language: 'Portuguese',
    cityLabel: 'Portuguese clinic',
    englishPhrase: 'I have a fever',
    symptomNote: 'Exact phrase from translate_screen.dart',
    correctTranslation: 'Eu tenho febre',
    phraseChoices: [
      'Eu preciso de um médico',
      'Eu tenho febre',
      'Sou alérgico a penicilina',
    ],
    step2Prompt: 'Step 2 of 2: Route this traveller to the right care (keys 1–4)',
    step2Options: DEFAULT_SPECIALISTS,
    correctStep2: 'General Physician',
    step2SuccessReason: 'General Physician is listed for Fever in symptom_search_screen.dart.',
    step2WrongHint: () =>
      'In the app, Fever maps to General Physician (primary care; ENT Specialist is also listed).',
  },
  {
    id: 2,
    language: 'Spanish',
    cityLabel: 'Spanish clinic',
    englishPhrase: 'I need a doctor',
    symptomNote: 'Exact phrase from translate_screen.dart',
    correctTranslation: 'Necesito un médico',
    phraseChoices: [
      'Tengo fiebre',
      'Necesito un médico',
      'Soy alérgico a la penicilina',
    ],
    step2Prompt: 'Step 2 of 2: Route this traveller to the right care (keys 1–4)',
    step2Options: DEFAULT_SPECIALISTS,
    correctStep2: 'General Physician',
    step2SuccessReason: 'General Physician handles primary care and common illnesses.',
    step2WrongHint: () =>
      'A general "I need a doctor" request starts with General Physician (primary care).',
  },
  {
    id: 3,
    language: 'French',
    cityLabel: 'French clinic',
    englishPhrase: "I'm allergic to penicillin",
    symptomNote: 'Exact phrase from translate_screen.dart',
    correctTranslation: 'Je suis allergique à la pénicilline',
    phraseChoices: [
      "J'ai de la fièvre",
      "J'ai besoin d'un médecin",
      'Je suis allergique à la pénicilline',
    ],
    step2Prompt: 'Step 2 of 2: What next? (keys 1–4)',
    step2Options: [
      { label: 'Tell the doctor before taking medicine' },
      { label: 'Call Emergency right away', isEmergencyStyle: true },
      { label: 'Ignore it and take any pill' },
      { label: 'Wait until the trip ends' },
    ],
    correctStep2: 'Tell the doctor before taking medicine',
    step2SuccessReason: 'Stating an allergy is not an emergency — tell the doctor before taking medicine.',
    step2WrongHint: (picked) =>
      picked === 'Call Emergency right away'
        ? 'An allergy statement alone is not an emergency. Tell the doctor before taking medicine.'
        : 'Always tell the doctor before taking any medicine.',
  },
];

const REPO_URL = 'https://github.com/Silpika29/Nomad-Care';

interface NomadCareGameModalProps {
  open: boolean;
  onClose: () => void;
  bestStars: number;
  onRecordStars: (stars: number) => void;
  onNextProject: () => void;
}

export function NomadCareGameModal({
  open,
  onClose,
  bestStars,
  onRecordStars,
  onNextProject,
}: NomadCareGameModalProps) {
  const [phase, setPhase] = useState<GamePhase>('start');
  const [caseIdx, setCaseIdx] = useState(0);
  const [step, setStep] = useState<CaseStep>(1);
  const [score, setScore] = useState(0);
  const [caseMissed, setCaseMissed] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackTone, setFeedbackTone] = useState<'none' | 'ok' | 'bad'>('none');
  const [shakeKey, setShakeKey] = useState(0);
  const [walkToClinic, setWalkToClinic] = useState(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const current = NOMAD_CASES[caseIdx];

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const resetGame = useCallback((toPhase: GamePhase) => {
    clearAdvanceTimer();
    setPhase(toPhase);
    setCaseIdx(0);
    setStep(1);
    setScore(0);
    setCaseMissed(false);
    setFeedback('');
    setFeedbackTone('none');
    setWalkToClinic(false);
  }, []);

  const handleChoosePhrase = useCallback(
    (phrase: string) => {
      if (phase !== 'playing' || step !== 1 || walkToClinic) return;
      if (phrase === current.correctTranslation) {
        setFeedbackTone('ok');
        setFeedback(`Correct in ${current.language}. Now pick the right care.`);
        setStep(2);
      } else {
        setCaseMissed(true);
        setFeedbackTone('bad');
        setFeedback(`Not "${current.englishPhrase}" — check the ${current.language} words and try again.`);
        setShakeKey((k) => k + 1);
      }
    },
    [current, phase, step, walkToClinic],
  );

  const handleChooseStep2 = useCallback(
    (choice: string) => {
      if (phase !== 'playing' || step !== 2 || walkToClinic) return;
      if (choice === current.correctStep2) {
        if (!caseMissed) setScore((s) => s + 1);
        setFeedbackTone('ok');
        setFeedback(current.step2SuccessReason);
        setWalkToClinic(true);
        clearAdvanceTimer();
        advanceTimerRef.current = window.setTimeout(() => {
          setWalkToClinic(false);
          setFeedback('');
          setFeedbackTone('none');
          setCaseMissed(false);
          if (caseIdx + 1 >= NOMAD_CASES.length) {
            setPhase('end');
          } else {
            setCaseIdx((i) => i + 1);
            setStep(1);
          }
        }, 1250);
      } else {
        setCaseMissed(true);
        setFeedbackTone('bad');
        setFeedback(current.step2WrongHint(choice));
        setShakeKey((k) => k + 1);
      }
    },
    [caseIdx, caseMissed, current, phase, step, walkToClinic],
  );

  // Move focus into panel when opened & support keys 1-4 while playing
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing' || walkToClinic) return;
      if (step === 1 && ['1', '2', '3'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const choice = current.phraseChoices[idx];
        if (choice) {
          e.preventDefault();
          handleChoosePhrase(choice);
        }
      } else if (step === 2 && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = current.step2Options[idx];
        if (opt) {
          e.preventDefault();
          handleChooseStep2(opt.label);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [current, handleChoosePhrase, handleChooseStep2, open, phase, step, walkToClinic]);

  const earnedStars = starsForNomadCare(score, NOMAD_CASES.length);
  const recordedRef = useRef(false);
  useEffect(() => {
    if (phase !== 'end') {
      recordedRef.current = false;
      return;
    }
    if (!recordedRef.current) {
      recordedRef.current = true;
      onRecordStars(earnedStars);
    }
  }, [earnedStars, onRecordStars, phase]);

  // Reset cleanly on close so next open starts fresh on the Start card
  useEffect(() => {
    if (!open) resetGame('start');
    return () => clearAdvanceTimer();
  }, [open, resetGame]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nomad-game-title"
          data-nomad-game-modal
          className="fixed inset-0 z-[115] flex items-center justify-center sm:p-5"
        >
          <motion.button
            type="button"
            aria-label="Close NomadCare game"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0E0B0A]/84 border-0 cursor-pointer"
          />

          {/* 1000x600 desktop, full screen 375px phone */}
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            data-nomad-game-panel
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full h-full sm:w-[1000px] sm:h-[600px] bg-[#15110F] sm:border-2 border-[#3E8C84] text-[#EFE6D2] flex flex-col justify-between p-4 sm:p-5 overflow-y-auto shadow-[0_24px_80px_rgba(0,0,0,0.82)] outline-none"
          >
            {/* Header HUD */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D2]/20 pb-2.5">
              <div>
                <span className="inline-block poster-body text-[14px] font-bold uppercase tracking-[0.12em] text-[#3E8C84]">
                  Demo · Triage &amp; Translate
                </span>
                <h3 id="nomad-game-title" className="poster-display text-[26px] sm:text-[30px] leading-none m-0">
                  NomadCare
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {phase === 'playing' && (
                  <>
                    <span
                      data-nomad-progress
                      className="border border-[#EFE6D2]/30 bg-[#1E1815] px-3 py-1.5 poster-body text-[16px] font-semibold"
                    >
                      Case {caseIdx + 1} of {NOMAD_CASES.length}
                    </span>
                    <span
                      data-nomad-score
                      className="border border-[#F7C843]/55 bg-[#1E1815] px-3 py-1.5 poster-body text-[16px] font-semibold text-[#F7C843]"
                    >
                      Score {score}/{NOMAD_CASES.length}
                    </span>
                  </>
                )}
                <button
                  type="button"
                  data-nomad-close
                  onClick={onClose}
                  className="border border-[#EFE6D2]/35 bg-[#1E1815] hover:border-[#F7C843] text-[#EFE6D2] hover:text-[#F7C843] px-4 min-h-[48px] poster-body text-[16px] font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Body */}
            {phase === 'start' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-6">
                <p className="poster-display text-[clamp(28px,5vw,44px)] leading-tight text-[#EFE6D2] max-w-xl m-0">
                  Help 3 travellers reach the right care.
                </p>
                <p className="poster-body text-[18px] text-[#EFE6D2]/82 max-w-lg m-0 leading-relaxed">
                  Translate the symptom into the local language, then route each traveller to the matching option. No timer.
                </p>
                <button
                  type="button"
                  data-nomad-start
                  onClick={() => resetGame('playing')}
                  className="poster-btn-primary min-h-[60px] px-9 text-[18px]"
                >
                  Start
                </button>
                <p className="poster-body text-[16px] text-[#F7C843]/90 m-0">
                  Demo only, not medical advice.
                </p>
              </div>
            )}

            {phase === 'playing' && (
              <div className="flex-1 flex flex-col justify-between gap-3 py-3">
                {/* Illustrated city scene + traveller walking to clinic (bubble stacked above art on phones!) */}
                <div className="flex flex-col gap-2 sm:block relative">
                  {/* Mobile speech bubble cleanly above art */}
                  <div className="sm:hidden bg-[#EFE6D2] text-[#15110F] border-2 border-[#15110F] px-3.5 py-2">
                    <p className="poster-body text-[13px] font-bold uppercase tracking-wider text-[#3E8C84] m-0">
                      {current.language}
                    </p>
                    <p
                      data-nomad-bubble-mobile
                      className="poster-body text-[18px] font-bold m-0 leading-snug"
                    >
                      “{current.englishPhrase}”
                    </p>
                  </div>

                  <div className="relative border border-[#EFE6D2]/20 bg-[#1B1715] overflow-hidden rounded-sm">
                  <svg
                    viewBox="0 0 880 175"
                    className="w-full h-[140px] sm:h-[168px] block"
                    aria-hidden="true"
                  >
                    {/* Night sky + warm moon */}
                    <rect x="0" y="0" width="880" height="175" fill="#181312" />
                    <circle cx="775" cy="34" r="18" fill="#F7C843" opacity="0.88" />
                    {/* Distant city skyline */}
                    <rect x="30" y="68" width="54" height="72" fill="#251F1D" />
                    <rect x="92" y="48" width="46" height="92" fill="#2D2522" />
                    <rect x="148" y="82" width="60" height="58" fill="#231D1B" />
                    <rect x="220" y="58" width="48" height="82" fill="#2B2420" />
                    <rect x="460" y="66" width="52" height="74" fill="#241E1C" />
                    <rect x="524" y="44" width="62" height="96" fill="#2D2522" />
                    {/* Lit skyline windows */}
                    {[42, 60, 102, 118, 232, 474, 540, 562].map((wx, i) => (
                      <rect
                        key={wx}
                        x={wx}
                        y={i % 2 === 0 ? 78 : 96}
                        width="8"
                        height="10"
                        fill="#F7C843"
                        opacity="0.72"
                      />
                    ))}
                    {/* Clinic on the right */}
                    <rect x="660" y="56" width="165" height="84" fill="#EFE6D2" />
                    <rect x="652" y="46" width="181" height="14" fill="#3E8C84" />
                    <rect x="720" y="96" width="42" height="44" fill="#3E8C84" />
                    {/* Red medical cross */}
                    <rect x="728" y="18" width="26" height="10" fill="#E0452F" />
                    <rect x="736" y="10" width="10" height="26" fill="#E0452F" />
                    <text
                      x="742"
                      y="78"
                      textAnchor="middle"
                      fill="#15110F"
                      fontSize="14"
                      fontWeight="bold"
                      fontFamily="sans-serif"
                    >
                      CLINIC
                    </text>
                    {/* Ground sidewalk */}
                    <rect x="0" y="140" width="880" height="35" fill="#2E2622" />
                    <rect x="0" y="140" width="880" height="3" fill="#E8862E" opacity="0.55" />

                    {/* Animated Traveller */}
                    <motion.g
                      animate={{ x: walkToClinic ? 495 : 155 }}
                      transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {/* Suitcase */}
                      <rect x="-32" y="104" width="24" height="30" rx="2" fill="#E0452F" />
                      <line x1="-20" y1="104" x2="-20" y2="88" stroke="#EFE6D2" strokeWidth="3" />
                      {/* Body */}
                      <rect x="0" y="92" width="28" height="36" rx="4" fill="#3E8C84" />
                      {/* Legs */}
                      <rect x="3" y="128" width="8" height="14" fill="#EFE6D2" />
                      <rect x="17" y="128" width="8" height="14" fill="#EFE6D2" />
                      {/* Head */}
                      <circle cx="14" cy="74" r="15" fill="#D59A6E" />
                      {/* Eyes */}
                      <circle cx="10" cy="72" r="2.2" fill="#15110F" />
                      <circle cx="18" cy="72" r="2.2" fill="#15110F" />
                      {/* Smile on right answer, neutral otherwise */}
                      {walkToClinic ? (
                        <path d="M8 79 Q14 86 20 79" stroke="#15110F" strokeWidth="2.4" fill="none" />
                      ) : (
                        <line x1="9" y1="80" x2="19" y2="80" stroke="#15110F" strokeWidth="2" />
                      )}
                      {/* Phone */}
                      <rect x="28" y="94" width="9" height="16" rx="1.5" fill="#F7C843" />
                    </motion.g>

                    {/* Green tick when heading to clinic */}
                    {walkToClinic && (
                      <g data-nomad-tick transform="translate(612, 42)">
                        <circle cx="22" cy="22" r="22" fill="#2E9D68" />
                        <path
                          d="M12 22 L19 30 L33 14"
                          stroke="#EFE6D2"
                          strokeWidth="4.5"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    )}
                  </svg>

                  {/* Desktop speech bubble beside traveller's head */}
                  <div className="hidden sm:block sm:absolute sm:top-2.5 sm:left-[255px] sm:max-w-[330px] bg-[#EFE6D2] text-[#15110F] border-2 border-[#15110F] px-3.5 py-2 shadow-md">
                    <p className="poster-body text-[13px] font-bold uppercase tracking-wider text-[#3E8C84] m-0">
                      {current.language}
                    </p>
                    <p
                      data-nomad-bubble
                      className="poster-body text-[20px] font-bold m-0 leading-snug"
                    >
                      “{current.englishPhrase}”
                    </p>
                  </div>
                  </div>
                </div>

                {/* Step prompt & shakeable choice cards */}
                <motion.div
                  key={`${caseIdx}-${step}-${shakeKey}`}
                  animate={shakeKey > 0 && feedbackTone === 'bad' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.34 }}
                  className="flex flex-col gap-2.5"
                >
                  <p className="poster-body text-[18px] text-[#EFE6D2] m-0 font-semibold">
                    {step === 1
                      ? `Step 1 of 2: Pick the correct ${current.language} translation (keys 1–3)`
                      : current.step2Prompt}
                  </p>

                  {step === 1 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {current.phraseChoices.map((phrase, idx) => (
                        <button
                          key={phrase}
                          type="button"
                          data-nomad-phrase={idx + 1}
                          onClick={() => handleChoosePhrase(phrase)}
                          className="min-h-[60px] px-4 py-3 text-left border-2 border-[#EFE6D2]/32 bg-[#1E1815] hover:border-[#F7C843] focus:border-[#F7C843] focus:outline-none text-[#EFE6D2] poster-body text-[18px] font-semibold cursor-pointer transition-colors"
                        >
                          <span className="text-[#F7C843] mr-2">{idx + 1}.</span>
                          {phrase}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {current.step2Options.map((opt, idx) => (
                        <button
                          key={opt.label}
                          type="button"
                          data-nomad-specialist={opt.label}
                          onClick={() => handleChooseStep2(opt.label)}
                          className={`min-h-[60px] px-4 py-3 text-left border-2 bg-[#1E1815] hover:border-[#F7C843] focus:border-[#F7C843] focus:outline-none text-[#EFE6D2] poster-body text-[18px] font-semibold cursor-pointer transition-colors ${
                            opt.isEmergencyStyle
                              ? 'border-[#E0452F]/65 hover:bg-[#E0452F]/18'
                              : 'border-[#EFE6D2]/32'
                          }`}
                        >
                          <span className="text-[#F7C843] mr-2">{idx + 1}.</span>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>

                {/* Feedback line + demo note */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-h-[34px] border-t border-[#EFE6D2]/15 pt-2">
                  <p
                    data-nomad-feedback
                    className={`poster-body text-[18px] m-0 font-semibold ${
                      feedbackTone === 'ok'
                        ? 'text-[#6FE3A8]'
                        : feedbackTone === 'bad'
                          ? 'text-[#FF8573]'
                          : 'text-[#EFE6D2]/70'
                    }`}
                  >
                    {feedback || 'Demo only, not medical advice.'}
                  </p>
                  <span className="poster-body text-[14px] text-[#EFE6D2]/60 shrink-0">
                    Tab / Enter · Keys 1–4 · Esc to close
                  </span>
                </div>
              </div>
            )}

            {phase === 'end' && (
              <div
                data-nomad-end-card
                className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-4"
              >
                <p
                  data-nomad-stars
                  aria-label={`${earnedStars} of 3 stars`}
                  className="poster-body text-[26px] tracking-[0.14em] text-[#F7C843] m-0"
                >
                  {formatStarRow(earnedStars)}
                  <span className="ml-2 text-[14px] tracking-normal text-[#EFE6D2]/75">
                    Best {Math.max(bestStars, earnedStars)}/3
                  </span>
                </p>
                <p className="poster-display text-[36px] sm:text-[44px] leading-none text-[#F7C843] m-0">
                  Score {score}/{NOMAD_CASES.length}
                </p>
                <p className="poster-body text-[18px] text-[#EFE6D2]/90 max-w-xl m-0">
                  Three real features from the NomadCare Flutter prototype:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full max-w-3xl text-left">
                  <div className="border border-[#3E8C84]/60 bg-[#1E1815] p-3">
                    <p className="poster-body text-[18px] font-bold text-[#F7C843] m-0 mb-1">Doctor finder</p>
                    <p className="poster-body text-[16px] text-[#EFE6D2]/82 m-0">
                      Filters General Physician, Gastroenterologist, and ENT Specialist from mock symptom lists.
                    </p>
                  </div>
                  <div className="border border-[#3E8C84]/60 bg-[#1E1815] p-3">
                    <p className="poster-body text-[18px] font-bold text-[#F7C843] m-0 mb-1">Translator</p>
                    <p className="poster-body text-[16px] text-[#EFE6D2]/82 m-0">
                      Switches English phrases across Portuguese, Spanish, French, and German.
                    </p>
                  </div>
                  <div className="border border-[#E0452F]/60 bg-[#1E1815] p-3">
                    <p className="poster-body text-[18px] font-bold text-[#F7C843] m-0 mb-1">Emergency screen</p>
                    <p className="poster-body text-[16px] text-[#EFE6D2]/82 m-0">
                      Hold-for-3-seconds SOS alert UI preview with pulsing rings (mock snackbar action).
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    data-nomad-replay
                    onClick={() => resetGame('playing')}
                    className="poster-btn-primary min-h-[60px] px-7 text-[18px]"
                  >
                    Play again
                  </button>
                  <button
                    type="button"
                    data-next-project="nomadcare"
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
