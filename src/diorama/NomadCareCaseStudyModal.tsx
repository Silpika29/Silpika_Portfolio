import { AnimatePresence, motion } from 'framer-motion';

interface NomadCareCaseStudyModalProps {
  open: boolean;
  onClose: () => void;
}

const REPO_URL = 'https://github.com/Silpika29/Nomad-Care';

export function NomadCareCaseStudyModal({ open, onClose }: NomadCareCaseStudyModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nomad-case-title"
          data-nomad-case-study-modal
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
                <p className="poster-eyebrow text-[14px] text-[#3E8C84] m-0 mb-1">Case Study · Prototype</p>
                <h2 id="nomad-case-title" className="poster-display text-[clamp(34px,6vw,58px)] leading-none m-0">
                  NomadCare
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
                Flutter UI prototype using mock data with no live backend.
              </p>
              <p className="poster-body text-[16px] text-[#EFE6D2]/82 m-0 mt-1">
                All doctor listings, translations, bookings, emergency alerts, and admin checks are local UI screens powered by Riverpod state and GoRouter navigation.
              </p>
            </div>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[26px] m-0 text-[#EFE6D2]">Problem</h3>
              <p className="poster-body text-[18px] text-[#EFE6D2]/86 m-0 leading-relaxed">
                Digital nomads, expats, and global travellers struggle to find clinics, explain symptoms across language barriers, and reach local emergency numbers in unfamiliar countries.
              </p>
            </section>

            <section className="flex flex-col gap-3">
              <h3 className="poster-display text-[26px] m-0 text-[#EFE6D2]">Screens built in the repo</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ['Doctor Finder & Search', 'SymptomSearchScreen filters General Physician, Gastroenterologist, and ENT Specialist across Fever, Cough, Stomach Pain, and Vomiting.'],
                  ['Medical Translator', 'TranslateScreen switches English phrases between Portuguese, Spanish, French, and German with a mock voice mic button.'],
                  ['Emergency Screen', 'EmergencyScreen shows a hold-for-3-seconds SOS alert UI that triggers a local confirmation snackbar.'],
                  ['Booking & Admin UI', 'Includes BookAppointmentScreen, RateVisitScreen, plus admin screens for language, license, pricing audit, and fraud flags.'],
                ].map(([title, body]) => (
                  <div key={title} className="border border-[#EFE6D2]/20 bg-[#1B1715] p-4">
                    <p className="poster-body text-[18px] font-bold text-[#F7C843] m-0 mb-1">{title}</p>
                    <p className="poster-body text-[16px] text-[#EFE6D2]/84 m-0 leading-relaxed">{body}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[26px] m-0 text-[#EFE6D2]">Stack (from pubspec.yaml)</h3>
              <div className="flex flex-wrap gap-2">
                {['Flutter', 'Dart', 'Riverpod', 'GoRouter', 'Google Fonts', 'Cached Network Image'].map((tag) => (
                  <span key={tag} className="border border-[#3E8C84]/70 bg-[#1E1815] px-3 py-1.5 poster-body text-[16px] font-semibold">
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
