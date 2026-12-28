import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';
import { WorkbenchRuleSvg } from './PayloadOffDutyArtwork';

interface PayloadSectionProps {
  prefersReducedMotion: boolean;
}

interface SkillChip {
  id: string;
  label: string;
  category: string;
}

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

export function PayloadSection({ prefersReducedMotion }: PayloadSectionProps) {
  const { payload, skills, projects } = SITE_CONTENT;

  const allStickers: SkillChip[] = useMemo(() => {
    const out: SkillChip[] = [];
    skills.forEach((group) => {
      group.items.forEach((item, itemIdx) => {
        out.push({
          id: `${group.id}-${itemIdx}`,
          label: item,
          category: group.category,
        });
      });
    });
    return out;
  }, [skills]);

  const marqueeLoop = useMemo(() => {
    if (allStickers.length === 0) return [];
    const repeats = Math.max(2, Math.ceil(10 / allStickers.length));
    const singleHalf: SkillChip[] = [];
    for (let r = 0; r < repeats; r++) {
      allStickers.forEach((s, i) => singleHalf.push({ ...s, id: `mq-${r}-${i}-${s.id}` }));
    }
    return singleHalf;
  }, [allStickers]);

  const [loadedIds, setLoadedIds] = useState<string[]>([]);
  const [isOverBay, setIsOverBay] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const halfRef = useRef<HTMLDivElement | null>(null);

  const toggleSticker = useCallback((id: string) => {
    setLoadedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const loadSticker = useCallback((id: string) => {
    setLoadedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const unloadAll = useCallback(() => setLoadedIds([]), []);

  const loadedStickers = useMemo(
    () => allStickers.filter((s) => loadedIds.includes(s.id)),
    [allStickers, loadedIds],
  );

  const matchingProjects = useMemo(() => {
    if (loadedStickers.length === 0) return [];
    const selectedNormalized = new Set(loadedStickers.map((s) => s.label.trim().toLowerCase()));
    return projects.filter((proj) =>
      proj.tags.some((tag) => selectedNormalized.has(tag.trim().toLowerCase())),
    );
  }, [loadedStickers, projects]);

  useEffect(() => {
    if (prefersReducedMotion || marqueePaused) return;
    const track = trackRef.current;
    const half = halfRef.current;
    if (!track || !half) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let offsetX = 0;
    let velocityBoost = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const currentScrollY = window.scrollY;
      const scrollDelta = Math.abs(currentScrollY - lastScrollY);
      lastScrollY = currentScrollY;

      const instantBoost = Math.min(340, scrollDelta * 7.5);
      velocityBoost = velocityBoost * 0.9 + instantBoost * 0.1;

      offsetX += (36 + velocityBoost) * dt;

      const halfWidth = half.scrollWidth || 1;
      if (offsetX >= halfWidth) offsetX -= halfWidth;

      track.style.transform = `translate3d(${-offsetX}px, 0, 0)`;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion, marqueePaused, marqueeLoop.length]);

  const handleDragStart = (event: React.DragEvent<HTMLButtonElement>, id: string) => {
    event.dataTransfer.setData('text/plain', id);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOverBay = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (!isOverBay) setIsOverBay(true);
  };

  const handleDropOnBay = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsOverBay(false);
    const id = event.dataTransfer.getData('text/plain');
    if (id && allStickers.some((s) => s.id === id)) loadSticker(id);
  };

  return (
    <section
      id="chapter-payload"
      data-chapter-id="payload"
      data-chapter-index={4}
      aria-labelledby="heading-payload"
      className="band-payload relative w-full py-24 sm:py-32 px-5 sm:px-10 md:px-16 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-6xl">
        <header className="max-w-2xl mb-12">
          <span className="inline-block border border-[#E8862E] bg-[#E8862E]/18 text-[#F7C843] px-3 py-1 poster-body text-[14px] font-semibold tracking-[0.14em] uppercase mb-4">
            4 km · Skills
          </span>
          <h2
            id="heading-payload"
            className="poster-display text-5xl sm:text-6xl md:text-7xl leading-[0.98] text-[#EFE6D2] m-0"
          >
            {payload.heading}
          </h2>
          <p className="mt-3 poster-body text-[17px] sm:text-lg text-[#EFE6D2]/88 m-0">
            {payload.subtitle}
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Tool tags */}
          <div className="lg:col-span-5 poster-plate plate-hatch p-6">
            <h3 className="poster-display text-2xl text-[#EFE6D2] m-0 mb-4">
              {payload.trayTitle}
            </h3>

            <div className="space-y-5">
              {skills.map((group) => (
                <div key={group.id}>
                  <p className="poster-eyebrow m-0 mb-2.5 text-[#3E8C84]">
                    {isTodo(group.category) ? 'Category: TODO' : group.category}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {group.items
                      .filter((item) => !isTodo(item))
                      .map((item, itemIdx) => {
                      const chipId = `${group.id}-${itemIdx}`;
                      const isLoaded = loadedIds.includes(chipId);
                      return (
                        <button
                          key={chipId}
                          type="button"
                          draggable
                          data-cursor="drag"
                          aria-pressed={isLoaded}
                          onDragStart={(e) => handleDragStart(e, chipId)}
                          onClick={() => toggleSticker(chipId)}
                          className={`border px-3 py-1.5 poster-body text-[14px] font-semibold tracking-[0.06em] cursor-grab active:cursor-grabbing transition-colors ${
                            isLoaded
                              ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                              : 'border-[#EFE6D2]/32 bg-transparent text-[#EFE6D2] hover:border-[#E8862E]'
                          }`}
                        >
                          {isLoaded ? '− ' : '+ '}
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Workbench drop area & matches */}
          <div className="lg:col-span-7 flex flex-col">
            <WorkbenchRuleSvg isOver={isOverBay} className="w-full h-9" />
            <div
              onDragOver={handleDragOverBay}
              onDragLeave={() => setIsOverBay(false)}
              onDrop={handleDropOnBay}
              className={`border border-t-0 p-6 transition-colors ${
                isOverBay
                  ? 'border-[#E8862E] bg-[#1A262B]'
                  : 'border-[#EFE6D2]/20 bg-[#1E1815]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="poster-display text-2xl text-[#EFE6D2] m-0">
                  {payload.bayTitle}
                </h3>
                {loadedStickers.length > 0 && (
                  <button
                    type="button"
                    data-cursor="clear"
                    onClick={unloadAll}
                    className="poster-btn-secondary py-1 px-3 text-[11px]"
                  >
                    {payload.clearBayLabel}
                  </button>
                )}
              </div>

              <div
                className="min-h-[72px] border border-dashed border-[#EFE6D2]/28 bg-[#15110F] p-3 flex flex-wrap items-center gap-2"
                aria-label="Selected tools on workbench"
              >
                {loadedStickers.length === 0 ? (
                  <p className="poster-note text-lg text-[#EFE6D2]/60 m-0">
                    {payload.bayHint}
                  </p>
                ) : (
                  loadedStickers.map((chip) => (
                    <motion.button
                      key={chip.id}
                      type="button"
                      data-cursor="remove"
                      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onClick={() => toggleSticker(chip.id)}
                      aria-label={`Remove ${chip.label} from workbench`}
                      className="border border-[#3E8C84] bg-[#163538] text-[#EFE6D2] px-3 py-1 poster-body text-xs tracking-[0.12em] uppercase cursor-pointer hover:border-[#E8862E]"
                    >
                      {isTodo(chip.label) ? 'TODO: Tool' : chip.label} ×
                    </motion.button>
                  ))
                )}
              </div>

              <div className="mt-6" aria-live="polite">
                <h4 className="poster-eyebrow m-0 mb-3 text-[#EFE6D2]/70">
                  {payload.matchesTitle} ({matchingProjects.length})
                </h4>

                {loadedStickers.length === 0 ? (
                  <p className="poster-body text-sm text-[#EFE6D2]/65 m-0">
                    {payload.noSelectionNote}
                  </p>
                ) : matchingProjects.length === 0 ? (
                  <p className="poster-body text-sm text-[#EFE6D2]/65 m-0">
                    {payload.noMatchesNote}
                  </p>
                ) : (
                  <ul className="list-none m-0 p-0 space-y-3">
                    {matchingProjects.map((project) => (
                      <li key={project.id} className="border border-[#EFE6D2]/18 bg-[#15110F] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="poster-display text-xl text-[#EFE6D2]">
                            {isTodo(project.title) ? 'TODO: Project title' : project.title}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {project.tags.map((tag, ti) => (
                              <span
                                key={`${project.id}-tag-${ti}`}
                                className="border border-[#E8862E]/55 px-2 py-0.5 poster-body text-[10px] tracking-[0.14em] uppercase text-[#E8862E]"
                              >
                                {isTodo(tag) ? 'TODO: Tag' : tag}
                              </span>
                            ))}
                          </div>
                        </div>
                        <p className="poster-body text-sm text-[#EFE6D2]/72 mt-1.5 mb-0">
                          {isTodo(project.summary)
                            ? 'TODO: Add project summary in src/content.ts.'
                            : project.summary}
                        </p>
                        {(!isTodo(project.repoUrl) || !isTodo(project.liveUrl)) && (
                          <div className="flex flex-wrap gap-4 mt-2.5 poster-body text-xs tracking-[0.14em] uppercase">
                            {!isTodo(project.liveUrl) && (
                              <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noreferrer"
                                data-cursor="open"
                                className="text-[#E8862E] underline underline-offset-4 hover:text-[#EFE6D2]"
                              >
                                Live
                              </a>
                            )}
                            {!isTodo(project.repoUrl) && (
                              <a
                                href={project.repoUrl}
                                target="_blank"
                                rel="noreferrer"
                                data-cursor="open"
                                className="text-[#3E8C84] underline underline-offset-4 hover:text-[#EFE6D2]"
                              >
                                Code
                              </a>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll-accelerated typographic ledger marquee */}
      <div
        className="mt-16 -mx-5 sm:-mx-10 md:-mx-16 border-y border-[#E8862E]/40 bg-[#0E0B0A] py-4 overflow-hidden"
        aria-label={payload.marqueeLabel}
        onMouseEnter={() => setMarqueePaused(true)}
        onMouseLeave={() => setMarqueePaused(false)}
      >
        {prefersReducedMotion ? (
          <div className="flex flex-wrap items-center justify-center gap-6 px-4">
            {allStickers.filter((c) => !isTodo(c.label)).map((chip) => (
              <span
                key={`static-${chip.id}`}
                className="poster-body text-[14px] font-semibold tracking-[0.14em] uppercase text-[#EFE6D2]/85"
              >
                {chip.label}
              </span>
            ))}
          </div>
        ) : (
          <div ref={trackRef} className="flex w-max will-change-transform">
            <div ref={halfRef} className="flex items-center gap-8 pr-8 shrink-0">
              {marqueeLoop.filter((c) => !isTodo(c.label)).map((chip) => (
                <span
                  key={chip.id}
                  className="poster-body text-[14px] font-semibold tracking-[0.14em] uppercase text-[#EFE6D2]/88 whitespace-nowrap"
                >
                  <span className="text-[#F7C843] mr-3">—</span>
                  {chip.label}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-8 pr-8 shrink-0" aria-hidden="true">
              {marqueeLoop.filter((c) => !isTodo(c.label)).map((chip) => (
                <span
                  key={`dup-${chip.id}`}
                  className="poster-body text-[14px] font-semibold tracking-[0.14em] uppercase text-[#EFE6D2]/88 whitespace-nowrap"
                >
                  <span className="text-[#F7C843] mr-3">—</span>
                  {chip.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
