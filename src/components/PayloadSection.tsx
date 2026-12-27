import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';
import { CargoBayRocketSvg } from './PayloadOffDutyArtwork';
import { DoodleArrowSvg, StarDoodleSvg } from './Stickers';

interface PayloadSectionProps {
  prefersReducedMotion: boolean;
}

interface SkillChip {
  id: string;
  label: string;
  category: string;
  accent: string;
}

const ACCENTS = [
  'var(--color-marigold)',
  'var(--color-coral)',
  'var(--color-teal)',
  'var(--color-cream)',
];

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

export function PayloadSection({ prefersReducedMotion }: PayloadSectionProps) {
  const { payload, skills, projects } = SITE_CONTENT;

  // Flatten skill groups from content.ts into draggable/tappable stickers
  const allStickers: SkillChip[] = useMemo(() => {
    const out: SkillChip[] = [];
    skills.forEach((group, groupIdx) => {
      group.items.forEach((item, itemIdx) => {
        out.push({
          id: `${group.id}-${itemIdx}`,
          label: item,
          category: group.category,
          accent: ACCENTS[(groupIdx + itemIdx) % ACCENTS.length],
        });
      });
    });
    return out;
  }, [skills]);

  // Repeat items enough times for a seamless marquee rail even when content.ts has few entries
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

  // Match loaded tools against real project tags in content.ts (case-insensitive)
  const matchingProjects = useMemo(() => {
    if (loadedStickers.length === 0) return [];
    const selectedNormalized = new Set(loadedStickers.map((s) => s.label.trim().toLowerCase()));
    return projects.filter((proj) =>
      proj.tags.some((tag) => selectedNormalized.has(tag.trim().toLowerCase())),
    );
  }, [loadedStickers, projects]);

  // Smooth infinite marquee that accelerates with scroll velocity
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

      // Scroll speed temporarily boosts marquee speed, then coasts smoothly back down
      const instantBoost = Math.min(420, scrollDelta * 9.5);
      velocityBoost = velocityBoost * 0.9 + instantBoost * 0.1;

      const baseSpeed = 42; // px/sec gentle cruise
      offsetX += (baseSpeed + velocityBoost) * dt;

      const halfWidth = half.scrollWidth || 1;
      if (offsetX >= halfWidth) {
        offsetX -= halfWidth;
      }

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
    if (id && allStickers.some((s) => s.id === id)) {
      loadSticker(id);
    }
  };

  return (
    <section
      id="chapter-payload"
      data-chapter-id="payload"
      data-chapter-index={4}
      aria-labelledby="heading-payload"
      className="band-payload relative w-full py-20 sm:py-28 pl-4 pr-12 sm:px-10 md:px-14 overflow-x-clip"
    >
      {/* Decorative doodle stars */}
      <StarDoodleSvg
        fill="var(--color-marigold)"
        className="pointer-events-none absolute top-14 left-[9%] w-6 h-6 sticker-float"
      />
      <StarDoodleSvg
        fill="var(--color-teal)"
        className="pointer-events-none absolute top-24 right-[14%] w-5 h-5"
      />

      <div className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <header className="text-center max-w-2xl mx-auto mb-10">
          <span className="sticker-pill inline-flex items-center gap-2 bg-[var(--color-teal)] text-[var(--color-night)] px-3.5 py-1 font-note text-xs sm:text-sm font-bold mb-3">
            {payload.chapterBadge}
          </span>
          <h2
            id="heading-payload"
            className="font-display text-4xl sm:text-5xl text-[var(--color-cream)] m-0"
            style={{ textShadow: '4px 4px 0 var(--color-night)' }}
          >
            {payload.heading}
          </h2>
          <p className="mt-3 font-body text-base sm:text-lg font-bold text-[var(--color-cream)] m-0">
            {payload.subtitle}
          </p>
          <p className="mt-1 font-note text-sm text-[var(--color-marigold)] m-0">
            “{payload.note}”
          </p>
        </header>

        {/* Interactive Sticker Tray + Rocket Cargo Bay */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Tappable / Draggable Skill Stickers */}
          <div className="lg:col-span-5 sticker-card-space bg-[var(--color-cream)] text-[var(--color-night)] p-5 sm:p-6 -rotate-1">
            <h3 className="font-display text-2xl text-[var(--color-night)] m-0 mb-3">
              {payload.trayTitle}
            </h3>

            <div className="space-y-4">
              {skills.map((group, groupIdx) => (
                <div key={group.id}>
                  <p className="font-note text-xs font-bold uppercase tracking-wider text-[var(--color-coral)] m-0 mb-2">
                    {isTodo(group.category) ? 'Category: TODO' : group.category}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {group.items.map((item, itemIdx) => {
                      const chipId = `${group.id}-${itemIdx}`;
                      const isLoaded = loadedIds.includes(chipId);
                      const accent = ACCENTS[(groupIdx + itemIdx) % ACCENTS.length];
                      return (
                        <button
                          key={chipId}
                          type="button"
                          draggable
                          aria-pressed={isLoaded}
                          onDragStart={(e) => handleDragStart(e, chipId)}
                          onClick={() => toggleSticker(chipId)}
                          className={`sticker-pill px-3.5 py-2 font-note text-xs sm:text-sm font-bold cursor-grab active:cursor-grabbing transition-transform hover:-translate-y-0.5 ${
                            isLoaded
                              ? 'bg-[var(--color-night)] text-[var(--color-marigold)] scale-[0.98]'
                              : 'text-[var(--color-night)]'
                          }`}
                          style={isLoaded ? undefined : { backgroundColor: accent }}
                        >
                          <span aria-hidden="true">{isLoaded ? '✓ ' : '+ '}</span>
                          {isTodo(item) ? 'TODO: Tool' : item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Rocket Cargo Bay Drop Zone & Matching Projects */}
          <div className="lg:col-span-7 flex flex-col">
            <CargoBayRocketSvg isOver={isOverBay} className="w-full h-12 sm:h-14 -mb-1" />

            <div
              onDragOver={handleDragOverBay}
              onDragLeave={() => setIsOverBay(false)}
              onDrop={handleDropOnBay}
              className={`rounded-b-[1.5rem] rounded-t-sm border-[4px] border-[var(--color-night)] p-5 sm:p-6 transition-colors shadow-[6px_6px_0_var(--color-teal)] ${
                isOverBay
                  ? 'bg-[var(--color-marigold)] text-[var(--color-night)]'
                  : 'bg-[var(--color-cream)] text-[var(--color-night)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="font-display text-2xl text-[var(--color-night)] m-0">
                  {payload.bayTitle}
                </h3>
                {loadedStickers.length > 0 && (
                  <button
                    type="button"
                    onClick={unloadAll}
                    className="rounded-full border-2 border-[var(--color-night)] bg-[var(--color-coral)] text-[var(--color-cream)] px-3 py-1 font-note text-xs font-bold cursor-pointer hover:bg-[var(--color-night)]"
                  >
                    {payload.clearBayLabel}
                  </button>
                )}
              </div>

              {/* Loaded stickers inside cargo bay */}
              <div
                className="min-h-[76px] rounded-2xl border-[2.5px] border-dashed border-[var(--color-night)] bg-[var(--color-cream-warm)] p-3 flex flex-wrap items-center gap-2"
                aria-label="Loaded cargo bay tools"
              >
                {loadedStickers.length === 0 ? (
                  <p className="font-note text-xs sm:text-sm text-[var(--color-night)]/75 m-0">
                    {payload.bayHint}
                  </p>
                ) : (
                  loadedStickers.map((chip) => (
                    <motion.button
                      key={chip.id}
                      type="button"
                      initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      onClick={() => toggleSticker(chip.id)}
                      aria-label={`Remove ${chip.label} from cargo bay`}
                      className="sticker-pill bg-[var(--color-teal)] text-[var(--color-night)] px-3 py-1 font-note text-xs sm:text-sm font-bold cursor-pointer hover:bg-[var(--color-coral)] hover:text-[var(--color-cream)]"
                    >
                      {isTodo(chip.label) ? 'TODO: Tool' : chip.label}{' '}
                      <span aria-hidden="true">×</span>
                    </motion.button>
                  ))
                )}
              </div>

              {/* Matched real projects list */}
              <div className="mt-5" aria-live="polite">
                <h4 className="font-note text-sm font-bold text-[var(--color-night)] m-0 mb-2">
                  {payload.matchesTitle} ({matchingProjects.length})
                </h4>

                {loadedStickers.length === 0 ? (
                  <p className="font-body text-sm text-[var(--color-night)]/80 m-0">
                    {payload.noSelectionNote}
                  </p>
                ) : matchingProjects.length === 0 ? (
                  <p className="font-body text-sm text-[var(--color-night)]/80 m-0">
                    {payload.noMatchesNote}
                  </p>
                ) : (
                  <ul className="list-none m-0 p-0 space-y-2.5">
                    {matchingProjects.map((project) => (
                      <li
                        key={project.id}
                        className="rounded-xl border-2 border-[var(--color-night)] bg-[var(--color-cream-warm)] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-display text-lg text-[var(--color-night)]">
                            {isTodo(project.title) ? 'TODO: Project title' : project.title}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {project.tags.map((tag, ti) => (
                              <span
                                key={`${project.id}-tag-${ti}`}
                                className="px-2 py-0.5 rounded-full border border-[var(--color-night)] bg-[var(--color-marigold)] font-note text-[11px] font-bold text-[var(--color-night)]"
                              >
                                {isTodo(tag) ? 'TODO: Tag' : tag}
                              </span>
                            ))}
                          </div>
                        </div>
                        <p className="font-body text-xs sm:text-sm text-[var(--color-night)]/85 mt-1 mb-0">
                          {isTodo(project.summary)
                            ? 'TODO: Add project summary in src/content.ts.'
                            : project.summary}
                        </p>
                        {(!isTodo(project.repoUrl) || !isTodo(project.liveUrl)) && (
                          <div className="flex flex-wrap gap-3 mt-2 font-note text-xs font-bold">
                            {!isTodo(project.liveUrl) && (
                              <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="underline text-[var(--color-night)] hover:text-[var(--color-coral)]"
                              >
                                Live link ↗
                              </a>
                            )}
                            {!isTodo(project.repoUrl) && (
                              <a
                                href={project.repoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="underline text-[var(--color-night)] hover:text-[var(--color-coral)]"
                              >
                                Code ↗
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

      {/* Scroll-accelerated skills marquee */}
      <div
        className="mt-14 -ml-4 -mr-12 sm:-mx-10 md:-mx-14 border-y-[3.5px] border-[var(--color-night)] bg-[var(--color-marigold)] py-3.5 overflow-hidden"
        aria-label={payload.marqueeLabel}
        onMouseEnter={() => setMarqueePaused(true)}
        onMouseLeave={() => setMarqueePaused(false)}
        onFocus={() => setMarqueePaused(true)}
        onBlur={() => setMarqueePaused(false)}
      >
        {prefersReducedMotion ? (
          <div className="flex flex-wrap items-center justify-center gap-3 px-4">
            {allStickers.map((chip) => (
              <span
                key={`static-${chip.id}`}
                className="sticker-pill bg-[var(--color-cream)] text-[var(--color-night)] px-4 py-1 font-note text-sm font-bold"
              >
                {isTodo(chip.label) ? 'TODO: Skill' : chip.label}
              </span>
            ))}
          </div>
        ) : (
          <div ref={trackRef} className="flex w-max will-change-transform">
            <div ref={halfRef} className="flex items-center gap-4 pr-4 shrink-0">
              {marqueeLoop.map((chip) => (
                <span
                  key={chip.id}
                  className="sticker-pill bg-[var(--color-cream)] text-[var(--color-night)] px-4 py-1.5 font-note text-sm font-bold whitespace-nowrap"
                >
                  ★ {isTodo(chip.label) ? 'TODO: Skill' : chip.label}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-4 pr-4 shrink-0" aria-hidden="true">
              {marqueeLoop.map((chip) => (
                <span
                  key={`dup-${chip.id}`}
                  className="sticker-pill bg-[var(--color-cream)] text-[var(--color-night)] px-4 py-1.5 font-note text-sm font-bold whitespace-nowrap"
                >
                  ★ {isTodo(chip.label) ? 'TODO: Skill' : chip.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Doodle arrow toward Off Duty */}
      <div className="mt-10 flex flex-col items-center gap-1" aria-hidden="true">
        <DoodleArrowSvg
          variant="right"
          strokeColor="var(--color-cream)"
          className="w-12 h-16 sm:w-14 sm:h-20"
        />
        <span className="font-note text-xs font-bold text-[var(--color-marigold)]">
          next chapter
        </span>
      </div>
    </section>
  );
}
