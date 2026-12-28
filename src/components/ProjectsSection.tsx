import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT, type ProjectItem } from '../content';
import { MineMindsGame } from './MineMindsGame';
import {
  ProjectSceneModelSvg,
  ProjectSceneOrbitSvg,
  TransmissionTowerSvg,
} from './ProjectsArtwork';

gsap.registerPlugin(ScrollTrigger);

interface ProjectsSectionProps {
  prefersReducedMotion: boolean;
}

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

export function ProjectsSection({ prefersReducedMotion }: ProjectsSectionProps) {
  const { projects } = SITE_CONTENT;

  const galleryItems: ProjectItem[] = useMemo(() => projects, [projects]);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const sectionRef = useRef<HTMLElement | null>(null);

  // Subtle card sway for non-interactive hanging plates
  useEffect(() => {
    if (prefersReducedMotion || !sectionRef.current) return;
    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      let lastY = window.scrollY;
      let sway = 0;
      let rafId = 0;

      const tick = () => {
        const y = window.scrollY;
        const vel = Math.max(-14, Math.min(14, (y - lastY) * 0.25));
        lastY = y;
        sway = sway * 0.88 + vel * 0.12;

        cardsRef.current.forEach((el, idx) => {
          if (!el) return;
          const dir = idx % 2 === 0 ? 1 : -1;
          el.style.transform = `rotate(${(sway * 0.35 * dir).toFixed(2)}deg)`;
        });
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    });

    return () => mm.revert();
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIndex]);

  const selectedProject =
    selectedIndex !== null ? galleryItems[selectedIndex] : null;

  const openNext = () => {
    if (selectedIndex === null) return;
    setSelectedIndex((selectedIndex + 1) % galleryItems.length);
  };

  const mineMindsIndex = galleryItems.findIndex((p) => p.id === 'mine-minds');
  const mineMinds = mineMindsIndex >= 0 ? galleryItems[mineMindsIndex] : null;
  const otherProjects = galleryItems.filter((p) => p.id !== 'mine-minds');

  return (
    <section
      ref={sectionRef}
      id="chapter-satellites"
      data-chapter-id="satellites"
      data-chapter-index={2}
      aria-labelledby="heading-satellites"
      className="band-satellites relative w-full py-24 sm:py-32 pl-5 pr-14 sm:px-10 md:px-16 lg:pr-32 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* Huge left-aligned heading + altitude marker */}
        <header className="max-w-2xl mb-12 sm:mb-14">
          <div className="inline-flex items-center gap-3 mb-4">
            <span className="border border-[#E8862E] bg-[#E8862E]/15 text-[#E8862E] px-3 py-1 poster-body text-xs tracking-[0.2em] uppercase">
              2 km · Projects
            </span>
          </div>
          <h2
            id="heading-satellites"
            className="poster-display text-5xl sm:text-6xl md:text-7xl leading-[0.98] text-[#EFE6D2] m-0"
          >
            Things built
            <br />
            for orbit
          </h2>
          <p className="mt-4 poster-body text-base sm:text-lg text-[#EFE6D2]/85 m-0">
            Play the interactive Mine Minds rover mini-game right inside its card, or open any project for full case-study details.
          </p>
        </header>

        {/* Featured hanging card with LIVE playable Mine Minds mini-game */}
        {mineMinds && (
          <div className="relative pt-10 mb-14" id="project-card-mine-minds">
            <div className="pointer-events-none hidden md:block absolute -top-2 -left-4 z-0">
              <TransmissionTowerSvg className="w-14 h-44" />
            </div>
            <div className="pointer-events-none hidden md:block absolute -top-2 -right-4 z-0">
              <TransmissionTowerSvg className="w-14 h-44" />
            </div>
            <svg
              viewBox="0 0 1000 40"
              preserveAspectRatio="none"
              className="pointer-events-none hidden md:block absolute top-5 inset-x-4 w-[calc(100%-2rem)] h-10 z-0"
              aria-hidden="true"
            >
              <path
                d="M0 8 Q500 38 1000 8"
                fill="none"
                stroke="#EFE6D2"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
            </svg>

            <article className="relative z-10 poster-plate p-3 sm:p-7 md:mx-10 border-[#E8862E]/55">
              {/* Hanging brass clip */}
              <span
                className="pointer-events-none hidden md:block absolute -top-3 left-1/2 -translate-x-1/2 w-3 h-5 border border-[#E8862E] bg-[#0E0F1A]"
                aria-hidden="true"
              />

              <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
                <div className="max-w-2xl">
                  <p className="poster-eyebrow text-[#E8862E] m-0 mb-1.5">
                    Plate II · Playable mini-game · {mineMinds.date}
                  </p>
                  <h3 className="poster-display text-3xl sm:text-4xl text-[#EFE6D2] m-0">
                    {mineMinds.title}
                  </h3>
                  <p className="mt-2 poster-body text-base text-[#EFE6D2]/88 m-0">
                    {mineMinds.tagline}
                  </p>
                </div>

                <button
                  type="button"
                  data-cursor="open"
                  onClick={() => setSelectedIndex(mineMindsIndex)}
                  className="border border-[#EFE6D2]/55 bg-transparent hover:border-[#E8862E] hover:text-[#E8862E] text-[#EFE6D2] px-4 py-2 poster-body text-sm cursor-pointer transition-colors"
                >
                  Read case study →
                </button>
              </div>

              {/* Embedded playable Mine Minds rover mini-game */}
              <MineMindsGame />

              {/* Real resume tags & impact */}
              <div className="mt-5 pt-4 border-t border-[#EFE6D2]/16 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {mineMinds.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[#EFE6D2]/28 px-2.5 py-0.5 poster-body text-sm text-[#EFE6D2]/85"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="poster-body text-sm text-[#3E8C84] m-0">
                  {mineMinds.impact}
                </p>
              </div>
            </article>
          </div>
        )}

        {/* Remaining real project plates (RythuVani & Education Support) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 md:mx-10">
          {otherProjects.map((project, idx) => {
            const globalIdx = galleryItems.findIndex((p) => p.id === project.id);
            const roman = project.id === 'rythuvani' ? 'I' : 'III';
            return (
              <div
                key={project.id}
                ref={(el) => {
                  cardsRef.current[idx] = el;
                }}
                className="poster-plate origin-top transition-colors hover:border-[#E8862E] flex flex-col overflow-hidden"
              >
                <div className="relative w-full aspect-[16/10] border-b border-[#EFE6D2]/18 overflow-hidden bg-[#0E0F1A]">
                  {project.id === 'rythuvani' ? (
                    <ProjectSceneOrbitSvg className="w-full h-full" />
                  ) : (
                    <ProjectSceneModelSvg className="w-full h-full" />
                  )}
                  <span className="absolute top-3 left-3 bg-[#0E0F1A]/90 border border-[#EFE6D2]/35 px-2.5 py-0.5 poster-body text-xs tracking-[0.16em] uppercase text-[#EFE6D2]">
                    Plate {roman}
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex flex-col gap-3 flex-1 justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="poster-display text-2xl sm:text-3xl text-[#EFE6D2] m-0">
                        {project.title}
                      </h3>
                      <span className="poster-body text-sm text-[#3E8C84] shrink-0 pt-1">
                        {project.date}
                      </span>
                    </div>
                    <p className="mt-2 poster-body text-base text-[#EFE6D2]/85 m-0">
                      {project.tagline}
                    </p>
                  </div>

                  <div className="mt-3 pt-4 border-t border-[#EFE6D2]/16 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="border border-[#EFE6D2]/25 px-2 py-0.5 poster-body text-sm text-[#EFE6D2]/82"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      data-cursor="open"
                      onClick={() => setSelectedIndex(globalIdx)}
                      className="border border-[#E8862E] bg-[#E8862E]/12 hover:bg-[#E8862E] hover:text-[#0E0F1A] text-[#EFE6D2] px-3.5 py-1.5 poster-body text-sm cursor-pointer transition-colors"
                    >
                      Open →
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Case study modal */}
      <AnimatePresence>
        {selectedProject && selectedIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-study-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-[#080A11]/90 flex items-center justify-center p-4 sm:p-8"
            onClick={() => setSelectedIndex(null)}
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="poster-plate plate-hatch relative w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <p className="poster-eyebrow m-0 mb-1">
                    Case study {selectedIndex + 1} / {galleryItems.length} · {selectedProject.date}
                  </p>
                  <h3 id="case-study-title" className="poster-display text-3xl sm:text-4xl text-[#EFE6D2] m-0">
                    {selectedProject.title}
                  </h3>
                </div>
                <button
                  type="button"
                  data-cursor="close"
                  onClick={() => setSelectedIndex(null)}
                  className="border border-[#EFE6D2]/50 hover:border-[#E8862E] text-[#EFE6D2] px-3.5 py-1.5 poster-body text-sm cursor-pointer bg-transparent"
                >
                  Close
                </button>
              </div>

              <p className="poster-body text-base text-[#EFE6D2]/90 m-0 mb-5">
                {selectedProject.summary}
              </p>

              {selectedProject.highlights.length > 0 && (
                <ul className="pl-5 list-disc space-y-2 poster-body text-base text-[#EFE6D2]/85 mb-6">
                  {selectedProject.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}

              <div className="border-t border-[#EFE6D2]/16 pt-4 mb-5">
                <p className="poster-eyebrow mb-2 text-[#3E8C84] m-0">Outcome</p>
                <p className="poster-body text-base text-[#EFE6D2]/90 m-0">
                  {selectedProject.impact}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EFE6D2]/18">
                <div className="flex gap-4 poster-body text-sm">
                  {!isTodo(selectedProject.liveUrl) ? (
                    <a href={selectedProject.liveUrl} target="_blank" rel="noreferrer" className="text-[#E8862E] underline underline-offset-4">
                      Live
                    </a>
                  ) : (
                    <span className="text-[#EFE6D2]/50">Live: TODO</span>
                  )}
                  {!isTodo(selectedProject.repoUrl) ? (
                    <a href={selectedProject.repoUrl} target="_blank" rel="noreferrer" className="text-[#3E8C84] underline underline-offset-4">
                      Code
                    </a>
                  ) : (
                    <span className="text-[#EFE6D2]/50">Code: TODO</span>
                  )}
                </div>

                <button
                  type="button"
                  data-cursor="next"
                  onClick={openNext}
                  className="border border-[#E8862E] bg-[#E8862E] text-[#0E0F1A] px-4 py-1.5 poster-body text-sm font-semibold cursor-pointer"
                >
                  Next project →
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
