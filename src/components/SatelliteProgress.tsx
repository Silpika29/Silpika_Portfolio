import type { RefObject } from 'react';
import type { ChapterMeta } from '../content';

interface SatelliteProgressProps {
  chapters: ChapterMeta[];
  activeIndex: number;
  navLabel: string;
  markerRef: RefObject<HTMLDivElement | null>;
  fillRef: RefObject<HTMLDivElement | null>;
  onJumpToChapter: (chapterId: string) => void;
}

function GlidingSatelliteSvg() {
  return (
    <svg viewBox="0 0 40 22" fill="none" className="w-8 h-4.5 block" aria-hidden="true">
      <rect x="2" y="6" width="11" height="10" fill="#163538" stroke="#3E8C84" strokeWidth="1.2" />
      <rect x="27" y="6" width="11" height="10" fill="#163538" stroke="#3E8C84" strokeWidth="1.2" />
      <line x1="13" y1="11" x2="16" y2="11" stroke="#EFE6D2" strokeWidth="1" />
      <line x1="24" y1="11" x2="27" y2="11" stroke="#EFE6D2" strokeWidth="1" />
      <rect x="16" y="4" width="8" height="14" fill="#F7C843" stroke="#E0452F" strokeWidth="1.2" />
      <circle cx="20" cy="11" r="1.5" fill="#15110F" />
    </svg>
  );
}

/**
 * Slim horizontal satellite progress line pinned cleanly along the bottom edge.
 * Leaves the entire page width free of right-side overlap on both desktop and 375px phones.
 */
export function SatelliteProgress({
  chapters,
  activeIndex,
  navLabel,
  markerRef,
  fillRef,
  onJumpToChapter,
}: SatelliteProgressProps) {
  const activeChapter = chapters[activeIndex] ?? chapters[0];

  return (
    <nav
      aria-label={navLabel}
      className="fixed bottom-0 inset-x-0 z-50 bg-[#15110F]/95 border-t border-[#EFE6D2]/22 px-4 sm:px-8 pt-2 pb-2 select-none"
    >
      {/* Slim progress line with gliding satellite */}
      <div className="relative h-2.5 flex items-center mb-1.5" aria-hidden="true">
        <div className="relative w-full h-[2px] bg-[#EFE6D2]/22 overflow-hidden">
          <div
            ref={fillRef}
            className="absolute inset-y-0 left-0 w-full origin-left"
            style={{
              transform: 'scaleX(0)',
              background: 'linear-gradient(90deg, #E0452F 0%, #E8862E 52%, #F7C843 100%)',
            }}
          />
        </div>
        <div
          ref={markerRef}
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-0 will-change-transform"
        >
          <GlidingSatelliteSvg />
        </div>
      </div>

      {/* Chapter links (14px minimum labels on desktop, compact active indicator on phones) */}
      <div className="flex items-center justify-between gap-2">
        <span className="md:hidden poster-body text-[14px] font-semibold text-[#F7C843] truncate">
          {activeChapter.number} · {activeChapter.title}
        </span>

        <ul className="hidden md:flex items-center justify-between w-full list-none m-0 p-0 gap-3">
          {chapters.map((chapter, index) => {
            const isActive = index === activeIndex;
            return (
              <li key={chapter.id}>
                <button
                  type="button"
                  data-cursor="jump"
                  onClick={() => onJumpToChapter(chapter.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`poster-body text-[14px] font-semibold tracking-[0.06em] bg-transparent border-0 p-0 cursor-pointer transition-colors ${
                    isActive
                      ? 'text-[#F7C843]'
                      : 'text-[#EFE6D2]/68 hover:text-[#E8862E]'
                  }`}
                >
                  {chapter.shortLabel}
                </button>
              </li>
            );
          })}
        </ul>

        {/* Mobile compact chapter dots */}
        <ul className="flex md:hidden items-center gap-2 list-none m-0 p-0 shrink-0">
          {chapters.map((chapter, index) => {
            const isActive = index === activeIndex;
            return (
              <li key={chapter.id}>
                <button
                  type="button"
                  onClick={() => onJumpToChapter(chapter.id)}
                  aria-label={`Jump to ${chapter.title}`}
                  aria-current={isActive ? 'location' : undefined}
                  className="p-1 bg-transparent border-0 cursor-pointer flex items-center justify-center"
                >
                  <span
                    className={`block rounded-full transition-all ${
                      isActive ? 'w-3 h-3 bg-[#F7C843]' : 'w-2 h-2 bg-[#EFE6D2]/40'
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <span className="sr-only" aria-live="polite">
        Section {activeChapter.number}: {activeChapter.title}
      </span>
    </nav>
  );
}
