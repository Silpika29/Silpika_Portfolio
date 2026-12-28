import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatStarRow, starsForRythuVani } from './cityScore';

export interface SlipFolder {
  id: 'pm-kisan' | 'pmfby' | 'pm-jay' | 'pmay-g' | 'nsp-obc' | 'no-evidence';
  label: string;
}

export interface QuestionSlip {
  id: number;
  te: string;
  en: string;
  answer: SlipFolder['id'];
  wrongReason: string;
}

/**
 * DEMO SLIPS — using ONLY the 5 scheme names listed in Silpika29/RythuVani README
 * plus "No evidence". Flagged for user approval before final wording lock.
 */
export const RYTHUVANI_FOLDERS: SlipFolder[] = [
  { id: 'pm-kisan', label: 'PM-KISAN' },
  { id: 'pmfby', label: 'PMFBY' },
  { id: 'pm-jay', label: 'PM-JAY' },
  { id: 'pmay-g', label: 'PMAY-G' },
  { id: 'nsp-obc', label: 'NSP OBC' },
  { id: 'no-evidence', label: 'No evidence' },
];

export const RYTHUVANI_SLIPS: QuestionSlip[] = [
  {
    id: 1,
    te: 'రైతులకు వార్షిక ఆదాయ సహాయం ఏ పథకంలో వస్తుంది?',
    en: 'Which scheme gives annual direct income support to farmers?',
    answer: 'pm-kisan',
    wrongReason: 'PM-KISAN covers direct income support for farmer families.',
  },
  {
    id: 2,
    te: 'వర్షాల వల్ల పంట నష్టం జరిగితే బీమా ఎలా పొందాలి?',
    en: 'How do I claim crop insurance after heavy rain damage?',
    answer: 'pmfby',
    wrongReason: 'Crop loss insurance is covered under PMFBY.',
  },
  {
    id: 3,
    te: 'కుటుంబానికి ఆసుపత్రి వైద్య సహాయం ఏ పథకం అందిస్తుంది?',
    en: 'Which scheme covers hospital treatment for eligible families?',
    answer: 'pm-jay',
    wrongReason: 'Health coverage for hospital care is under PM-JAY.',
  },
  {
    id: 4,
    te: 'గ్రామంలో పక్కా ఇల్లు కట్టుకోవడానికి సహాయం ఏది?',
    en: 'Which scheme helps build a permanent rural house?',
    answer: 'pmay-g',
    wrongReason: 'Rural housing assistance is under PMAY-G.',
  },
  {
    id: 5,
    te: 'OBC విద్యార్థుల పోస్ట్-మెట్రిక్ స్కాలర్‌షిప్ ఎలా దరఖాస్తు చేయాలి?',
    en: 'How do OBC students apply for a post-matric scholarship?',
    answer: 'nsp-obc',
    wrongReason: 'That belongs in the NSP Post-Matric OBC Scholarship folder.',
  },
  {
    id: 6,
    te: 'వచ్చే వారం బంగారం ధర ఎంత ఉంటుంది?',
    en: 'What will gold prices be next week?',
    answer: 'no-evidence',
    wrongReason: 'Not in the scheme PDFs — RythuVani refuses rather than guessing.',
  },
  {
    id: 7,
    te: 'ఈ సంవత్సరం పంట బీమా క్లెయిమ్ గడువు ఏమిటి?',
    en: 'What is the crop insurance scheme name for yield loss?',
    answer: 'pmfby',
    wrongReason: 'PMFBY handles crop insurance and yield loss coverage.',
  },
  {
    id: 8,
    te: 'నా రాష్ట్ర స్థానిక బస్సు పాస్ రాయితీ వివరాలు ఇవ్వండి.',
    en: 'Give me my state-level local bus pass discount details.',
    answer: 'no-evidence',
    wrongReason: 'State-only transport rules are not in these 5 central scheme docs.',
  },
];

interface RythuVaniGameModalProps {
  open: boolean;
  onClose: () => void;
  bestStars: number;
  onRecordStars: (stars: number) => void;
  onNextProject: () => void;
}

