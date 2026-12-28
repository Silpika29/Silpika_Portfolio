import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface RythuVaniCaseStudyModalProps {
  open: boolean;
  onClose: () => void;
}

export function RythuVaniCaseStudyModal({ open, onClose }: RythuVaniCaseStudyModalProps) {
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

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rythu-cs-title"
          data-rythu-case-study
          className="fixed inset-0 z-[115] overflow-y-auto bg-[#15110F] text-[#EFE6D2]"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-[980px] px-5 sm:px-10 py-8 sm:py-12 flex flex-col gap-10"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#EFE6D2]/20 pb-6">
              <div>
                <p className="poster-eyebrow text-[#F7C843] m-0 mb-1.5">Case Study · Project 02</p>
                <h2
                  id="rythu-cs-title"
                  className="poster-display text-[clamp(40px,9vw,76px)] leading-[0.94] m-0"
                >
                  RythuVani
                </h2>
                <p className="mt-2 poster-body text-[18px] text-[#EFE6D2]/88 m-0">
                  Voice-first Telugu/English RAG assistant for government farmer schemes.
                </p>
              </div>
              <button
                type="button"
                data-rythu-cs-close
                onClick={onClose}
                className="border border-[#EFE6D2]/40 hover:border-[#F7C843] bg-[#1E1815] text-[#EFE6D2] hover:text-[#F7C843] px-4 py-2 poster-body text-[15px] font-semibold cursor-pointer shrink-0"
              >
                Close (Esc)
              </button>
            </header>

            {/* Voice -> Search -> Answer with source or refuse */}
            <section className="border border-[#EFE6D2]/24 bg-[#1B1512] p-6">
              <h3 className="poster-display text-[28px] text-[#EFE6D2] m-0 mb-4">How it works</h3>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-3">
                <div className="border-2 border-[#F7C843] bg-[#15110F] p-4">
                  <p className="poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#F7C843] m-0">
                    1 · Voice question
                  </p>
                  <p className="poster-body text-[15px] text-[#EFE6D2] font-semibold m-0 mt-1">
                    Telugu or English
                  </p>
                  <p className="poster-body text-[13px] text-[#EFE6D2]/80 m-0 mt-1">
                    React 19 voice UI using Web Speech API and 233-key localization.
                  </p>
                </div>

                <div className="hidden md:block poster-display text-[32px] text-[#E8862E] text-center">→</div>
                <div className="md:hidden poster-display text-[26px] text-[#E8862E] text-center">↓</div>

                <div className="border-2 border-[#3E8C84] bg-[#15110F] p-4">
                  <p className="poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#3E8C84] m-0">
                    2 · Search scheme documents
                  </p>
                  <p className="poster-body text-[15px] text-[#EFE6D2] font-semibold m-0 mt-1">
                    PDF Chunking + ChromaDB
                  </p>
                  <p className="poster-body text-[13px] text-[#EFE6D2]/80 m-0 mt-1">
                    RAG pipeline over 5 government schemes via JWT-protected FastAPI backend with rate limiting.
                  </p>
                </div>

                <div className="hidden md:block poster-display text-[32px] text-[#E8862E] text-center">→</div>
                <div className="md:hidden poster-display text-[26px] text-[#E8862E] text-center">↓</div>

                <div className="border-2 border-[#E0452F] bg-[#15110F] p-4">
                  <p className="poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#E0452F] m-0">
                    3 · Answer with source, or refuse
                  </p>
                  <p className="poster-body text-[15px] text-[#EFE6D2] font-semibold m-0 mt-1">
                    Cited Answer / Fallback
                  </p>
                  <p className="poster-body text-[13px] text-[#EFE6D2]/80 m-0 mt-1">
                    Gemini generates cited answers backed by PDF chunks, or triggers a no-evidence refusal when unsupported.
                  </p>
                </div>
              </div>
            </section>

            {/* Verified facts from src/content.ts */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-[#EFE6D2]/24 bg-[#1E1815] p-5">
                <h3 className="poster-display text-[28px] text-[#F7C843] m-0 mb-2">Problem</h3>
                <p className="poster-body text-[16px] leading-[1.58] text-[#EFE6D2]/90 m-0">
                  Farmers often need to check government scheme rules published as long English
                  PDFs. RythuVani lets users ask in Telugu or English by speaking and returns
                  grounded answers with citations rather than guessing.
                </p>
              </div>
              <div className="border border-[#EFE6D2]/24 bg-[#1E1815] p-5">
                <h3 className="poster-display text-[28px] text-[#F7C843] m-0 mb-2">Evaluation (from resume)</h3>
                <ul className="list-none m-0 p-0 flex flex-col gap-2 poster-body text-[15px] leading-[1.45] text-[#EFE6D2]/90">
                  <li className="pl-3 border-l-2 border-[#3E8C84]">
                    <strong>19/20</strong> top-3 retrieval on a 25-question test set.
                  </li>
                  <li className="pl-3 border-l-2 border-[#E8862E]">
                    <strong>4/5</strong> out-of-scope refusals using the no-evidence fallback.
                  </li>
                  <li className="pl-3 border-l-2 border-[#F7C843]">
                    JWT-protected FastAPI backend with rate limiting and React 19 UI (233-key localization).
                  </li>
                </ul>
              </div>
            </section>

            <section className="flex flex-wrap gap-2 border-t border-[#EFE6D2]/20 pt-6">
              {['Python', 'FastAPI', 'ChromaDB', 'Gemini API', 'React', 'RAG', 'Web Speech API', 'JWT'].map((tag) => (
                <span key={tag} className="border border-[#EFE6D2]/28 bg-[#1E1815] px-3 py-1 poster-body text-[13px] font-semibold">
                  {tag}
                </span>
              ))}
            </section>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
