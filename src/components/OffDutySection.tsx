import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { SITE_CONTENT, type HobbyItem } from '../content';
import {
  HobbyGlowSvg,
  HobbySpinnerSvg,
  HobbyStampBadgeSvg,
} from './PayloadOffDutyArtwork';
import { DoodleArrowSvg, StarDoodleSvg } from './Stickers';

interface OffDutySectionProps {
  prefersReducedMotion: boolean;
}

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

const INTERACTION_KINDS: Array<'stamp' | 'spin' | 'sparkle'> = [
  'stamp',
  'spin',
  'sparkle',
];

const CARD_TILTS = ['-rotate-1', 'rotate-1', '-rotate-2'];

export function OffDutySection({ prefersReducedMotion }: OffDutySectionProps) {
  const { offDuty, hobbies } = SITE_CONTENT;

  // Always show 3 playable slots mapped from content.ts; never invent fake hobbies
  const cards: HobbyItem[] = useMemo(() => {
    const slots: HobbyItem[] = [];
    for (let i = 0; i < 3; i++) {
      const real = hobbies[i];
      if (real) {
        slots.push({
          ...real,
          interaction: real.interaction ?? INTERACTION_KINDS[i],
        });
      } else {
        slots.push({
          id: `hobby-todo-${i + 1}`,
          title: `TODO: Hobby ${i + 1}`,
          note: 'TODO: Share this hobby to fill the card.',
          interaction: INTERACTION_KINDS[i],
        });
      }
    }
    return slots;
  }, [hobbies]);

  const hasMissingHobbies = cards.some(
    (card) => isTodo(card.title) || isTodo(card.note),
  );

  // Small independent click interaction states for the 3 cards
  const [stampCount, setStampCount] = useState(0);
  const [spinDeg, setSpinDeg] = useState(0);
  const [isLit, setIsLit] = useState(false);

  const handleCardActivate = (kind: 'stamp' | 'spin' | 'sparkle') => {
    if (kind === 'stamp') {
      setStampCount((c) => c + 1);
    } else if (kind === 'spin') {
      setSpinDeg((deg) => deg + 180);
    } else {
      setIsLit((v) => !v);
    }
  };

  return (
    <section
      id="chapter-off-duty"
      data-chapter-id="off-duty"
      data-chapter-index={5}
      aria-labelledby="heading-off-duty"
      className="band-off-duty relative w-full py-20 sm:py-28 pl-4 pr-12 sm:px-10 md:px-14 overflow-x-clip"
    >
      <StarDoodleSvg
        fill="var(--color-coral)"
        className="pointer-events-none absolute top-16 left-[10%] w-6 h-6 sticker-float"
      />
      <StarDoodleSvg
        fill="var(--color-marigold)"
        className="pointer-events-none hidden sm:block absolute bottom-20 right-[12%] w-6 h-6"
      />

      <div className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <header className="text-center max-w-2xl mx-auto mb-10">
          <span className="sticker-pill inline-flex items-center gap-2 bg-[var(--color-coral)] text-[var(--color-cream)] px-3.5 py-1 font-note text-xs sm:text-sm font-bold mb-3">
            {offDuty.chapterBadge}
          </span>
          <h2
            id="heading-off-duty"
            className="font-display text-4xl sm:text-5xl text-[var(--color-cream)] m-0"
            style={{ textShadow: '4px 4px 0 var(--color-night)' }}
          >
            {offDuty.heading}
          </h2>
          <p className="mt-3 font-body text-base sm:text-lg font-bold text-[var(--color-cream)] m-0">
            {offDuty.subtitle}
          </p>
          <p className="mt-1 font-note text-sm text-[var(--color-marigold)] m-0">
            “{offDuty.note}”
          </p>

          {hasMissingHobbies && (
            <p className="mt-4 inline-block rounded-full border-2 border-dashed border-[var(--color-marigold)] bg-[var(--color-night)]/80 px-4 py-1.5 font-note text-xs sm:text-sm text-[var(--color-cream)]">
              {offDuty.missingHint}
            </p>
          )}
        </header>

        {/* Three playable hobby cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((card, idx) => {
            const kind = card.interaction ?? INTERACTION_KINDS[idx];
            const isStamp = kind === 'stamp';
            const isSpin = kind === 'spin';
            const isSparkle = kind === 'sparkle';

            const statusText = isStamp
              ? stampCount > 0
                ? `stamped ${stampCount}×!`
                : 'click to stamp ★'
              : isSpin
                ? spinDeg > 0
                  ? `spun ${spinDeg / 180}×!`
                  : 'click to spin ↻'
                : isLit
                  ? 'glow is ON ✨'
                  : 'click to light up';

            return (
              <motion.button
                key={card.id}
                type="button"
                onClick={() => handleCardActivate(kind)}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                className={`group relative text-left sticker-card-space p-6 flex flex-col justify-between gap-5 cursor-pointer transition-colors ${CARD_TILTS[idx % CARD_TILTS.length]} ${
                  isSparkle && isLit
                    ? 'bg-[var(--color-marigold)] text-[var(--color-night)] shadow-[6px_6px_0_var(--color-coral)]'
                    : 'bg-[var(--color-cream)] text-[var(--color-night)] hover:bg-[var(--color-cream-warm)]'
                }`}
              >
                {/* Top row: index + animated prop SVG */}
                <div className="flex items-start justify-between gap-3 w-full">
                  <span
                    className="sticker-pill px-2.5 py-0.5 font-note text-[11px] font-bold text-[var(--color-night)]"
                    style={{
                      backgroundColor:
                        idx === 0
                          ? 'var(--color-marigold)'
                          : idx === 1
                            ? 'var(--color-teal)'
                            : 'var(--color-coral)',
                    }}
                  >
                    CARD 0{idx + 1}
                  </span>

                  <div className="shrink-0">
                    {isStamp && (
                      <motion.div
                        key={stampCount}
                        initial={
                          prefersReducedMotion || stampCount === 0
                            ? false
                            : { scale: 0.72, rotate: -14 }
                        }
                        animate={{ scale: 1, rotate: stampCount % 2 === 0 ? 0 : 8 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 14 }}
                      >
                        <HobbyStampBadgeSvg count={stampCount} className="w-16 h-16" />
                      </motion.div>
                    )}

                    {isSpin && (
                      <motion.div
                        animate={{ rotate: prefersReducedMotion ? 0 : spinDeg }}
                        transition={{ type: 'spring', stiffness: 180, damping: 16 }}
                      >
                        <HobbySpinnerSvg className="w-16 h-16" />
                      </motion.div>
                    )}

                    {isSparkle && (
                      <motion.div
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : { scale: isLit ? 1.12 : 1, rotate: isLit ? 12 : 0 }
                        }
                        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                      >
                        <HobbyGlowSvg lit={isLit} className="w-16 h-16" />
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Title & short note */}
                <div className="w-full">
                  <h3 className="font-display text-2xl text-[var(--color-night)] m-0 break-words">
                    {isTodo(card.title) ? `TODO: Hobby ${idx + 1}` : card.title}
                  </h3>
                  <p className="mt-2 font-note text-sm leading-snug text-[var(--color-night)]/90 m-0">
                    {isTodo(card.note)
                      ? 'TODO: Tell me this hobby and a quick fun note.'
                      : card.note}
                  </p>
                </div>

                {/* Interactive action pill */}
                <div className="w-full flex items-center justify-between pt-3 border-t-2 border-dashed border-[var(--color-night)]/40">
                  <span
                    className="font-note text-xs font-bold px-2.5 py-1 rounded-full border-2 border-[var(--color-night)] bg-[var(--color-cream)] text-[var(--color-night)]"
                    aria-live="polite"
                  >
                    {statusText}
                  </span>
                  <span className="font-note text-xs font-bold text-[var(--color-coral)] group-hover:translate-x-0.5 transition-transform" aria-hidden="true">
                    tap / enter →
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Doodle arrow down toward Ground Station */}
        <div className="mt-12 flex flex-col items-center gap-1" aria-hidden="true">
          <DoodleArrowSvg
            variant="left"
            strokeColor="var(--color-cream)"
            className="w-12 h-16 sm:w-14 sm:h-20"
          />
          <span className="font-note text-xs font-bold text-[var(--color-marigold)]">
            next chapter
          </span>
        </div>
      </div>
    </section>
  );
}
