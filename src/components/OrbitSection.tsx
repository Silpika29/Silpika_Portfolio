import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT, type JourneyItem } from '../content';
import { OrbitSatelliteSvg, OrbitStopSketchSvg } from './OrbitArtwork';

gsap.registerPlugin(ScrollTrigger);

interface OrbitSectionProps {
  prefersReducedMotion: boolean;
}

interface PathPoint {
  x: number;
  y: number;
}

function buildDesktopOrbit(count: number) {
  const safeCount = Math.max(1, count);
  const canvasWidth = Math.max(1220, 620 + safeCount * 540);
  const canvasHeight = 460;

  const start: PathPoint = { x: 90, y: 360 };
  const end: PathPoint = { x: canvasWidth - 90, y: 95 };

  const stopPoints: PathPoint[] = Array.from({ length: safeCount }, (_, i) => {
    const t = safeCount === 1 ? 0.5 : (i + 1) / (safeCount + 1);
    const x = start.x + (end.x - start.x) * t;
    const baseY = start.y + (end.y - start.y) * t;
    const wave = safeCount === 1 ? 10 : i % 2 === 0 ? 48 : -44;
    const y = Math.max(145, Math.min(340, baseY + wave));
    return { x, y };
  });

  const anchors = [start, ...stopPoints, end];
  let d = `M ${anchors[0].x} ${anchors[0].y}`;

  for (let i = 0; i < anchors.length - 1; i++) {
    const p0 = anchors[i];
    const p1 = anchors[i + 1];
    const dx = p1.x - p0.x;
    const cp1x = p0.x + dx * 0.42;
    const cp1y = p0.y + (i % 2 === 0 ? -36 : 36);
    const cp2x = p1.x - dx * 0.42;
    const cp2y = p1.y + (i % 2 === 0 ? 36 : -36);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  return { canvasWidth, canvasHeight, d, stopPoints, start, end };
}

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

function ChalkCircleSvg() {
  return (
    <svg
      viewBox="0 0 380 180"
      preserveAspectRatio="none"
      fill="none"
      className="pointer-events-none absolute -inset-x-4 -inset-y-2 w-[calc(100%+32px)] h-[calc(100%+16px)]"
      aria-hidden="true"
    >
      <motion.path
        d="M 28 96 C 12 24, 150 6, 260 12 C 358 18, 378 72, 362 124 C 344 176, 178 178, 86 168 C 22 160, 10 128, 36 74"
        stroke="#E8862E"
        strokeWidth="2.2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.9 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

function ChalkStopEntry({
  item,
  isSelected,
  onSelect,
}: {
  item: JourneyItem;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      data-cursor="circle"
      onClick={onSelect}
      aria-pressed={isSelected}
      className="group relative text-left bg-transparent border-0 p-3 sm:p-4 cursor-pointer w-full max-w-[360px]"
    >
      {isSelected && <ChalkCircleSvg />}

      <div className="flex items-start gap-4">
        {/* Hand-drawn chalk sketch */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 border border-dashed border-[#EFE6D2]/30 bg-[#0E191B]/80 flex items-center justify-center shrink-0">
          <OrbitStopSketchSvg sketch={item.sketch} className="w-12 h-12 sm:w-14 sm:h-14" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="poster-note text-lg text-[#E8862E] m-0 leading-none mb-1">
            {isTodo(item.period) ? 'Date: TODO' : item.period} · {item.kind}
          </p>
          <h3 className="poster-display text-2xl sm:text-3xl leading-[1.06] text-[#EFE6D2] m-0 break-words">
            {item.title}
          </h3>
          <p className="poster-body text-sm text-[#3E8C84] m-0 mt-1">
            {item.organization}
            {!isTodo(item.location) ? ` · ${item.location}` : ' · Location: TODO'}
          </p>
        </div>
      </div>

      {/* Two short chalk lines */}
      <p className="mt-3 poster-note text-lg sm:text-xl leading-snug text-[#EFE6D2]/82 m-0">
        {isTodo(item.summary) ? 'TODO: Add two short lines about this stop in content.ts.' : item.summary}
      </p>

      {/* Extra detail revealed when circled */}
      {isSelected && item.highlights.length > 0 && (
        <ul className="mt-3 mb-0 pl-4 list-disc space-y-1 poster-body text-xs sm:text-sm text-[#EFE6D2]/80 border-t border-dashed border-[#EFE6D2]/22 pt-2.5">
          {item.highlights.map((line, i) => (
            <li key={i} className={isTodo(line) ? 'text-[#EFE6D2]/50 italic' : ''}>
              {isTodo(line) ? 'TODO: Add highlight' : line}
            </li>
          ))}
        </ul>
      )}
    </button>
  );
}

export function OrbitSection({ prefersReducedMotion }: OrbitSectionProps) {
  const { orbit, journey } = SITE_CONTENT;
  const stops = journey;

  const sectionRef = useRef<HTMLElement | null>(null);
  const desktopDrawPathRef = useRef<SVGPathElement | null>(null);
  const desktopMarkerRef = useRef<HTMLDivElement | null>(null);
  const mobileWrapRef = useRef<HTMLDivElement | null>(null);
  const mobileDrawPathRef = useRef<SVGPathElement | null>(null);
  const mobileMarkerRef = useRef<HTMLDivElement | null>(null);

  const [selectedStopIdx, setSelectedStopIdx] = useState<number>(0);
  const desktopOrbit = useMemo(() => buildDesktopOrbit(stops.length), [stops.length]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const desktopPath = desktopDrawPathRef.current;
    const mobilePath = mobileDrawPathRef.current;

    const placeMarker = (
      pathEl: SVGPathElement,
      markerEl: HTMLDivElement | null,
      progress: number,
      totalLen: number,
    ) => {
      if (!markerEl) return;
      const dist = Math.max(0, Math.min(totalLen, progress * totalLen));
      const pt = pathEl.getPointAtLength(dist);
      const ahead = pathEl.getPointAtLength(Math.min(totalLen, dist + 2.5));
      const behind = pathEl.getPointAtLength(Math.max(0, dist - 2.5));
      const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
      markerEl.style.left = `${(pt.x / desktopOrbit.canvasWidth) * 100}%`;
      markerEl.style.top = `${(pt.y / desktopOrbit.canvasHeight) * 100}%`;
      markerEl.style.transform = `translate(-50%, -50%) rotate(${angle.toFixed(1)}deg)`;
    };

    const placeMobileMarker = (
      pathEl: SVGPathElement,
      markerEl: HTMLDivElement | null,
      progress: number,
      totalLen: number,
    ) => {
      if (!markerEl) return;
      const dist = Math.max(0, Math.min(totalLen, progress * totalLen));
      const pt = pathEl.getPointAtLength(dist);
      markerEl.style.left = `${(pt.x / 44) * 100}%`;
      markerEl.style.top = `${(pt.y / 320) * 100}%`;
      markerEl.style.transform = 'translate(-50%, -50%)';
    };

    if (prefersReducedMotion) {
      if (desktopPath) {
        const len = desktopPath.getTotalLength();
        desktopPath.style.strokeDasharray = `${len}`;
        desktopPath.style.strokeDashoffset = '0';
        placeMarker(desktopPath, desktopMarkerRef.current, 0.5, len);
      }
      if (mobilePath) {
        const len = mobilePath.getTotalLength();
        mobilePath.style.strokeDasharray = `${len}`;
        mobilePath.style.strokeDashoffset = '0';
        placeMobileMarker(mobilePath, mobileMarkerRef.current, 0.5, len);
      }
      return;
    }

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      if (!desktopPath) return;
      const totalLen = desktopPath.getTotalLength();
      desktopPath.style.strokeDasharray = `${totalLen}`;
      desktopPath.style.strokeDashoffset = `${totalLen}`;
      placeMarker(desktopPath, desktopMarkerRef.current, 0.04, totalLen);

      ScrollTrigger.create({
        trigger: section,
        start: 'top 65%',
        end: 'bottom 55%',
        scrub: 0.55,
        onUpdate: (self) => {
          const p = Math.max(0, Math.min(1, self.progress));
          desktopPath.style.strokeDashoffset = `${totalLen * (1 - p)}`;
          placeMarker(desktopPath, desktopMarkerRef.current, p, totalLen);
        },
        onRefresh: (self) => {
          const p = Math.max(0, Math.min(1, self.progress));
          desktopPath.style.strokeDashoffset = `${totalLen * (1 - p)}`;
          placeMarker(desktopPath, desktopMarkerRef.current, p, totalLen);
        },
      });
    });

    mm.add('(max-width: 767px)', () => {
      if (!mobilePath || !mobileWrapRef.current) return;
      const totalLen = mobilePath.getTotalLength();
      mobilePath.style.strokeDasharray = `${totalLen}`;
      mobilePath.style.strokeDashoffset = `${totalLen}`;
      placeMobileMarker(mobilePath, mobileMarkerRef.current, 0.08, totalLen);

      ScrollTrigger.create({
        trigger: mobileWrapRef.current,
        start: 'top 76%',
        end: 'bottom 45%',
        scrub: 0.45,
        onUpdate: (self) => {
          const p = Math.max(0, Math.min(1, self.progress));
          mobilePath.style.strokeDashoffset = `${totalLen * (1 - p)}`;
          placeMobileMarker(mobilePath, mobileMarkerRef.current, p, totalLen);
        },
      });
    });

    return () => mm.revert();
  }, [prefersReducedMotion, desktopOrbit]);

  return (
    <section
      ref={sectionRef}
      id="chapter-orbit"
      data-chapter-id="orbit"
      data-chapter-index={3}
      aria-labelledby="heading-orbit"
      className="band-orbit relative w-full py-24 sm:py-32 pl-5 pr-12 sm:px-10 md:px-16 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* Huge left-aligned heading + altitude marker */}
        <header className="max-w-2xl mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-3 mb-4">
            <span className="border border-[#E8862E] bg-[#E8862E]/15 text-[#E8862E] px-2.5 py-0.5 poster-body text-[11px] tracking-[0.2em] uppercase">
              3 km · Journey
            </span>
          </div>
          <h2
            id="heading-orbit"
            className="poster-display text-5xl sm:text-6xl md:text-7xl leading-[0.98] text-[#EFE6D2] m-0"
          >
            {orbit.heading}
          </h2>
          <p className="mt-3 poster-note text-xl sm:text-2xl text-[#E8862E] m-0">
            tap any stop to circle it in chalk
          </p>
        </header>

        {/* Framed dark-slate chalkboard */}
        <div
          className="relative border-[4px] border-[#3F352B] bg-[#122021] shadow-[inset_0_0_80px_rgba(0,0,0,0.45)] p-5 sm:p-8 md:p-10 plate-hatch-teal"
        >
          {/* Subtle inner chalk dust hairline */}
          <div className="pointer-events-none absolute inset-2 border border-[#EFE6D2]/12" aria-hidden="true" />

          {/* Desktop wide chalk path & interactive stops */}
          <div className="hidden md:block relative w-full aspect-[1220/460] max-h-[480px]">
            <svg
              viewBox={`0 0 ${desktopOrbit.canvasWidth} ${desktopOrbit.canvasHeight}`}
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
              aria-hidden="true"
            >
              {/* Faint dashed chalk guide */}
              <path
                d={desktopOrbit.d}
                fill="none"
                stroke="#EFE6D2"
                strokeOpacity="0.24"
                strokeWidth="2"
                strokeDasharray="6 10"
                strokeLinecap="round"
              />
              {/* Self-drawing chalk stroke */}
              <path
                ref={desktopDrawPathRef}
                d={desktopOrbit.d}
                fill="none"
                stroke="#EFE6D2"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Small chalk compass/scribble doodles in open board corners */}
              <g stroke="#EFE6D2" strokeOpacity="0.2" strokeWidth="1.2" fill="none">
                <circle cx="195" cy="128" r="28" strokeDasharray="4 5" />
                <line x1="160" y1="128" x2="230" y2="128" />
                <line x1="195" y1="92" x2="195" y2="164" />
                <path d="M980 340 L1020 322 L1064 348 L1098 318" />
              </g>
              <text x="195" y="178" textAnchor="middle" fill="#EFE6D2" fillOpacity="0.4" fontSize="16" fontFamily="Caveat, cursive">
                aim higher
              </text>
              <text x="1038" y="370" textAnchor="middle" fill="#E8862E" fillOpacity="0.5" fontSize="17" fontFamily="Caveat, cursive">
                every line taught something
              </text>
              <circle cx={desktopOrbit.start.x} cy={desktopOrbit.start.y} r="5" fill="#3E8C84" />
              <circle cx={desktopOrbit.end.x} cy={desktopOrbit.end.y} r="5.5" fill="#E8862E" />
            </svg>

            <span
              className="pointer-events-none absolute -translate-x-1/2 mt-3 poster-note text-lg text-[#3E8C84]"
              style={{
                left: `${(desktopOrbit.start.x / desktopOrbit.canvasWidth) * 100}%`,
                top: `${(desktopOrbit.start.y / desktopOrbit.canvasHeight) * 100}%`,
              }}
            >
              {orbit.pathStartLabel}
            </span>
            <span
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full -mt-3 poster-note text-lg text-[#E8862E]"
              style={{
                left: `${(desktopOrbit.end.x / desktopOrbit.canvasWidth) * 100}%`,
                top: `${(desktopOrbit.end.y / desktopOrbit.canvasHeight) * 100}%`,
              }}
            >
              {orbit.pathEndLabel}
            </span>

            {/* Interactive chalk stop entries */}
            {stops.map((item, idx) => {
              const pt = desktopOrbit.stopPoints[idx];
              const leftPct = (pt.x / desktopOrbit.canvasWidth) * 100;
              const topPct = (pt.y / desktopOrbit.canvasHeight) * 100;
              const alignRight = idx % 2 === 0;

              return (
                <div
                  key={item.id}
                  className="absolute z-20"
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: alignRight
                      ? 'translate(-50%, -108%)'
                      : 'translate(-50%, 14%)',
                  }}
                >
                  <ChalkStopEntry
                    item={item}
                    isSelected={selectedStopIdx === idx}
                    onSelect={() => setSelectedStopIdx(idx)}
                  />
                </div>
              );
            })}

            {/* Moving chalk satellite marker */}
            <div
              ref={desktopMarkerRef}
              className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
              aria-hidden="true"
            >
              <OrbitSatelliteSvg className="w-11 h-7" />
            </div>
          </div>

          {/* Mobile vertical chalk path */}
          <div ref={mobileWrapRef} className="md:hidden relative flex items-stretch gap-3">
            <div className="relative w-10 shrink-0" aria-hidden="true">
              <svg viewBox="0 0 44 320" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                <path
                  d="M 22 6 C 36 64, 8 128, 22 184 C 36 240, 8 286, 22 314"
                  fill="none"
                  stroke="#EFE6D2"
                  strokeOpacity="0.22"
                  strokeWidth="1.5"
                  strokeDasharray="4 8"
                />
                <path
                  ref={mobileDrawPathRef}
                  d="M 22 6 C 36 64, 8 128, 22 184 C 36 240, 8 286, 22 314"
                  fill="none"
                  stroke="#EFE6D2"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
              <div ref={mobileMarkerRef} className="pointer-events-none absolute left-1/2 top-0 z-10">
                <OrbitSatelliteSvg className="w-8 h-5" />
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-5 min-w-0 py-1">
              {stops.map((item, idx) => (
                <ChalkStopEntry
                  key={item.id}
                  item={item}
                  isSelected={selectedStopIdx === idx}
                  onSelect={() => setSelectedStopIdx(idx)}
                />
              ))}
            </div>
          </div>

          {/* Chalk tray with tiny chalk sticks & felt eraser */}
          <div className="mt-6 flex items-center justify-end gap-2.5 pr-4" aria-hidden="true">
            <span className="w-8 h-1.5 bg-[#EFE6D2]/85 rounded-[1px]" />
            <span className="w-5 h-1.5 bg-[#E8862E]/85 rounded-[1px]" />
            <span className="w-12 h-3 bg-[#3F352B] border-t-2 border-[#EFE6D2]/40 rounded-[1px]" />
          </div>
        </div>
      </div>
    </section>
  );
}
