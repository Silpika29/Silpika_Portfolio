import { AnimatePresence, motion } from 'framer-motion';
import { type DioramaChapter, VERIFIED_PROJECTS } from './chapters';

interface ChapterHudProps {
  chapter: DioramaChapter;
  visible: boolean;
  onOpenReadMore: (chapter: DioramaChapter) => void;
}

/**
 * Fixed HTML HUD overlay for the currently active chapter.
 * Eliminates sticky-release clipping while keeping text real HTML and never blocking scroll.
 */
export function ChapterHud({ chapter, visible, onOpenReadMore }: ChapterHudProps) {
  const isProjects = chapter.id === 'projects';

  return (
    <div
      aria-live="polite"
      className={`fixed top-14 inset-x-0 bottom-10 z-[30] pointer-events-none flex flex-col justify-between px-5 sm:px-10 lg:px-14 pt-4 sm:pt-7 pb-5 sm:pb-6 transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={chapter.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <p className="poster-eyebrow text-[12px] sm:text-[14px] text-[#F7C843] m-0 mb-1 sm:mb-1.5 drop-shadow-[0_2px_6px_rgba(21,17,15,0.92)]">
            {chapter.eyebrow}
          </p>
          {chapter.id === 'home' ? (
            <h1
              id={`heading-${chapter.id}`}
              className="poster-display text-[clamp(42px,10.5vw,100px)] leading-[0.94] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.9)]"
            >
              {chapter.heading}
            </h1>
          ) : (
            <h2
              id={`heading-${chapter.id}`}
              className="poster-display text-[clamp(42px,10.5vw,100px)] leading-[0.94] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.9)]"
            >
              {chapter.heading}
            </h2>
          )}
          <p className="mt-1.5 sm:mt-2.5 poster-body text-[15px] sm:text-[22px] leading-[1.3] text-[#EFE6D2]/92 m-0 max-w-xl drop-shadow-[0_2px_10px_rgba(21,17,15,0.92)]">
            {chapter.oneLiner}
          </p>
        </motion.div>
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3">
        <div className="max-w-lg border border-[#EFE6D2]/24 bg-[#15110F]/84 backdrop-blur-[2px] px-3 py-2 sm:px-3.5 sm:py-2.5">
          <span className="block poster-body text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.14em] text-[#E8862E]">
            Phase A · Grey-block ({chapter.targetPhase})
          </span>
          <p className="poster-body text-[12px] sm:text-[15px] text-[#EFE6D2]/88 m-0 mt-0.5 leading-snug">
            {chapter.activityHint}
          </p>
          {isProjects && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {VERIFIED_PROJECTS.map((p) => (
                <span
                  key={p.id}
                  className="border border-[#EFE6D2]/26 bg-[#1E1815] px-1.5 py-0.5 poster-body text-[11px] sm:text-[12px] text-[#EFE6D2]/90"
                >
                  {p.title}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          data-read-more={chapter.id}
          onClick={() => onOpenReadMore(chapter)}
          className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} self-start sm:self-end poster-btn-secondary min-h-[42px] sm:min-h-[48px] px-4 sm:px-5 py-2 text-[13px] sm:text-[14px]`}
          style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
        >
          Read more
        </button>
      </div>
    </div>
  );
}

interface ReadMoreDrawerProps {
  chapter: DioramaChapter | null;
  onClose: () => void;
}

export function ReadMoreDrawer({ chapter, onClose }: ReadMoreDrawerProps) {
  return (
    <AnimatePresence>
      {chapter && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="read-more-title"
          className="fixed inset-0 z-[95] flex items-end sm:items-stretch sm:justify-end"
        >
          <motion.button
            type="button"
            aria-label="Close details panel"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#0E0B0A]/72 border-0 cursor-pointer"
          />

          <motion.aside
            initial={{ y: 40, x: 0, opacity: 0 }}
            animate={{ y: 0, x: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:max-w-lg max-h-[82vh] sm:max-h-screen overflow-y-auto bg-[#15110F] border-t-2 sm:border-t-0 sm:border-l-2 border-[#E8862E] p-6 sm:p-8 flex flex-col gap-5 text-[#EFE6D2]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="poster-eyebrow text-[#F7C843] m-0 mb-1">
                  {chapter.eyebrow}
                </p>
                <h3
                  id="read-more-title"
                  className="poster-display text-[32px] sm:text-[38px] leading-[1.02] text-[#EFE6D2] m-0"
                >
                  {chapter.readMoreTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="border border-[#EFE6D2]/35 hover:border-[#F7C843] bg-[#1E1815] text-[#EFE6D2] hover:text-[#F7C843] px-3 py-1.5 poster-body text-[14px] font-semibold cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {chapter.readMoreParagraphs.map((p, idx) => (
                <p key={idx} className="poster-body text-[16px] leading-[1.58] text-[#EFE6D2]/90 m-0">
                  {p}
                </p>
              ))}
            </div>

            {chapter.readMoreBullets.length > 0 && (
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 poster-body text-[15px] leading-[1.45] text-[#EFE6D2]/92">
                {chapter.readMoreBullets.map((line, i) => (
                  <li key={i} className="pl-3.5 border-l-2 border-[#3E8C84]">
                    {line}
                  </li>
                ))}
              </ul>
            )}

            {chapter.id === 'projects' && (
              <div className="flex flex-col gap-3 pt-1">
                {VERIFIED_PROJECTS.map((proj) => (
                  <div key={proj.id} className="border border-[#EFE6D2]/22 bg-[#1E1815] p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="poster-display text-[22px] text-[#F7C843] m-0">{proj.title}</h4>
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="poster-body text-[13px] font-semibold text-[#3E8C84] hover:text-[#F7C843] underline"
                      >
                        GitHub
                      </a>
                    </div>
                    <p className="poster-body text-[14px] text-[#EFE6D2]/88 m-0 mt-1">
                      {proj.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFE6D2]/18">
              {chapter.readMoreTags.map((tag) => (
                <span
                  key={tag}
                  className="border border-[#EFE6D2]/28 bg-[#1E1815] px-2.5 py-1 poster-body text-[13px] font-semibold text-[#EFE6D2]/90"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
