import { AnimatePresence, motion } from 'framer-motion';

interface SareeTryOnCaseStudyModalProps {
  open: boolean;
  onClose: () => void;
  onPlay: () => void;
}

const REPO_URL = 'https://github.com/Silpika29/Saree_Try_On_Virtually';

export function SareeTryOnCaseStudyModal({
  open,
  onClose,
  onPlay,
}: SareeTryOnCaseStudyModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="saree-case-title"
          data-saree-case-study-modal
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
                id="saree-case-title"
                className="poster-display text-[36px] sm:text-[48px] leading-[1.05] m-0"
              >
                Saree Try-On
              </h2>
              <p className="poster-body text-[18px] text-[#EFE6D2]/86 m-0 mt-2">
                Full-stack virtual saree try-on with real-time pose tracking, perspective warping, and merchant analytics.
              </p>
            </div>

            <section className="flex flex-col gap-1.5">
              <h3 className="poster-display text-[24px] m-0 text-[#F7C843]">Problem</h3>
              <p className="poster-body text-[18px] text-[#EFE6D2]/88 m-0 leading-snug">
                Shoppers often cannot visualize how a saree will drape before trying it on in person.
                <br />
                Boutiques also lack simple metrics showing which colors and sarees get viewed or chosen most.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[24px] m-0 text-[#F7C843]">What I built</h3>
              <ul className="list-disc marker:text-[#F7C843] poster-body text-[18px] text-[#EFE6D2]/88 pl-5 m-0 flex flex-col gap-1.5 leading-snug">
                <li>FastAPI + SQLite catalog backend with 5 seeded sarees and QR lookup (<code className="text-[#F7C843]">/api/sarees/qr/{'{qr_code}'}</code>)</li>
                <li>MediaPipe Pose tracking extracting shoulder, hip, and nose landmarks (<code className="text-[#F7C843]">pose_detection.py</code>)</li>
                <li>OpenCV 4-point perspective warp and alpha-blended overlay via live WebSocket (<code className="text-[#F7C843]">/api/tryon/ws</code>) and photo upload (<code className="text-[#F7C843]">/api/tryon/process-image</code>)</li>
                <li>React + TypeScript catalog, webcam try-on room, and merchant analytics dashboard tracking views, conversion rate, and peak hours</li>
              </ul>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="poster-display text-[24px] m-0 text-[#F7C843]">Stack</h3>
              <div className="flex flex-wrap gap-2">
                {['Python', 'FastAPI', 'OpenCV', 'MediaPipe', 'React', 'SQLite'].map((tag) => (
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
                data-saree-case-play
                onClick={onPlay}
                className="poster-btn-secondary min-h-[60px] px-7 text-[18px]"
              >
                Play
              </button>
              <button
                type="button"
                data-saree-case-close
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
