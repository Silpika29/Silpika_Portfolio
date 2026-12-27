import { motion } from 'framer-motion';
import type { ChapterMeta } from '../content';
import {
  ChapterBadgeSvg,
  CloudDoodleSvg,
  DoodleArrowSvg,
  StarDoodleSvg,
} from './Stickers';

interface ChapterShellProps {
  chapter: ChapterMeta;
  index: number;
  totalChapters: number;
  foundationBadge: string;
  profileHeader?: {
    greeting: string;
    name: string;
    role: string;
    location: string;
  };
}

const ACCENT_BG: Record<ChapterMeta['accent'], string> = {
  marigold: 'var(--color-marigold)',
  coral: 'var(--color-coral)',
  teal: 'var(--color-teal)',
  cream: 'var(--color-cream)',
};

const TILT_CLASSES = ['tilt-soft-left', 'tilt-soft-right', 'tilt-left', 'tilt-right'];

/**
 * Empty foundation shell for each chapter of "Mission to Orbit".
 * Step 2+ will populate each chapter's real interactive story content.
 */
export function ChapterShell({
  chapter,
  index,
  totalChapters,
  foundationBadge,
  profileHeader,
}: ChapterShellProps) {
  const isSpace = chapter.theme === 'space';
  const isTransition = chapter.theme === 'transition';
  const isDarkText = !isSpace && !isTransition;
  const isFirst = index === 0;
  const isLast = index === totalChapters - 1;
  const tiltClass = TILT_CLASSES[index % TILT_CLASSES.length];
  const arrowVariant = index % 2 === 0 ? 'left' : 'right';

  const headingId = `heading-${chapter.id}`;

  return (
    <section
      id={`chapter-${chapter.id}`}
      data-chapter-id={chapter.id}
      data-chapter-index={index}
      aria-labelledby={headingId}
      className={`band-${chapter.id} relative min-h-[92vh] w-full flex flex-col items-center justify-center px-4 sm:px-8 pr-12 sm:pr-16 md:px-14 py-24 sm:py-28 overflow-x-clip`}
    >
      {/* Atmospheric flat doodle decorations (original SVG) */}
      {isDarkText && (
        <>
          <CloudDoodleSvg className="pointer-events-none hidden sm:block absolute top-14 left-[7%] w-24 h-12 opacity-90 sticker-float" />
          <CloudDoodleSvg className="pointer-events-none absolute bottom-16 right-[14%] w-20 h-10 opacity-85" />
        </>
      )}

      {(isSpace || isTransition) && (
        <>
          <StarDoodleSvg
            fill="var(--color-marigold)"
            className="pointer-events-none absolute top-16 left-[10%] w-6 h-6 sm:w-7 sm:h-7 sticker-float"
          />
          <StarDoodleSvg
            fill="var(--color-teal)"
            className="pointer-events-none absolute top-28 right-[16%] w-5 h-5"
          />
          <StarDoodleSvg
            fill="var(--color-coral)"
            className="pointer-events-none hidden sm:block absolute bottom-24 left-[14%] w-5 h-5"
          />
          <StarDoodleSvg
            fill="var(--color-cream)"
            className="pointer-events-none absolute bottom-16 right-[22%] w-4 h-4"
          />
        </>
      )}

      {/* Optional Launchpad identity tag (uses only user-provided facts) */}
      {isFirst && profileHeader && (
        <motion.div
          initial={{ opacity: 0, y: 16, rotate: -2 }}
          animate={{ opacity: 1, y: 0, rotate: -1.5 }}
          transition={{ duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
          className="mb-7 max-w-xl text-center"
        >
          <p className="inline-flex flex-wrap items-center justify-center gap-2 sticker-pill bg-[var(--color-marigold)] text-[var(--color-night)] px-4 py-1.5 font-note text-xs sm:text-sm font-bold">
            <span>{profileHeader.greeting}</span>
            <span aria-hidden="true">·</span>
            <span>{profileHeader.location}</span>
          </p>
          <p className="mt-3 font-body font-bold text-sm sm:text-base text-[var(--color-night)]">
            {profileHeader.name} — {profileHeader.role}
          </p>
        </motion.div>
      )}

      {/* Empty chapter sticker card shell */}
      <motion.article
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
        className={`relative w-full max-w-2xl p-6 sm:p-9 ${tiltClass} ${
          isSpace || isTransition
            ? 'sticker-card-space bg-[var(--color-cream)] text-[var(--color-night)]'
            : 'sticker-card bg-[var(--color-cream)] text-[var(--color-night)]'
        }`}
      >
        {/* Top chapter number sticker tape */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <span
            className="sticker-pill inline-flex items-center gap-2 px-3.5 py-1 font-note text-xs sm:text-sm font-bold text-[var(--color-night)]"
            style={{ backgroundColor: ACCENT_BG[chapter.accent] }}
          >
            <span>CH. {chapter.number}</span>
            <span aria-hidden="true">·</span>
            <span>{chapter.shortLabel.toUpperCase()}</span>
          </span>

          <div
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-[3px] border-[var(--color-night)] shadow-[3px_3px_0_var(--color-night)] flex items-center justify-center bg-[var(--color-cream)]"
            style={{ backgroundColor: 'var(--color-cream)' }}
          >
            <ChapterBadgeSvg id={chapter.id} className="w-9 h-9 sm:w-11 sm:h-11" />
          </div>
        </div>

        {/* Heading (H1 on Launchpad, H2 elsewhere) */}
        {isFirst ? (
          <h1
            id={headingId}
            className="font-display text-4xl sm:text-6xl text-[var(--color-night)] break-words"
          >
            {chapter.title}
          </h1>
        ) : (
          <h2
            id={headingId}
            className="font-display text-3xl sm:text-5xl text-[var(--color-night)] break-words"
          >
            {chapter.title}
          </h2>
        )}

        {/* Subtitle & handwritten note */}
        <p className="mt-3 font-body text-base sm:text-lg font-bold text-[var(--color-night)]">
          {chapter.subtitle}
        </p>
        <p className="mt-1 font-note text-sm sm:text-base text-[var(--color-coral)]">
          “{chapter.note}”
        </p>

        {/* Intentionally empty placeholder slot for Step 2+ */}
        <div
          className="mt-7 rounded-2xl border-[2.5px] border-dashed border-[var(--color-night)] bg-[var(--color-cream-warm)] p-4 sm:p-5"
          data-chapter-slot={chapter.id}
        >
          <span className="inline-block mb-2 px-2.5 py-0.5 rounded-full border-2 border-[var(--color-night)] bg-[var(--color-teal)] text-[var(--color-night)] font-note text-[11px] font-bold">
            {foundationBadge}
          </span>
          <p className="font-body text-sm sm:text-[15px] text-[var(--color-night)] m-0">
            {chapter.placeholderTodo}
          </p>
        </div>
      </motion.article>

      {/* Hand-drawn doodle arrow leading down to next chapter */}
      {!isLast && (
        <div className="mt-8 sm:mt-10 flex flex-col items-center gap-1" aria-hidden="true">
          <DoodleArrowSvg
            variant={arrowVariant}
            strokeColor={isDarkText ? 'var(--color-night)' : 'var(--color-cream)'}
            className="w-12 h-16 sm:w-14 sm:h-20"
          />
          <span
            className={`font-note text-xs font-bold ${
              isDarkText ? 'text-[var(--color-night)]' : 'text-[var(--color-marigold)]'
            }`}
          >
            next chapter
          </span>
        </div>
      )}
    </section>
  );
}
