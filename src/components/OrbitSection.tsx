import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT, type JourneyItem } from '../content';
import {
  MiniPlanetSvg,
  OrbitRocketSvg,
  OrbitStopSketchSvg,
} from './OrbitArtwork';
import { DoodleArrowSvg, StarDoodleSvg } from './Stickers';

gsap.registerPlugin(ScrollTrigger);

interface OrbitSectionProps {
  prefersReducedMotion: boolean;
}

interface PathPoint {
  x: number;
  y: number;
}

/**
 * Generates a smooth, hand-drawn serpentine cubic-Bezier path across the desktop canvas
 * and returns the SVG path string + exact stop anchor coordinates.
 */
function buildDesktopOrbit(count: number) {
  const safeCount = Math.max(1, count);
  const canvasWidth = Math.max(1680, 960 + safeCount * 580);
  const canvasHeight = 560;

  const start: PathPoint = { x: 110, y: 410 };
  const end: PathPoint = { x: canvasWidth - 110, y: 120 };

  // Place real stops evenly in the middle band of the curve
  const stopPoints: PathPoint[] = Array.from({ length: safeCount }, (_, i) => {
    const t = safeCount === 1 ? 0.5 : (i + 1) / (safeCount + 1);
    const x = start.x + (end.x - start.x) * t;
    // Gentle alternating crests/valleys that climb upward toward deep orbit
    const baseY = start.y + (end.y - start.y) * t;
    const wave = safeCount === 1 ? 25 : i % 2 === 0 ? 58 : -52;
    const y = Math.max(160, Math.min(390, baseY + wave));
    return { x, y };
  });

  const anchors = [start, ...stopPoints, end];
  let d = `M ${anchors[0].x} ${anchors[0].y}`;

  for (let i = 0; i < anchors.length - 1; i++) {
    const p0 = anchors[i];
    const p1 = anchors[i + 1];
    const dx = p1.x - p0.x;
    const cp1x = p0.x + dx * 0.42;
    const cp1y = p0.y + (i % 2 === 0 ? -42 : 42);
    const cp2x = p1.x - dx * 0.42;
    const cp2y = p1.y + (i % 2 === 0 ? 42 : -42);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  return { canvasWidth, canvasHeight, d, stopPoints, start, end };
}

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

function StopCard({
  item,
  index,
  isActive,
  compact = false,
}: {
  item: JourneyItem;
  index: number;
  isActive: boolean;
  compact?: boolean;
}) {
  const accentBg =
    item.kind === 'education' ? 'var(--color-teal)' : 'var(--color-marigold)';
  const tilt = index % 2 === 0 ? '-rotate-1' : 'rotate-1';
  const hasRealHighlights = item.highlights.length > 0;

  return (
    <article
      className={`sticker-card-space bg-[var(--color-cream)] text-[var(--color-night)] transition-transform duration-300 ${
        compact ? 'p-4 sm:p-5' : 'p-5 w-[310px] lg:w-[340px]'
      } ${tilt} ${isActive ? 'scale-[1.03]' : 'opacity-90'}`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <span
            className="sticker-pill self-start inline-flex items-center gap-1.5 px-2.5 py-0.5 font-note text-[11px] font-bold text-[var(--color-night)]"
            style={{ backgroundColor: accentBg }}
          >
            <span>STOP {String(index + 1).padStart(2, '0')}</span>
            <span aria-hidden="true">·</span>
            <span>{item.kind.toUpperCase()}</span>
          </span>
          <h3 className="font-display text-xl sm:text-2xl leading-tight text-[var(--color-night)] m-0 break-words">
            {item.title}
          </h3>
          <p className="font-body font-bold text-sm text-[var(--color-coral)] m-0">
            {item.organization}
          </p>
        </div>

        <div className="w-14 h-14 rounded-2xl border-[2.5px] border-[var(--color-night)] shadow-[3px_3px_0_var(--color-night)] bg-[var(--color-cream-warm)] flex items-center justify-center shrink-0">
          <OrbitStopSketchSvg sketch={item.sketch} className="w-11 h-11" />
        </div>
      </div>

      {/* Period & Location meta pills */}
      <div className="flex flex-wrap gap-2 mb-3">
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-note font-bold border-2 border-[var(--color-night)] ${
            isTodo(item.period)
              ? 'border-dashed bg-[var(--color-cream-warm)] text-[var(--color-night)]/75'
              : 'bg-[var(--color-marigold)] text-[var(--color-night)]'
          }`}
        >
          {isTodo(item.period) ? 'Date: TODO' : item.period}
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-note font-bold border-2 border-[var(--color-night)] ${
            isTodo(item.location)
              ? 'border-dashed bg-[var(--color-cream-warm)] text-[var(--color-night)]/75'
              : 'bg-[var(--color-teal)] text-[var(--color-night)]'
          }`}
        >
          {isTodo(item.location) ? 'Location: TODO' : item.location}
        </span>
      </div>

      {/* Short note */}
      <p
        className={`font-note text-sm leading-snug m-0 ${
          isTodo(item.summary)
            ? 'rounded-xl border-2 border-dashed border-[var(--color-night)]/50 bg-[var(--color-cream-warm)] px-3 py-2 text-[var(--color-night)]/75'
            : 'text-[var(--color-night)]'
        }`}
      >
        {isTodo(item.summary) ? 'TODO: Add a short note about this stop.' : item.summary}
      </p>

      {/* Highlights (only rendered when entries exist) */}
      {hasRealHighlights && (
        <ul className="mt-3 mb-0 pl-4 list-disc space-y-1 font-body text-xs sm:text-sm text-[var(--color-night)]">
          {item.highlights.map((line, i) => (
            <li key={i} className={isTodo(line) ? 'text-[var(--color-night)]/70 italic' : ''}>
              {isTodo(line) ? 'TODO: Add highlight' : line}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export function OrbitSection({ prefersReducedMotion }: OrbitSectionProps) {
  const { orbit, journey } = SITE_CONTENT;
  const stops = journey;

  const sectionRef = useRef<HTMLElement | null>(null);
  const desktopViewportRef = useRef<HTMLDivElement | null>(null);
  const desktopWorldRef = useRef<HTMLDivElement | null>(null);
  const desktopDrawPathRef = useRef<SVGPathElement | null>(null);
  const desktopRocketRef = useRef<HTMLDivElement | null>(null);

  const mobileWrapRef = useRef<HTMLDivElement | null>(null);
  const mobileDrawPathRef = useRef<SVGPathElement | null>(null);
  const mobileRocketRef = useRef<HTMLDivElement | null>(null);

  const [activeStopIdx, setActiveStopIdx] = useState(0);

  const desktopOrbit = useMemo(() => buildDesktopOrbit(stops.length), [stops.length]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const desktopPath = desktopDrawPathRef.current;
    const mobilePath = mobileDrawPathRef.current;

    // Position a rocket smoothly on any SVG path and point nose along tangent
    const placeRocketOnPath = (
      pathEl: SVGPathElement,
      rocketEl: HTMLDivElement | null,
      progress: number,
      totalLen: number,
      offsetDeg = 90,
    ) => {
      if (!rocketEl) return { x: 0, y: 0 };
      const dist = Math.max(0, Math.min(totalLen, progress * totalLen));
      const pt = pathEl.getPointAtLength(dist);
      const ahead = pathEl.getPointAtLength(Math.min(totalLen, dist + 2.5));
      const behind = pathEl.getPointAtLength(Math.max(0, dist - 2.5));
      const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI + offsetDeg;

      rocketEl.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%) rotate(${angle.toFixed(1)}deg)`;
      return pt;
    };

    // Position rocket along the mobile vertical SVG path using percentage coords
    // so it aligns cleanly at any card height (1 stop or many stops)
    const placeMobileRocketOnPath = (
      pathEl: SVGPathElement,
      rocketEl: HTMLDivElement | null,
      progress: number,
      totalLen: number,
    ) => {
      if (!rocketEl) return;
      const dist = Math.max(0, Math.min(totalLen, progress * totalLen));
      const pt = pathEl.getPointAtLength(dist);
      const ahead = pathEl.getPointAtLength(Math.min(totalLen, dist + 3));
      const behind = pathEl.getPointAtLength(Math.max(0, dist - 3));
      const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI + 90;

      rocketEl.style.left = `${(pt.x / 44) * 100}%`;
      rocketEl.style.top = `${(pt.y / 360) * 100}%`;
      rocketEl.style.transform = `translate(-50%, -50%) rotate(${angle.toFixed(1)}deg)`;
    };

    // Reduced motion: show calm fully drawn path & rocket resting at first/middle stop
    if (prefersReducedMotion) {
      if (desktopPath) {
        const len = desktopPath.getTotalLength();
        desktopPath.style.strokeDasharray = `${len}`;
        desktopPath.style.strokeDashoffset = '0';
        placeRocketOnPath(desktopPath, desktopRocketRef.current, 0.5, len);
      }
      if (mobilePath) {
        const len = mobilePath.getTotalLength();
        mobilePath.style.strokeDasharray = `${len}`;
        mobilePath.style.strokeDashoffset = '0';
        placeMobileRocketOnPath(mobilePath, mobileRocketRef.current, 0.5, len);
      }
      return;
    }

    const mm = gsap.matchMedia();

    // DESKTOP (>= 768px): pinned horizontal sweeping orbit path + camera follows rocket
    mm.add('(min-width: 768px)', () => {
      if (!desktopPath || !desktopWorldRef.current || !desktopViewportRef.current) return;

      const worldEl = desktopWorldRef.current;
      const viewEl = desktopViewportRef.current;
      const totalLen = desktopPath.getTotalLength();

      desktopPath.style.strokeDasharray = `${totalLen}`;
      desktopPath.style.strokeDashoffset = `${totalLen}`;

      const updateFrame = (progress: number) => {
        const p = Math.max(0, Math.min(1, progress));
        desktopPath.style.strokeDashoffset = `${totalLen * (1 - p)}`;
        const pt = placeRocketOnPath(desktopPath, desktopRocketRef.current, p, totalLen);

        // Camera smoothly pans to keep rocket centered horizontally inside viewport
        const viewW = viewEl.clientWidth || 1200;
        const viewH = viewEl.clientHeight || 600;
        const maxPanX = Math.max(0, desktopOrbit.canvasWidth - viewW);
        const desiredX = pt.x - viewW * 0.5;
        const clampedX = Math.max(0, Math.min(maxPanX, desiredX));

        // Subtle vertical camera follow as the path climbs toward orbit
        const baseOffsetY = (viewH - desktopOrbit.canvasHeight) * 0.5;
        const subtleY = (desktopOrbit.canvasHeight * 0.5 - pt.y) * 0.22;

        gsap.set(worldEl, {
          x: -clampedX,
          y: baseOffsetY + subtleY,
        });

        // Update closest active stop badge highlight
        if (stops.length > 0) {
          let bestIdx = 0;
          let bestDist = Infinity;
          desktopOrbit.stopPoints.forEach((sp, i) => {
            const d = Math.hypot(sp.x - pt.x, sp.y - pt.y);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          });
          setActiveStopIdx(bestIdx);
        }
      };

      // Initial resting frame before scroll
      updateFrame(0.02);

      const proxy = { progress: 0 };
      gsap.to(proxy, {
        progress: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${Math.max(1200, desktopOrbit.canvasWidth * 0.85)}`,
          pin: true,
          scrub: 0.65,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => updateFrame(self.progress),
          onRefresh: (self) => updateFrame(self.progress),
        },
      });
    });

    // MOBILE (< 768px): NO pinning! Vertical hand-drawn path draws downward as you scroll
    mm.add('(max-width: 767px)', () => {
      if (!mobilePath || !mobileWrapRef.current) return;

      const totalLen = mobilePath.getTotalLength();
      mobilePath.style.strokeDasharray = `${totalLen}`;
      mobilePath.style.strokeDashoffset = `${totalLen}`;

      const updateMobile = (progress: number) => {
        const p = Math.max(0, Math.min(1, progress));
        mobilePath.style.strokeDashoffset = `${totalLen * (1 - p)}`;
        placeMobileRocketOnPath(mobilePath, mobileRocketRef.current, p, totalLen);

        if (stops.length > 0) {
          const idx = Math.min(stops.length - 1, Math.floor(p * stops.length));
          setActiveStopIdx(idx);
        }
      };

      updateMobile(0.06);

      ScrollTrigger.create({
        trigger: mobileWrapRef.current,
        start: 'top 72%',
        end: 'bottom 45%',
        scrub: 0.45,
        onUpdate: (self) => updateMobile(self.progress),
        onRefresh: (self) => updateMobile(self.progress),
      });
    });

    return () => mm.revert();
  }, [prefersReducedMotion, desktopOrbit, stops.length]);

  return (
    <section
      ref={sectionRef}
      id="chapter-orbit"
      data-chapter-id="orbit"
      data-chapter-index={3}
      aria-labelledby="heading-orbit"
      className="band-orbit relative w-full min-h-[100svh] md:h-[100vh] flex flex-col justify-between overflow-hidden"
    >
      {/* Background twinkle stars & tiny doodle planets */}
      <StarDoodleSvg
        fill="var(--color-marigold)"
        className="pointer-events-none absolute top-14 left-[8%] w-6 h-6 sticker-float z-0"
      />
      <StarDoodleSvg
        fill="var(--color-teal)"
        className="pointer-events-none absolute top-28 right-[14%] w-5 h-5 z-0"
      />
      <StarDoodleSvg
        fill="var(--color-coral)"
        className="pointer-events-none hidden sm:block absolute bottom-20 left-[12%] w-5 h-5 z-0"
      />
      <div className="pointer-events-none hidden md:block absolute top-16 right-[22%] opacity-90 z-0">
        <MiniPlanetSvg fill="#FF5D5D" ring="#FFB627" className="w-20 h-14" />
      </div>

      {/* Section header pinned softly above the orbital track */}
      <header className="relative z-20 pt-20 sm:pt-22 md:pt-14 pl-4 pr-12 sm:px-10 md:px-14 text-center">
        <span className="sticker-pill inline-flex items-center gap-2 bg-[var(--color-marigold)] text-[var(--color-night)] px-3.5 py-1 font-note text-xs sm:text-sm font-bold mb-3">
          {orbit.chapterBadge}
        </span>
        <h2
          id="heading-orbit"
          className="font-display text-4xl sm:text-5xl text-[var(--color-cream)] m-0"
          style={{ textShadow: '4px 4px 0 var(--color-night)' }}
        >
          {orbit.heading}
        </h2>
        <p className="mt-2 font-body text-sm sm:text-base md:text-lg font-bold text-[var(--color-cream)] max-w-xl mx-auto m-0">
          {orbit.subtitle}
        </p>
        <p className="mt-0.5 font-note text-xs sm:text-sm text-[var(--color-marigold)] m-0">
          “{orbit.note}”
        </p>
      </header>

      {/* DESKTOP (>= 768px): Sweeping orbital canvas where camera follows rocket */}
      <div
        ref={desktopViewportRef}
        className="hidden md:block relative flex-1 w-full overflow-hidden z-10"
      >
        <div
          ref={desktopWorldRef}
          className="relative will-change-transform"
          style={{
            width: `${desktopOrbit.canvasWidth}px`,
            height: `${desktopOrbit.canvasHeight}px`,
          }}
        >
          {/* Hand-drawn SVG orbit curve */}
          <svg
            viewBox={`0 0 ${desktopOrbit.canvasWidth} ${desktopOrbit.canvasHeight}`}
            width={desktopOrbit.canvasWidth}
            height={desktopOrbit.canvasHeight}
            className="absolute inset-0 block overflow-visible pointer-events-none"
            aria-hidden="true"
          >
            {/* Dashed guide track ahead */}
            <path
              d={desktopOrbit.d}
              fill="none"
              stroke="#FFF4DC"
              strokeOpacity="0.32"
              strokeWidth="4"
              strokeDasharray="10 12"
              strokeLinecap="round"
            />
            {/* Self-drawing main orbit ink line */}
            <path
              ref={desktopDrawPathRef}
              d={desktopOrbit.d}
              fill="none"
              stroke="#FFB627"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Start & end markers */}
            <circle
              cx={desktopOrbit.start.x}
              cy={desktopOrbit.start.y}
              r="9"
              fill="#2EC4B6"
              stroke="#14163A"
              strokeWidth="3.5"
            />
            <circle
              cx={desktopOrbit.end.x}
              cy={desktopOrbit.end.y}
              r="11"
              fill="#FF5D5D"
              stroke="#FFF4DC"
              strokeWidth="3.5"
            />
          </svg>

          {/* Start & end handwritten tags */}
          <span
            className="pointer-events-none absolute -translate-x-1/2 mt-4 font-note text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--color-teal)] text-[var(--color-night)] border-2 border-[var(--color-night)]"
            style={{ left: desktopOrbit.start.x, top: desktopOrbit.start.y }}
          >
            {orbit.pathStartLabel}
          </span>
          <span
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full -mt-4 font-note text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--color-coral)] text-[var(--color-cream)] border-2 border-[var(--color-cream)]"
            style={{ left: desktopOrbit.end.x, top: desktopOrbit.end.y }}
          >
            {orbit.pathEndLabel} ↑
          </span>

          {/* Stop nodes & sticker cards anchored along the orbit curve */}
          {stops.length > 0 ? (
            stops.map((item, idx) => {
              const pt = desktopOrbit.stopPoints[idx];
              const isAbove = pt.y > 260;
              const isActive = idx === activeStopIdx;

              return (
                <div
                  key={item.id}
                  className="absolute"
                  style={{ left: pt.x, top: pt.y }}
                >
                  {/* Node dot directly on the orbit path */}
                  <span
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] transition-transform duration-300 ${
                      isActive
                        ? 'w-7 h-7 bg-[var(--color-marigold)] border-[var(--color-cream)] scale-110'
                        : 'w-5 h-5 bg-[var(--color-cream)] border-[var(--color-night)]'
                    }`}
                    aria-hidden="true"
                  />

                  {/* Short connector stem */}
                  <span
                    className={`absolute left-0 -translate-x-1/2 w-[3px] h-8 bg-[var(--color-cream)]/80 ${
                      isAbove ? 'bottom-3' : 'top-3'
                    }`}
                    aria-hidden="true"
                  />

                  {/* Tilted stop card */}
                  <div
                    className={`absolute left-0 -translate-x-1/2 ${
                      isAbove ? 'bottom-12' : 'top-12'
                    }`}
                  >
                    <StopCard item={item} index={idx} isActive={isActive} />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 sticker-card bg-[var(--color-cream)] text-[var(--color-night)] p-5 max-w-sm text-center">
              <p className="font-note text-sm m-0">{orbit.emptyStopsTodo}</p>
            </div>
          )}

          {/* Small rocket traveling strictly along the curve */}
          <div
            ref={desktopRocketRef}
            className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
            aria-hidden="true"
          >
            <OrbitRocketSvg className="w-10 h-14 drop-shadow-[0_3px_0_rgba(20,22,58,0.4)]" />
          </div>
        </div>
      </div>

      {/* MOBILE (< 768px): Vertical hand-drawn orbit path, no pinning */}
      <div
        ref={mobileWrapRef}
        className="md:hidden relative z-10 w-full py-10 pl-4 pr-12"
      >
        <div className="relative flex items-stretch gap-3 max-w-md mx-auto">
          {/* Left vertical winding orbit SVG rail */}
          <div className="relative w-11 shrink-0" aria-hidden="true">
            <svg
              viewBox="0 0 44 360"
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
            >
              <path
                d="M 22 6 C 40 70, 4 140, 22 200 C 40 260, 4 315, 22 354"
                fill="none"
                stroke="#FFF4DC"
                strokeOpacity="0.32"
                strokeWidth="3.5"
                strokeDasharray="8 10"
                strokeLinecap="round"
              />
              <path
                ref={mobileDrawPathRef}
                d="M 22 6 C 40 70, 4 140, 22 200 C 40 260, 4 315, 22 354"
                fill="none"
                stroke="#FFB627"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle cx="22" cy="6" r="5" fill="#2EC4B6" stroke="#14163A" strokeWidth="2.4" />
              <circle cx="22" cy="354" r="5.5" fill="#FF5D5D" stroke="#FFF4DC" strokeWidth="2.4" />
            </svg>

            {/* Traveling mobile rocket (mapped in % coords along the vertical curve) */}
            <div
              ref={mobileRocketRef}
              className="pointer-events-none absolute left-1/2 top-0 z-10 will-change-transform"
              aria-hidden="true"
            >
              <OrbitRocketSvg className="w-7 h-10 drop-shadow-[0_2px_0_rgba(20,22,58,0.45)]" />
            </div>
          </div>

          {/* Stacked stop cards */}
          <div className="flex-1 flex flex-col gap-6 min-w-0 py-2">
            {stops.length > 0 ? (
              stops.map((item, idx) => (
                <StopCard
                  key={item.id}
                  item={item}
                  index={idx}
                  isActive={idx === activeStopIdx}
                  compact
                />
              ))
            ) : (
              <div className="sticker-card bg-[var(--color-cream)] text-[var(--color-night)] p-4">
                <p className="font-note text-sm m-0">{orbit.emptyStopsTodo}</p>
              </div>
            )}
          </div>
        </div>

        {/* Doodle arrow down toward Payload */}
        <div className="mt-10 flex flex-col items-center gap-1" aria-hidden="true">
          <DoodleArrowSvg
            variant="left"
            strokeColor="var(--color-cream)"
            className="w-12 h-16"
          />
          <span className="font-note text-xs font-bold text-[var(--color-marigold)]">
            next chapter
          </span>
        </div>
      </div>

      {/* Subtle bottom scroll prompt on desktop */}
      <div className="hidden md:flex relative z-20 items-center justify-center pb-5 gap-2" aria-hidden="true">
        <span className="font-note text-xs font-bold text-[var(--color-marigold)]">
          scroll to trace the orbit · {Math.min(activeStopIdx + 1, Math.max(1, stops.length))}/{Math.max(1, stops.length)}
        </span>
      </div>
    </section>
  );
}
