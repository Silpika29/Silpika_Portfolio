import type { RefObject } from 'react';
import type { ChapterMeta } from '../content';
import { RocketSvg } from './Stickers';

interface RocketProgressProps {
  chapters: ChapterMeta[];
  activeIndex: number;
  navLabel: string;
  altitudeLabelTop: string;
  altitudeLabelBottom: string;
  rocketRef: RefObject<HTMLDivElement | null>;
  fillRef: RefObject<HTMLDivElement | null>;
  onJumpToChapter: (chapterId: string) => void;
}

const ACCENT_BG: Record<ChapterMeta['accent'], string> = {
  marigold: 'var(--color-marigold)',
  coral: 'var(--color-coral)',
  teal: 'var(--color-teal)',
  cream: 'var(--color-cream)',
};

/**
 * Vertical rocket progress indicator pinned to the right edge.
 * The tiny rocket climbs upward from PAD (bottom) to ORBIT (top) as you scroll.
 * Scroll position is mutated directly via refs for silky 60fps updates.
 */
export function RocketProgress({
  chapters,
  activeIndex,
  navLabel,
  altitudeLabelTop,
  altitudeLabelBottom,
  rocketRef,
  fillRef,
  onJumpToChapter,
}: RocketProgressProps) {
  const activeChapter = chapters[activeIndex] ?? chapters[0];
  const isSpace = activeChapter?.theme === 'space' || activeChapter?.theme === 'transition';

  return (
    <nav
      aria-label={navLabel}
      className="fixed right-1.5 sm:right-3 md:right-5 top-1/2 -translate-y-1/2 z-50 flex flex-col items-center gap-2 select-none"
    >
      {/* Top altitude label */}
      <span
        className={`font-note text-[9px] sm:text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded-full border-2 transition-colors ${
          isSpace
            ? 'bg-[var(--color-night)] text-[var(--color-marigold)] border-[var(--color-cream)]'
            : 'bg-[var(--color-cream)] text-[var(--color-night)] border-[var(--color-night)]'
        }`}
        aria-hidden="true"
      >
        {altitudeLabelTop}
      </span>

      {/* Active chapter readout pill (desktop + tablet) */}
      <div className="relative h-[58vh] min-h-[260px] max-h-[460px] w-9 sm:w-11 flex items-center justify-center">
        {/* Track capsule */}
        <div
          className={`relative h-full w-3.5 sm:w-4 rounded-full border-[2.5px] overflow-hidden ${
            isSpace
              ? 'bg-[var(--color-night)] border-[var(--color-cream)] shadow-[2px_2px_0_var(--color-teal)]'
              : 'bg-[var(--color-cream)] border-[var(--color-night)] shadow-[2px_2px_0_var(--color-night)]'
          }`}
          aria-hidden="true"
        >
          {/* Rising progress fill from bottom to top */}
          <div
            ref={fillRef}
            className="absolute inset-x-0 bottom-0 h-full origin-bottom"
            style={{
              transform: 'scaleY(0)',
              background:
                'linear-gradient(0deg, var(--color-marigold) 0%, var(--color-coral) 55%, var(--color-teal) 100%)',
            }}
          />
        </div>

        {/* Clickable chapter markers (bottom = Launchpad, top = Ground Station) */}
        <ul className="absolute inset-0 m-0 p-0 list-none">
          {chapters.map((chapter, index) => {
            const ratio = chapters.length > 1 ? index / (chapters.length - 1) : 0;
            const bottomPercent = ratio * 100;
            const isActive = index === activeIndex;

            return (
              <li
                key={chapter.id}
                className="absolute left-1/2 -translate-x-1/2 translate-y-1/2"
                style={{ bottom: `${bottomPercent}%` }}
              >
                <button
                  type="button"
                  onClick={() => onJumpToChapter(chapter.id)}
                  aria-label={`Jump to chapter ${chapter.number}: ${chapter.title}`}
                  aria-current={isActive ? 'location' : undefined}
                  title={`${chapter.number} · ${chapter.title}`}
                  className="group relative flex items-center justify-center w-8 h-8 rounded-full cursor-pointer"
                >
                  <span
                    className={`block rounded-full border-2 transition-transform ${
                      isActive
                        ? 'w-3.5 h-3.5 scale-110'
                        : 'w-2.5 h-2.5 group-hover:scale-125'
                    } ${
                      isSpace
                        ? 'border-[var(--color-cream)]'
                        : 'border-[var(--color-night)]'
                    }`}
                    style={{
                      backgroundColor: isActive
                        ? ACCENT_BG[chapter.accent]
                        : isSpace
                          ? 'var(--color-night)'
                          : 'var(--color-cream)',
                    }}
                  />

                  {/* Hover / active label pill (persistent on xl+, hover/focus on md–lg) */}
                  <span
                    className={`hidden md:flex items-center gap-1.5 absolute right-full mr-3 whitespace-nowrap px-2.5 py-1 rounded-full border-[2.5px] font-note text-xs font-bold transition-opacity pointer-events-none ${
                      isActive
                        ? 'xl:opacity-100 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                        : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                    } ${
                      isSpace
                        ? 'bg-[var(--color-cream)] text-[var(--color-night)] border-[var(--color-night)] shadow-[3px_3px_0_var(--color-teal)]'
                        : 'bg-[var(--color-cream)] text-[var(--color-night)] border-[var(--color-night)] shadow-[3px_3px_0_var(--color-night)]'
                    }`}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full border border-[var(--color-night)]"
                      style={{ backgroundColor: ACCENT_BG[chapter.accent] }}
                    />
                    {chapter.number} · {chapter.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Climbing tiny rocket positioned dynamically by scroll progress */}
        <div
          ref={rocketRef}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 translate-y-1/2 z-10 will-change-transform"
          style={{ bottom: '0%' }}
          aria-hidden="true"
        >
          <RocketSvg className="w-7 h-10 sm:w-8 sm:h-11 drop-shadow-[0_2px_0_rgba(20,22,58,0.45)]" />
        </div>
      </div>

      {/* Bottom pad label */}
      <span
        className={`font-note text-[9px] sm:text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded-full border-2 transition-colors ${
          isSpace
            ? 'bg-[var(--color-night)] text-[var(--color-cream)] border-[var(--color-cream)]'
            : 'bg-[var(--color-cream)] text-[var(--color-night)] border-[var(--color-night)]'
        }`}
        aria-hidden="true"
      >
        {altitudeLabelBottom}
      </span>

      {/* Screen-reader live announcement of current chapter */}
      <span className="sr-only" aria-live="polite">
        Chapter {activeChapter.number}: {activeChapter.title}
      </span>
    </nav>
  );
}
