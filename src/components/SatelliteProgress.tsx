import type { RefObject } from 'react';
import type { ChapterMeta } from '../content';

interface SatelliteProgressProps {
  chapters: ChapterMeta[];
  activeIndex: number;
  navLabel: string;
  altitudeLabelTop: string;
  altitudeLabelBottom: string;
  markerRef: RefObject<HTMLDivElement | null>;
  fillRef: RefObject<HTMLDivElement | null>;
  onJumpToChapter: (chapterId: string) => void;
}

function ClimbingSatelliteSvg() {
  return (
    <svg
      viewBox="0 0 42 26"
      fill="none"
      className="w-8 h-5"
      aria-hidden="true"
    >
      {/* Left solar array */}
      <rect x="2" y="8" width="12" height="10" fill="#163538" stroke="#3E8C84" strokeWidth="1" />
      <line x1="6" y1="8" x2="6" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.6" />
      <line x1="10" y1="8" x2="10" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.6" />
      <line x1="2" y1="13" x2="14" y2="13" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.6" />
      {/* Right solar array */}
      <rect x="28" y="8" width="12" height="10" fill="#163538" stroke="#3E8C84" strokeWidth="1" />
      <line x1="32" y1="8" x2="32" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.6" />
      <line x1="36" y1="8" x2="36" y2="18" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.6" />
      <line x1="28" y1="13" x2="40" y2="13" stroke="#3E8C84" strokeOpacity="0.65" strokeWidth="0.6" />
      {/* Connector booms */}
      <line x1="14" y1="13" x2="17" y2="13" stroke="#EFE6D2" strokeWidth="0.9" />
      <line x1="25" y1="13" x2="28" y2="13" stroke="#EFE6D2" strokeWidth="0.9" />
      {/* Saffron spacecraft bus */}
      <rect x="17" y="7" width="8" height="12" fill="#E8862E" stroke="#EFE6D2" strokeWidth="0.9" />
      {/* Top tiny antenna mast */}
      <line x1="21" y1="3" x2="21" y2="7" stroke="#EFE6D2" strokeWidth="0.8" />
      <circle cx="21" cy="2.5" r="1.1" fill="#EFE6D2" />
    </svg>
  );
}

/**
 * Refined right-edge progress marker: a small realistic satellite climbs a thin
 * hairline meridian from Town (bottom) to Orbit (top), with clickable chapter names.
 */
export function SatelliteProgress({
  chapters,
  activeIndex,
  navLabel,
  altitudeLabelTop,
  altitudeLabelBottom,
  markerRef,
  fillRef,
  onJumpToChapter,
}: SatelliteProgressProps) {
  const activeChapter = chapters[activeIndex] ?? chapters[0];

  return (
    <nav
      aria-label={navLabel}
      className="fixed right-2 sm:right-4 md:right-6 top-1/2 -translate-y-1/2 z-50 flex flex-col items-center gap-3 select-none"
    >
      {/* Top meridian label */}
      <span
        className="poster-body text-[9px] tracking-[0.22em] uppercase text-[#EFE6D2]/60"
        aria-hidden="true"
      >
        {altitudeLabelTop}
      </span>

      {/* Vertical climb line & clickable chapter ticks */}
      <div className="relative h-[54vh] min-h-[250px] max-h-[440px] w-8 flex items-center justify-center">
        {/* Fine hairline base track */}
        <div
          className="relative h-full w-px bg-[#EFE6D2]/22"
          aria-hidden="true"
        >
          {/* Rising saffron/teal progress line */}
          <div
            ref={fillRef}
            className="absolute inset-x-0 bottom-0 h-full origin-bottom bg-gradient-to-t from-[#E8862E] via-[#EFE6D2] to-[#3E8C84]"
            style={{ transform: 'scaleY(0)' }}
          />
        </div>

        {/* Clickable chapter ticks & names (bottom = first chapter, top = last chapter) */}
        <ul className="absolute inset-0 m-0 p-0 list-none">
          {chapters.map((chapter, index) => {
            const ratio = chapters.length > 1 ? index / (chapters.length - 1) : 0;
            const bottomPercent = ratio * 100;
            const isActive = index === activeIndex;

            return (
              <li
                key={chapter.id}
                className="absolute left-1/2 -translate-x-1/2 lg:left-auto lg:right-[12px] lg:translate-x-0 translate-y-1/2"
                style={{ bottom: `${bottomPercent}%` }}
              >
                <button
                  type="button"
                  data-cursor="jump"
                  onClick={() => onJumpToChapter(chapter.id)}
                  aria-label={`Jump to chapter ${chapter.number}: ${chapter.title}`}
                  aria-current={isActive ? 'location' : undefined}
                  title={`${chapter.number} · ${chapter.title}`}
                  className="group relative flex items-center justify-center lg:justify-end gap-2.5 w-8 lg:w-auto h-8 cursor-pointer bg-transparent border-0 p-0"
                >
                  {/* Clickable chapter name (always gently visible on lg+, hover/focus on md) */}
                  <span
                    className={`hidden md:block whitespace-nowrap poster-body text-[10px] tracking-[0.2em] uppercase transition-colors duration-200 absolute right-full mr-1 lg:static lg:mr-0 ${
                      isActive
                        ? 'opacity-100 text-[#E8862E] font-semibold'
                        : 'opacity-0 lg:opacity-48 group-hover:opacity-100 group-focus-visible:opacity-100 text-[#EFE6D2]'
                    }`}
                  >
                    {chapter.shortLabel}
                  </span>

                  <span
                    className={`block shrink-0 transition-all duration-200 ${
                      isActive
                        ? 'w-2 h-2 rounded-full bg-[#E8862E] ring-4 ring-[#E8862E]/20'
                        : 'w-1.5 h-1.5 rounded-full bg-[#EFE6D2]/45 group-hover:bg-[#EFE6D2] group-hover:scale-125'
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>

        {/* Small engraved satellite climbing along the meridian */}
        <div
          ref={markerRef}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 translate-y-1/2 z-10 will-change-transform"
          style={{ bottom: '0%' }}
          aria-hidden="true"
        >
          <ClimbingSatelliteSvg />
        </div>
      </div>

      {/* Bottom meridian label */}
      <span
        className="poster-body text-[9px] tracking-[0.22em] uppercase text-[#EFE6D2]/60"
        aria-hidden="true"
      >
        {altitudeLabelBottom}
      </span>

      <span className="sr-only" aria-live="polite">
        Chapter {activeChapter.number}: {activeChapter.title}
      </span>
    </nav>
  );
}
