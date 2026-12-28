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

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[26px] m-0">Problem</h3>
              <p className="poster-body text-[18px] text-[#EFE6D2]/86 m-0 leading-relaxed max-w-2xl">
                Community education efforts are often scattered across separate channels.
                <br />
                People who want to help need one clear place to sign in, explore roles, and view learner profiles.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[26px] m-0">What I built</h3>
              <ul className="poster-body text-[18px] text-[#EFE6D2]/86 pl-5 m-0 flex flex-col gap-2 leading-relaxed">
                <li>
                  Supabase authentication with <code className="text-[#F7C843]">profiles</code> and <code className="text-[#F7C843]">user_roles</code> tables backing the role-based dashboard (<code className="text-[#F7C843]">/dashboard</code>).
                </li>
                <li>
                  Landing page sections and 3 sample learner profile pages (<code className="text-[#F7C843]">children.$childId.tsx</code>) showing goals, progress, and recent lessons.
                </li>
                <li>
                  EduAI Mentor chat UI connected to a streaming <code className="text-[#F7C843]">/api/chat</code> route.
                </li>
              </ul>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[26px] m-0">Stack</h3>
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
