import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { APPROVED_NARL_BULLETS, BA_BULLETS } from './chapters';

export type ExperienceCaseId = 'narl' | 'ba' | null;

interface ExperienceCaseStudyModalProps {
  activeId: ExperienceCaseId;
  onClose: () => void;
  onTryNarl: () => void;
  onTryBa: () => void;
}

export function ExperienceCaseStudyModal({
  activeId,
  onClose,
  onTryNarl,
  onTryBa,
}: ExperienceCaseStudyModalProps) {
  useEffect(() => {
    if (!activeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeId, onClose]);

  const isNarl = activeId === 'narl';

  return (
    <AnimatePresence>
      {activeId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exp-cs-title"
          data-exp-case-study={activeId}
          className="fixed inset-0 z-[115] overflow-y-auto bg-[#15110F] text-[#EFE6D2]"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-[980px] px-5 sm:px-10 py-8 sm:py-12 flex flex-col gap-9"
          >
            {/* Header matching Project City case-study modals */}
            <header className="flex items-start justify-between gap-4 border-b border-[#EFE6D2]/20 pb-6">
              <div>
                <p className="poster-eyebrow text-[#F7C843] m-0 mb-1.5">
                  {isNarl
                    ? 'Experience · 1 of 2 · Jun 2025 – Jul 2025'
                    : 'Experience · 2 of 2 · Dec 2024'}
                </p>
                <h2
                  id="exp-cs-title"
                  className="poster-display text-[clamp(40px,9vw,76px)] leading-[0.94] m-0"
                >
                  {isNarl ? 'NARL, ISRO' : 'British Airways'}
                </h2>
                <p className="mt-2 poster-body text-[18px] text-[#EFE6D2]/88 m-0">
                  {isNarl
                    ? 'AI/ML Research Intern · National Atmospheric Research Laboratory'
                    : 'Virtual experience program (Forage) · Data Cleaning & EDA'}
                </p>
              </div>
              <button
                type="button"
                data-exp-cs-close
                onClick={onClose}
                className="poster-btn-secondary min-h-[52px] px-5 text-[14px] shrink-0"
              >
                Close (Esc)
              </button>
            </header>

            {/* 1. What it was */}
            <section className="flex flex-col gap-3">
              <h3 className="poster-display text-[28px] sm:text-[32px] text-[#F7C843] m-0">
                What it was
              </h3>
              <p className="poster-body text-[17px] sm:text-[18px] leading-[1.58] text-[#EFE6D2]/90 m-0">
                {isNarl
                  ? 'A research internship at the National Atmospheric Research Laboratory (NARL), ISRO, building an atmospheric observation monitoring prototype with rule-based anomaly detection and separately processing radar and lidar records on HPC systems.'
                  : 'A structured, task-based Machine Learning Virtual Experience Program with British Airways on Forage focused on cleaning, preprocessing, and profiling tabular datasets prior to modeling.'}
              </p>
            </section>

            {/* 2. What I did */}
            <section className="flex flex-col gap-3">
              <h3 className="poster-display text-[28px] sm:text-[32px] text-[#F7C843] m-0">
                What I did
              </h3>
              <ul className="m-0 pl-5 list-disc marker:text-[#E8862E] flex flex-col gap-2.5 poster-body text-[16px] sm:text-[18px] leading-[1.5] text-[#EFE6D2]/90">
                {(isNarl ? APPROVED_NARL_BULLETS : BA_BULLETS).map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </section>

            {/* 3. Stack */}
            <section className="flex flex-col gap-3">
              <h3 className="poster-display text-[28px] sm:text-[32px] text-[#F7C843] m-0">
                Stack
              </h3>
              <div className="flex flex-wrap gap-2">
                {(isNarl
                  ? ['FastAPI', 'React', 'pytest', 'Pandas', 'Rule-based Anomaly Detection', 'HPC']
                  : ['Python', 'Pandas', 'EDA', 'Data Cleaning', 'Data Preprocessing']
                ).map((tag) => (
                  <span
                    key={tag}
                    className="px-3.5 py-2 border border-[#EFE6D2]/28 bg-[#1E1815] poster-body text-[15px] font-semibold text-[#EFE6D2]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </section>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EFE6D2]/15">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (isNarl) onTryNarl();
                  else onTryBa();
                }}
                className="poster-btn-primary min-h-[58px] px-6 text-[16px]"
              >
                {isNarl ? 'Spot the anomaly' : 'Clean the data'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="poster-btn-secondary min-h-[58px] px-6 text-[16px]"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
