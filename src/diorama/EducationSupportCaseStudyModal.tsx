import { AnimatePresence, motion } from 'framer-motion';

interface EducationSupportCaseStudyModalProps {
  open: boolean;
  onClose: () => void;
  onPlay: () => void;
}

const REPO_URL = 'https://github.com/Silpika29/eduforall-global';

const ROLE_CARDS = [
  {
    id: 'volunteer',
    name: 'Volunteer',
    accent: '#3E8C84',
    points: ['Mentor 1-on-1', 'Lead study groups', "Track a child's growth"],
  },
  {
    id: 'expert',
    name: 'Expert',
    accent: '#E8862E',
    points: ['Build curriculums', 'Train volunteers', 'Give career guidance'],
  },
  {
    id: 'sponsor',
    name: 'Sponsor',
    accent: '#E0452F',
    points: ["Fund a child's year", 'See transparent reports', 'Make direct impact'],
  },
] as const;

function RoleIllustration({ id, accent }: { id: 'volunteer' | 'expert' | 'sponsor'; accent: string }) {
  return (
    <svg viewBox="0 0 64 48" className="w-16 h-12 shrink-0" aria-hidden="true">
      <rect x="0" y="0" width="64" height="48" rx="4" fill="#15110F" stroke={accent} strokeWidth="1.5" />
      {id === 'volunteer' && (
        <>
          <circle cx="24" cy="18" r="6" fill="#C68B62" />
          <rect x="17" y="25" width="14" height="14" rx="2" fill={accent} />
          <rect x="35" y="21" width="14" height="10" rx="1" fill="#F7C843" />
          <rect x="37" y="31" width="14" height="8" rx="1" fill="#EFE6D2" />
        </>
      )}
      {id === 'expert' && (
        <>
          <circle cx="22" cy="18" r="6" fill="#C68B62" />
          <rect x="15" y="25" width="14" height="14" rx="2" fill={accent} />
          <rect x="33" y="13" width="22" height="16" rx="1" fill="#213B38" stroke="#EFE6D2" strokeWidth="1.2" />
          <line x1="37" y1="19" x2="50" y2="19" stroke="#F7C843" strokeWidth="1.8" />
          <line x1="37" y1="24" x2="46" y2="24" stroke="#EFE6D2" strokeWidth="1.5" />
        </>
      )}
      {id === 'sponsor' && (
        <>
          <circle cx="22" cy="18" r="6" fill="#C68B62" />
          <rect x="15" y="25" width="14" height="14" rx="2" fill={accent} />
          <rect x="34" y="21" width="20" height="16" rx="2" fill="#8C5D3B" stroke="#F7C843" strokeWidth="1.2" />
          <rect x="38" y="14" width="12" height="7" rx="1" fill="#F7C843" />
        </>
      )}
    </svg>
  );
}

export function EducationSupportCaseStudyModal({
  open,
  onClose,
  onPlay,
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
            <div className="border-b border-[#EFE6D2]/20 pb-4">
              <h2
                id="edu-case-title"
                className="poster-display text-[36px] sm:text-[48px] leading-[1.05] m-0"
              >
                Education Support
              </h2>
              <p className="poster-body text-[18px] text-[#EFE6D2]/86 m-0 mt-2">
                A web platform connecting volunteers, experts and sponsors to support children&apos;s education.
              </p>
            </div>

            <section className="flex flex-col gap-1.5">
              <h3 className="poster-display text-[24px] m-0 text-[#F7C843]">Problem</h3>
              <p className="poster-body text-[18px] text-[#EFE6D2]/88 m-0 leading-snug">
                Community education support is often scattered across separate channels.
                <br />
                Helpers need one place to explore roles and view learner profiles.
              </p>
            </section>

            <section className="flex flex-col gap-3">
              <h3 className="poster-display text-[24px] m-0 text-[#F7C843]">
                Three people <span className="block sm:inline poster-body text-[15px] font-normal text-[#EFE6D2]/70">(roles described on the platform)</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ROLE_CARDS.map((card) => (
                  <div
                    key={card.id}
                    data-edu-role-card={card.id}
                    className="border border-[#EFE6D2]/22 bg-[#1B1715] p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <RoleIllustration id={card.id} accent={card.accent} />
                      <p className="poster-display text-[24px] m-0 text-[#EFE6D2]">{card.name}</p>
                    </div>
                    <ul className="list-disc marker:text-[#F7C843] poster-body text-[18px] text-[#EFE6D2]/86 pl-5 m-0 flex flex-col gap-1 leading-snug">
                      {card.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[24px] m-0 text-[#F7C843]">What I built</h3>
              <ul className="list-disc marker:text-[#F7C843] poster-body text-[18px] text-[#EFE6D2]/88 pl-5 m-0 flex flex-col gap-1.5 leading-snug">
                <li>Sign-in with roles (<code className="text-[#F7C843]">profiles</code> and <code className="text-[#F7C843]">user_roles</code> in Supabase)</li>
                <li>Role-based dashboard (<code className="text-[#F7C843]">/dashboard</code>)</li>
                <li>Sample child profiles (<code className="text-[#F7C843]">children.$childId.tsx</code>)</li>
                <li>AI mentor chat UI connected to <code className="text-[#F7C843]">/api/chat</code></li>
              </ul>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[24px] m-0 text-[#F7C843]">Stack</h3>
              <div className="flex flex-wrap gap-2">
                {['React', 'TypeScript', 'Vite', 'Supabase'].map((tag) => (
                  <span
                    key={tag}
                    className="border border-[#E8862E]/70 bg-[#1E1815] px-3.5 py-1.5 poster-body text-[18px] font-semibold"
                  >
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
                className="poster-btn-primary no-underline min-h-[60px] px-7 text-[18px]"
              >
                GitHub
              </a>
              <button
                type="button"
                data-edu-case-play
                onClick={onPlay}
                className="poster-btn-secondary min-h-[60px] px-7 text-[18px]"
              >
                Play
              </button>
              <button
                type="button"
                data-edu-case-close
                onClick={onClose}
                className="poster-btn-secondary min-h-[60px] px-7 text-[18px]"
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
