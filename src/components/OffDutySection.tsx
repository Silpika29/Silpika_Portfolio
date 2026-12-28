import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { SITE_CONTENT, type HobbyItem } from '../content';
import {
  HobbySceneStargazeSvg,
  HobbySceneTrailSvg,
  HobbySceneVinylSvg,
} from './PayloadOffDutyArtwork';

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

export function OffDutySection({ prefersReducedMotion }: OffDutySectionProps) {
  const { offDuty, hobbies } = SITE_CONTENT;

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

  const [stampCount, setStampCount] = useState(0);
  const [spinDeg, setSpinDeg] = useState(0);
  const [isLit, setIsLit] = useState(false);

  const handleCardActivate = (kind: 'stamp' | 'spin' | 'sparkle') => {
    if (kind === 'stamp') setStampCount((c) => c + 1);
    else if (kind === 'spin') setSpinDeg((deg) => deg + 180);
    else setIsLit((v) => !v);
  };

  return (
    <section
      id="chapter-off-duty"
      data-chapter-id="off-duty"
      data-chapter-index={5}
      aria-labelledby="heading-off-duty"
      className="band-off-duty relative w-full py-24 sm:py-32 pl-5 pr-12 sm:px-10 md:px-16 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* Huge left-aligned editorial heading + altitude marker */}
        <header className="max-w-2xl mb-12 sm:mb-14">
          <div className="inline-flex items-center gap-3 mb-4">
            <span className="border border-[#E8862E] bg-[#E8862E]/15 text-[#E8862E] px-2.5 py-0.5 poster-body text-[11px] tracking-[0.2em] uppercase">
              5 km · Off duty
            </span>
          </div>
          <h2
            id="heading-off-duty"
            className="poster-display text-5xl sm:text-6xl md:text-7xl leading-[0.98] text-[#EFE6D2] m-0"
          >
            Away from
            <br />
            the laptop
          </h2>
          <p className="mt-4 poster-body text-base sm:text-lg text-[#EFE6D2]/78 m-0">
            {offDuty.subtitle}
          </p>
          {hasMissingHobbies && (
            <p className="mt-3 poster-note text-xl text-[#E8862E] m-0">
              {offDuty.missingHint}
            </p>
          )}
        </header>

        {/* Three tall richly illustrated scene cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((card, idx) => {
            const kind = card.interaction ?? INTERACTION_KINDS[idx];
            const isStamp = kind === 'stamp';
            const isSpin = kind === 'spin';

            const statusText = isStamp
              ? stampCount > 0
                ? `${stampCount} stars added`
                : 'tap to add stars'
              : isSpin
                ? spinDeg > 0
                  ? `spun ${spinDeg / 180}×`
                  : 'tap to spin'
                : isLit
                  ? 'lanterns lit'
                  : 'tap to light trail';

            return (
              <motion.button
                key={card.id}
                type="button"
                data-cursor="play"
                onClick={() => handleCardActivate(kind)}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                className={`group text-left poster-plate overflow-hidden flex flex-col justify-between cursor-pointer transition-colors ${
                  kind === 'sparkle' && isLit
                    ? 'border-[#E8862E]'
                    : 'hover:border-[#E8862E]/75'
                }`}
              >
                {/* Full-bleed illustrated scene occupying top ~60% of the card */}
                <div className="relative w-full aspect-[16/10] border-b border-[#EFE6D2]/18 overflow-hidden bg-[#0E0F1A]">
                  {isStamp && (
                    <HobbySceneStargazeSvg
                      count={stampCount}
                      className="w-full h-full transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                  {isSpin && (
                    <HobbySceneVinylSvg
                      deg={prefersReducedMotion ? 0 : spinDeg}
                      className="w-full h-full"
                    />
                  )}
                  {kind === 'sparkle' && (
                    <HobbySceneTrailSvg
                      lit={isLit}
                      className="w-full h-full"
                    />
                  )}
                  <span className="absolute top-3 left-3 bg-[#0E0F1A]/85 border border-[#EFE6D2]/25 px-2 py-0.5 poster-body text-[10px] tracking-[0.2em] uppercase text-[#EFE6D2]">
                    0{idx + 1}
                  </span>
                </div>

                {/* Copy & interaction readout */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4 w-full">
                  <div>
                    <h3 className="poster-display text-2xl text-[#EFE6D2] m-0 break-words">
                      {isTodo(card.title) ? `TODO: Hobby ${idx + 1}` : card.title}
                    </h3>
                    <p className="mt-1.5 poster-body text-sm text-[#EFE6D2]/72 m-0">
                      {isTodo(card.note)
                        ? 'TODO: Tell me this hobby and a short note.'
                        : card.note}
                    </p>
                  </div>

                  <div className="w-full flex items-center justify-between pt-3 border-t border-[#EFE6D2]/14">
                    <span
                      className="poster-note text-lg text-[#E8862E]"
                      aria-live="polite"
                    >
                      {statusText}
                    </span>
                    <span className="poster-body text-[10px] tracking-[0.18em] uppercase text-[#EFE6D2]/48" aria-hidden="true">
                      play →
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
