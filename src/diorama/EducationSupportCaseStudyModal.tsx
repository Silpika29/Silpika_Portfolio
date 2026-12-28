import { AnimatePresence, motion } from 'framer-motion';

interface EducationSupportCaseStudyModalProps {
  open: boolean;
  onClose: () => void;
}

const REPO_URL = 'https://github.com/Silpika29/eduforall-global';

export function EducationSupportCaseStudyModal({
  open,
  onClose,
}: EducationSupportCaseStudyModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edu-case-title"
          data-edu-case-study-modal
          className="fixed inset-0 z-[115] flex items-stretch justify-center bg-[#15110F] text-[#EFE6D2] overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-4xl px-5 sm:px-10 py-8 flex flex-col gap-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE6D2]/20 pb-4">
              <div>
                <p className="poster-eyebrow text-[14px] text-[#E8862E] m-0 mb-1">
                  Case Study · Best Project Award
                </p>
                <h2 id="edu-case-title" className="poster-display text-[clamp(34px,6vw,58px)] leading-none m-0">
                  Education Support
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="border border-[#EFE6D2]/35 bg-[#1E1815] hover:border-[#F7C843] text-[#EFE6D2] hover:text-[#F7C843] px-5 min-h-[52px] poster-body text-[16px] font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="border-l-4 border-[#F7C843] bg-[#1E1815] p-4">
              <p className="poster-body text-[18px] font-semibold text-[#F7C843] m-0">
                Concept demo with sample profiles
              </p>
              <p className="poster-body text-[16px] text-[#EFE6D2]/82 m-0 mt-1">
                Aisha, Mateo, and Priya are sample profiles from <code className="text-[#F7C843]">src/lib/children-data.ts</code> — not real children.
              </p>
            </div>

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-[#3E8C84]/70 bg-[#1B1715] p-4">
                <h3 className="poster-display text-[24px] m-0 mb-2 text-[#6CE0D4]">
                  Exists in code today
                </h3>
                <ul className="poster-body text-[16px] text-[#EFE6D2]/86 pl-5 m-0 flex flex-col gap-1.5">
                  <li>React 19, TypeScript, Vite, TanStack Start/Router, Tailwind v4</li>
                  <li>Supabase auth + SQL tables for <code className="text-[#F7C843]">profiles</code> and <code className="text-[#F7C843]">user_roles</code> (volunteer, expert, sponsor, admin)</li>
                  <li>Role-based dashboard (<code className="text-[#F7C843]">/dashboard</code>) and auth flow (<code className="text-[#F7C843]">/auth</code>)</li>
                  <li>3 sample learner profiles and detail pages (<code className="text-[#F7C843]">children.$childId.tsx</code>)</li>
                  <li>EduAI Mentor streaming chat UI + <code className="text-[#F7C843]">/api/chat</code> endpoint</li>
                </ul>
              </div>

              <div className="border border-[#E8862E]/70 bg-[#1B1715] p-4">
                <h3 className="poster-display text-[24px] m-0 mb-2 text-[#F7C843]">
                  Planned (not yet built)
                </h3>
                <ul className="poster-body text-[16px] text-[#EFE6D2]/86 pl-5 m-0 flex flex-col gap-1.5">
                  <li>Automated AI matching between learners and mentors/experts</li>
                  <li>Live sponsorship payment checkout and donation ledger</li>
                  <li>Physical supply delivery tracking (books, tablets, school bags)</li>
                  <li>Real-time 40+ language translation &amp; literacy heatmap</li>
                  <li>Verified mentor onboarding and emergency child SOS workflows</li>
                </ul>
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[26px] m-0">Stack (from eduforall-global)</h3>
              <div className="flex flex-wrap gap-2">
                {['React', 'TypeScript', 'Vite', 'Supabase'].map((tag) => (
                  <span key={tag} className="border border-[#E8862E]/70 bg-[#1E1815] px-3 py-1.5 poster-body text-[16px] font-semibold">
                    {tag}
                  </span>
                ))}
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-3 pt-2 pb-6">
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="poster-btn-primary no-underline min-h-[56px] px-7 text-[18px]"
              >
                Open GitHub
              </a>
              <button
                type="button"
                onClick={onClose}
                className="poster-btn-secondary min-h-[56px] px-7 text-[18px]"
              >
                Back to diorama
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
