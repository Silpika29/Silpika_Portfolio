import { useState } from 'react';
import { SITE_CONTENT, type JourneyItem } from '../content';
import { OrbitStopSketchSvg } from './OrbitArtwork';

interface OrbitSectionProps {
  prefersReducedMotion: boolean;
}

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

function extractYear(period: string): string {
  const match = period.match(/\d{4}/);
  return match ? match[0] : period;
}

function JourneyStopCard({
  item,
  isSelected,
  onSelect,
  alignRight,
}: {
  item: JourneyItem;
  isSelected: boolean;
  onSelect: () => void;
  alignRight: boolean;
}) {
  const year = extractYear(item.period);
  const showLocation =
    !isTodo(item.location) &&
    item.location.trim().length > 0 &&
    !item.organization.toLowerCase().includes(item.location.toLowerCase());
  const cleanHighlights = item.highlights.filter((h) => !isTodo(h) && h.trim().length > 0);
  const cleanSummary = !isTodo(item.summary) ? item.summary : '';

  return (
    <button
      type="button"
      data-cursor="details"
      onClick={onSelect}
      aria-expanded={isSelected}
      className={`w-full text-left border transition-colors p-5 sm:p-6 cursor-pointer bg-[#1E1815] ${
        isSelected
          ? 'border-[#F7C843]'
          : 'border-[#EFE6D2]/22 hover:border-[#E8862E]'
      } ${alignRight ? 'md:text-right' : 'md:text-left'}`}
    >
      {/* Year large + sketch */}
      <div
        className={`flex items-center justify-between gap-4 mb-2 ${
          alignRight ? 'md:flex-row-reverse' : 'flex-row'
        }`}
      >
        <span className="poster-display text-4xl sm:text-5xl leading-none text-[#F7C843]">
          {year}
        </span>
        <div className="w-12 h-12 border border-[#EFE6D2]/22 bg-[#15110F] flex items-center justify-center shrink-0">
          <OrbitStopSketchSvg sketch={item.sketch} className="w-10 h-10" />
        </div>
      </div>

      {/* Period & kind label (14px minimum) */}
      <p className="poster-body text-[14px] font-semibold tracking-[0.1em] uppercase text-[#E0452F] m-0 mb-2">
        {item.period} · {item.kind}
      </p>

      {/* Title 28px */}
      <h3 className="poster-display text-[28px] leading-[1.12] text-[#EFE6D2] m-0 break-words">
        {item.title}
      </h3>

      {/* Two lines of detail at 17px */}
      <p className="poster-body text-[17px] leading-[1.5] text-[#3E8C84] font-medium m-0 mt-2">
        {item.organization}
        {showLocation ? ` · ${item.location}` : ''}
      </p>
      {cleanSummary && (
        <p className="poster-body text-[17px] leading-[1.5] text-[#EFE6D2]/88 m-0 mt-1">
          {cleanSummary}
        </p>
      )}

      {/* Expandable highlights inside normal flow (zero overlap possible) */}
      {isSelected && cleanHighlights.length > 0 && (
        <ul
          className={`mt-4 pt-3 border-t border-[#EFE6D2]/18 mb-0 list-disc space-y-1.5 poster-body text-[17px] leading-[1.48] text-[#EFE6D2]/85 ${
            alignRight ? 'pl-5 md:pl-0 md:pr-5 md:list-inside' : 'pl-5'
          }`}
        >
          {cleanHighlights.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
    </button>
  );
}

/**
 * Rebuilt Journey section: pure CSS Grid, one stop per row along a single path,
 * alternating left/right on desktop, single left-rail column on mobile.
 * Zero absolute-positioned text — mathematically impossible to overlap.
 */
export function OrbitSection({ prefersReducedMotion: _prefersReducedMotion }: OrbitSectionProps) {
  const { orbit, journey } = SITE_CONTENT;
  const stops = journey.filter((s) => !isTodo(s.title));
  const [selectedId, setSelectedId] = useState<string | null>(
    stops[stops.length - 1]?.id ?? null,
  );

  return (
    <section
      id="chapter-orbit"
      data-chapter-id="orbit"
      data-chapter-index={3}
      aria-labelledby="heading-orbit"
      className="band-orbit relative w-full py-24 sm:py-32 px-5 sm:px-10 md:px-16 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-5xl">
        <header className="max-w-2xl mb-14">
          <span className="inline-block border border-[#F7C843] bg-[#F7C843]/15 text-[#F7C843] px-3 py-1 poster-body text-[14px] font-semibold tracking-[0.14em] uppercase mb-4">
            3 km · Journey
          </span>
          <h2
            id="heading-orbit"
            className="poster-display text-5xl sm:text-6xl md:text-7xl leading-[0.98] text-[#EFE6D2] m-0"
          >
            {orbit.heading}
          </h2>
          <p className="mt-3 poster-body text-[17px] text-[#EFE6D2]/85 m-0">
            Tap any stop to expand its notes along the path.
          </p>
        </header>

        {/* Single continuous path with one stop per row, alternating sides on md+ */}
        <ol className="list-none m-0 p-0 flex flex-col gap-0">
          {stops.map((item, idx) => {
            const isLeft = idx % 2 === 0;
            const isFirst = idx === 0;
            const isLast = idx === stops.length - 1;
            const isSelected = selectedId === item.id;

            return (
              <li
                key={item.id}
                className="grid grid-cols-[28px_1fr] md:grid-cols-[1fr_52px_1fr] gap-x-4 md:gap-x-6 items-stretch"
              >
                {/* Desktop left column */}
                <div className="hidden md:flex items-center py-4">
                  {isLeft && (
                    <JourneyStopCard
                      item={item}
                      isSelected={isSelected}
                      onSelect={() => setSelectedId(isSelected ? null : item.id)}
                      alignRight
                    />
                  )}
                </div>

                {/* Single vertical center path column (left column on mobile) */}
                <div className="flex flex-col items-center">
                  <span
                    className={`w-[2px] flex-1 ${
                      isFirst ? 'bg-transparent' : 'bg-[#E8862E]/70'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`w-4 h-4 rounded-full shrink-0 border-2 transition-colors ${
                      isSelected
                        ? 'bg-[#F7C843] border-[#E0452F]'
                        : 'bg-[#15110F] border-[#E8862E]'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`w-[2px] flex-1 ${
                      isLast ? 'bg-transparent' : 'bg-[#E8862E]/70'
                    }`}
                    aria-hidden="true"
                  />
                </div>

                {/* Mobile card (always right column) + Desktop right column (odd rows) */}
                <div className="py-4 flex items-center">
                  <div className="w-full md:hidden">
                    <JourneyStopCard
                      item={item}
                      isSelected={isSelected}
                      onSelect={() => setSelectedId(isSelected ? null : item.id)}
                      alignRight={false}
                    />
                  </div>
                  {!isLeft && (
                    <div className="hidden md:block w-full">
                      <JourneyStopCard
                        item={item}
                        isSelected={isSelected}
                        onSelect={() => setSelectedId(isSelected ? null : item.id)}
                        alignRight={false}
                      />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
