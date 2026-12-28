import { useState } from 'react';
import { motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';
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

/**
 * Only renders real hobbies — never renders TODO cards.
 */
export function OffDutySection({ prefersReducedMotion }: OffDutySectionProps) {
  const { offDuty, hobbies } = SITE_CONTENT;
  const realHobbies = hobbies.filter(
    (h) => !isTodo(h.title) && h.title.trim().length > 0,
  );

  const [stampCount, setStampCount] = useState(0);
  const [spinDeg, setSpinDeg] = useState(0);
  const [isLit, setIsLit] = useState(false);

  if (realHobbies.length === 0) return null;

  const handleCardActivate = (kind: 'stamp' | 'spin' | 'sparkle') => {
    if (kind === 'stamp') setStampCount((c) => c + 1);
    else if (kind === 'spin') setSpinDeg((deg) => deg + 180);
    else setIsLit((v) => !v);
  };

  return (
    <section
      id="chapter-off-duty"
      data-chapter-id="off-duty"
      aria-labelledby="heading-off-duty"
      className="band-off-duty relative w-full py-24 sm:py-32 px-5 sm:px-10 md:px-16 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-6xl">
        <header className="max-w-2xl mb-12">
          <span className="inline-block border border-[#E0452F] bg-[#E0452F]/18 text-[#F7C843] px-3 py-1 poster-body text-[14px] font-semibold tracking-[0.14em] uppercase mb-4">
            5 km · Off duty
          </span>
          <h2
            id="heading-off-duty"
            className="poster-display text-5xl sm:text-6xl md:text-7xl leading-[0.98] text-[#EFE6D2] m-0"
          >
            Away from
            <br />
            the laptop
          </h2>
          <p className="mt-3 poster-body text-[17px] text-[#EFE6D2]/85 m-0">
            {offDuty.subtitle}
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {realHobbies.map((card, idx) => {
            const kind = card.interaction ?? INTERACTION_KINDS[idx % 3];
            return (
              <motion.button
                key={card.id}
                type="button"
                data-cursor="play"
                onClick={() => handleCardActivate(kind)}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                className="group text-left poster-plate overflow-hidden flex flex-col justify-between cursor-pointer hover:border-[#F7C843]"
              >
                <div className="relative w-full aspect-[16/10] border-b border-[#EFE6D2]/18 overflow-hidden bg-[#15110F]">
                  {kind === 'stamp' && <HobbySceneStargazeSvg count={stampCount} className="w-full h-full" />}
                  {kind === 'spin' && <HobbySceneVinylSvg deg={prefersReducedMotion ? 0 : spinDeg} className="w-full h-full" />}
                  {kind === 'sparkle' && <HobbySceneTrailSvg lit={isLit} className="w-full h-full" />}
                </div>
                <div className="p-5 flex-1">
                  <h3 className="poster-display text-[26px] text-[#EFE6D2] m-0">{card.title}</h3>
                  {!isTodo(card.note) && (
                    <p className="mt-2 poster-body text-[17px] text-[#EFE6D2]/82 m-0">{card.note}</p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
