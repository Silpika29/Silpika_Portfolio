import { motion } from 'framer-motion';
import type { ChapterMeta } from '../content';

interface ChapterShellProps {
  chapter: ChapterMeta;
  index: number;
  totalChapters: number;
  foundationBadge: string;
}

/**
 * Restrained editorial poster plate reserved for chapters awaiting their dedicated build pass.
 * Strictly flat spot colors, 1px hairlines, and Rozha One / Karla / Caveat typography.
 */
export function ChapterShell({
  chapter,
  index,
  totalChapters,
  foundationBadge,
}: ChapterShellProps) {
  const isLast = index === totalChapters - 1;
  const headingId = `heading-${chapter.id}`;

  return (
    <section
      id={`chapter-${chapter.id}`}
      data-chapter-id={chapter.id}
      data-chapter-index={index}
      aria-labelledby={headingId}
      className={`band-${chapter.id} relative min-h-[78vh] w-full flex flex-col items-center justify-center pl-5 pr-12 sm:px-10 md:px-16 py-24 sm:py-28 overflow-x-clip`}
    >
      <motion.article
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="poster-plate plate-hatch relative w-full max-w-2xl p-7 sm:p-11"
      >
        {/* Fine corner registration ticks */}
        <span className="pointer-events-none absolute -top-px -left-px w-3 h-3 border-t border-l border-[#E8862E]/70" aria-hidden="true" />
        <span className="pointer-events-none absolute -bottom-px -right-px w-3 h-3 border-b border-r border-[#E8862E]/70" aria-hidden="true" />

        <p className="poster-eyebrow mb-4 m-0">
          {chapter.number} — {chapter.shortLabel}
        </p>

        <h2
          id={headingId}
          className="poster-display text-4xl sm:text-5xl md:text-6xl text-[#EFE6D2] m-0"
        >
          {chapter.title}
        </h2>

        <p className="mt-3 poster-body text-base sm:text-lg text-[#EFE6D2]/85 m-0">
          {chapter.subtitle}
        </p>
        <p className="mt-1 poster-note text-xl text-[#E8862E] m-0">
          {chapter.note}
        </p>

        <div
          className="mt-8 border-t border-dashed border-[#EFE6D2]/22 pt-5"
          data-chapter-slot={chapter.id}
        >
          <p className="poster-body text-[11px] uppercase tracking-[0.2em] text-[#3E8C84] m-0 mb-2">
            {foundationBadge}
          </p>
          <p className="poster-body text-sm text-[#EFE6D2]/72 m-0">
            {chapter.placeholderTodo}
          </p>
        </div>
      </motion.article>

      {!isLast && (
        <div className="mt-14 flex flex-col items-center gap-2" aria-hidden="true">
          <span className="w-px h-10 bg-gradient-to-b from-[#E8862E]/75 to-transparent" />
        </div>
      )}
    </section>
  );
}