export function RythuVaniGameModal({
  open,
  onClose,
  bestStars,
  onRecordStars,
  onNextProject,
}: RythuVaniGameModalProps) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('Drag the slip or tap a folder button below.');
  const [tone, setTone] = useState<'neutral' | 'ok' | 'bad'>('neutral');
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const done = index >= RYTHUVANI_SLIPS.length;
  const current = RYTHUVANI_SLIPS[index];
  const earnedStars = starsForRythuVani(score, RYTHUVANI_SLIPS.length);
  const recordedRef = useRef(false);

  useEffect(() => {
    if (!done) {
      recordedRef.current = false;
      return;
    }
    if (!recordedRef.current) {
      recordedRef.current = true;
      onRecordStars(earnedStars);
    }
  }, [done, earnedStars, onRecordStars]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleChoose = (folderId: SlipFolder['id']) => {
    if (done || !current) return;
    if (folderId === current.answer) {
      setScore((s) => s + 1);
      setTone('ok');
      setFeedback(
        folderId === 'no-evidence'
          ? 'Correct — refused safely with no invented answer.'
          : 'Cited — routed to the matching scheme document.',
      );
      setIndex((i) => i + 1);
    } else {
      setTone('bad');
      setFeedback(current.wrongReason);
    }
  };

  const handleReplay = () => {
    setIndex(0);
    setScore(0);
    setTone('neutral');
    setFeedback('Drag the slip or tap a folder button below.');
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rythu-game-title"
          data-rythu-game-modal
          className="fixed inset-0 z-[115] flex items-center justify-center sm:p-5"
        >
          <motion.button
            type="button"
            aria-label="Close RythuVani demo"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0E0B0A]/82 border-0 cursor-pointer"
          />

          <motion.div
            data-rythu-game-panel
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full h-full sm:w-[960px] sm:h-[600px] bg-[#15110F] sm:border-2 border-[#E8862E] text-[#EFE6D2] flex flex-col justify-between p-4 sm:p-6 overflow-y-auto shadow-[0_24px_80px_rgba(0,0,0,0.78)]"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D2]/18 pb-3">
              <div>
                <span className="inline-block poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#3E8C84]">
                  Demo
                </span>
                <h3 id="rythu-game-title" className="poster-display text-[28px] sm:text-[34px] leading-none m-0">
                  RythuVani · Route the question
                </h3>
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  data-rythu-score
                  className="border border-[#F7C843] bg-[#1E1815] px-3 py-1 poster-body text-[15px] font-bold text-[#F7C843]"
                >
                  {score}/{RYTHUVANI_SLIPS.length}
                </span>
                <span className="poster-body text-[13px] text-[#EFE6D2]/72">
                  {done ? 'Done' : `Slip ${index + 1}/${RYTHUVANI_SLIPS.length}`}
                </span>
                <button
                  type="button"
                  data-rythu-game-close
                  onClick={onClose}
                  className="border border-[#EFE6D2]/35 hover:border-[#F7C843] bg-[#1E1815] text-[#EFE6D2] hover:text-[#F7C843] px-3 py-1.5 poster-body text-[14px] font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {done ? (
              <div
                data-rythu-win-card
                className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-6"
              >
                <span className="border border-[#3E8C84] bg-[#3E8C84]/16 px-3 py-1 poster-body text-[14px] font-bold uppercase tracking-[0.14em] text-[#F7C843]">
                  All 8 Slips Routed
                </span>
                <p
                  data-rythu-stars
                  aria-label={`${earnedStars} of 3 stars`}
                  className="poster-body text-[26px] tracking-[0.14em] text-[#F7C843] m-0"
                >
                  {formatStarRow(earnedStars)}
                  <span className="ml-2 text-[14px] tracking-normal text-[#EFE6D2]/75">
                    Best {Math.max(bestStars, earnedStars)}/3
                  </span>
                </p>
                <h4 className="poster-display text-[36px] sm:text-[46px] leading-none m-0">
                  {score}/{RYTHUVANI_SLIPS.length} routed cleanly
                </h4>
                <p className="poster-body text-[16px] leading-[1.52] text-[#EFE6D2]/90 max-w-lg m-0">
                  RythuVani scored 19/20 top-3 retrieval and 4/5 out-of-scope refusals on a
                  25-question test set across 5 central government schemes.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    data-rythu-replay
                    onClick={handleReplay}
                    className="poster-btn-primary min-h-[56px] px-7 text-[16px]"
                  >
                    Replay
                  </button>
                  <button
                    type="button"
                    data-next-project="rythuvani"
                    onClick={onNextProject}
                    className="poster-btn-secondary min-h-[56px] px-6 text-[16px]"
                  >
                    Next project
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="poster-btn-secondary min-h-[56px] px-6 text-[15px]"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center gap-5 py-4">
                {/* Active Question Slip (draggable + readable on desktop & mobile) */}
                <div
                  draggable
                  data-rythu-slip
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', String(current.id))}
                  className="mx-auto w-full max-w-xl border-2 border-[#F7C843] bg-[#EFE6D2] text-[#15110F] p-5 cursor-grab active:cursor-grabbing shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                >
                  <p className="poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#B95335] m-0 mb-1.5">
                    Question Slip {current.id} · Drag or choose a folder
                  </p>
                  <p className="poster-body text-[19px] sm:text-[21px] font-bold leading-snug m-0">
                    {current.te}
                  </p>
                  <p className="poster-body text-[15px] sm:text-[16px] text-[#3B302A] m-0 mt-1.5">
                    {current.en}
                  </p>
                </div>

                {/* 5 Scheme Folders + "No evidence" */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                  {RYTHUVANI_FOLDERS.map((folder) => {
                    const isNoEv = folder.id === 'no-evidence';
                    const isOver = dragOverId === folder.id;
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        data-rythu-folder={folder.id}
                        onDragOver={(e) => { e.preventDefault(); setDragOverId(folder.id); }}
                        onDragLeave={() => setDragOverId(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverId(null);
                          handleChoose(folder.id);
                        }}
                        onClick={() => handleChoose(folder.id)}
                        className={`min-h-[60px] px-3 py-2.5 border-2 poster-body text-[15px] font-bold cursor-pointer transition-colors ${
                          isOver
                            ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                            : isNoEv
                              ? 'border-[#E0452F]/80 bg-[#E0452F]/14 text-[#EFE6D2] hover:bg-[#E0452F] hover:text-[#EFE6D2]'
                              : 'border-[#3E8C84] bg-[#1E1815] text-[#EFE6D2] hover:bg-[#3E8C84] hover:text-[#15110F]'
                        }`}
                      >
                        {folder.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!done && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[#EFE6D2]/18">
                <p
                  data-rythu-feedback
                  aria-live="polite"
                  className={`poster-body text-[14px] sm:text-[15px] font-semibold m-0 px-3 py-2 border bg-[#1E1815] flex-1 ${
                    tone === 'ok'
                      ? 'border-[#3E8C84] text-[#F7C843]'
                      : tone === 'bad'
                        ? 'border-[#E0452F] text-[#EFE6D2]'
                        : 'border-[#EFE6D2]/22 text-[#EFE6D2]/88'
                  }`}
                >
                  {feedback}
                </p>
                <button
                  type="button"
                  data-rythu-replay
                  onClick={handleReplay}
                  className="poster-btn-secondary min-h-[44px] px-4 text-[14px] shrink-0"
                >
                  Replay
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
