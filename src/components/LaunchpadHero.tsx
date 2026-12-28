import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT } from '../content';
import {
  BrightSunDiscSvg,
  FarTirumalaHillsSvg,
  MidTirumalaHillsSvg,
  MistBandSvg,
  NearTirumalaHillsSvg,
  PosterStarSkySvg,
  RealisticSatelliteSvg,
  TempleGopuramSvg,
  TownRooftopsSvg,
} from './LaunchpadScene';

gsap.registerPlugin(ScrollTrigger);

interface LaunchpadHeroProps {
  prefersReducedMotion: boolean;
  introComplete: boolean;
  embeddedInIntro?: boolean;
  flyProgress?: number;
  nameOpacity?: number;
  onJumpToChapter: (chapterId: string) => void;
}

function getDriftVector(index: number, total: number) {
  const centered = index - (total - 1) / 2;
  return {
    x: centered * 26,
    y: -38 - Math.abs(centered) * 5 - (index % 2) * 10,
  };
}

/**
 * SECTION 1 — HERO (exact measurements for 1280×800 and 375px)
 * Desktop 1280×800:
 *   - Top nav: 56px (unchanged)
 *   - Label: "TIRUPATI · ISRO RESEARCH INTERN", 14px
 *   - Name: 2 centered lines ("Silpika" / "Jattimyni"), 160px, line-height 0.9, cream + red/teal offset
 *   - Sun: 520px diameter, centered behind name, 24 rays
 *   - One line: "AI/ML engineer. Teaching machines, aiming higher.", 28px, no box
 *   - Button: "SEE MY PROJECTS", 60px tall, 18px text
 *   - Bottom 35% (280px): 3 rounded hatched hill layers with trees, full ~220px gopuram on front ridge, varied rooftops
 *   - Name, line, and button NEVER overlap the gopuram
 *
 * Mobile 375px:
 *   - Name: clamp(56px, 17vw, 160px)
 *   - Sun: 320px diameter
 *   - Line: 18px, no box
 *   - Button: full width, 60px tall, 18px text
 *   - No empty gap > 80px, no sideways scroll
 */
export function LaunchpadHero({
  prefersReducedMotion,
  introComplete,
  embeddedInIntro = false,
  flyProgress = 1,
  nameOpacity = 1,
  onJumpToChapter,
}: LaunchpadHeroProps) {
  const { hero } = SITE_CONTENT;
  const words = useMemo(() => hero.heading.split(' '), [hero.heading]);
  const totalLetters = useMemo(
    () => words.reduce((acc, word) => acc + word.length, 0),
    [words],
  );

  const sectionRef = useRef<HTMLElement | null>(null);
  const spaceFadeRef = useRef<HTMLDivElement | null>(null);
  const starsScrollRef = useRef<HTMLDivElement | null>(null);
  const sunScrollRef = useRef<HTMLDivElement | null>(null);
  const satelliteScrollRef = useRef<HTMLDivElement | null>(null);
  const copyFadeRef = useRef<HTMLDivElement | null>(null);
  const hillFarRef = useRef<HTMLDivElement | null>(null);
  const hillMidRef = useRef<HTMLDivElement | null>(null);
  const gopuramRef = useRef<HTMLDivElement | null>(null);
  const hillNearRef = useRef<HTMLDivElement | null>(null);
  const townRef = useRef<HTMLDivElement | null>(null);
  const letterOuterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion || embeddedInIntro) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=120%',
          pin: true,
          scrub: 0.85,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      if (spaceFadeRef.current) tl.to(spaceFadeRef.current, { opacity: 0.8, ease: 'none', duration: 1 }, 0);
      if (starsScrollRef.current) tl.to(starsScrollRef.current, { y: -28, ease: 'none', duration: 1 }, 0);
      if (sunScrollRef.current) tl.to(sunScrollRef.current, { y: -56, scale: 1.05, ease: 'none', duration: 1 }, 0);
      if (satelliteScrollRef.current) tl.to(satelliteScrollRef.current, { x: 88, y: -24, ease: 'none', duration: 1 }, 0);

      letterOuterRefs.current.forEach((el, idx) => {
        if (!el) return;
        const vec = getDriftVector(idx, totalLetters);
        tl.to(el, { x: vec.x, y: vec.y, opacity: 0, ease: 'power1.inOut', duration: 0.86 }, 0.06);
      });

      if (copyFadeRef.current) tl.to(copyFadeRef.current, { y: -22, opacity: 0, ease: 'power1.in', duration: 0.5 }, 0);
      if (hillFarRef.current) tl.to(hillFarRef.current, { y: '18%', ease: 'none', duration: 1 }, 0);
      if (hillMidRef.current) tl.to(hillMidRef.current, { y: '34%', ease: 'none', duration: 1 }, 0);
      if (gopuramRef.current) tl.to(gopuramRef.current, { y: '44%', ease: 'none', duration: 1 }, 0);
      if (hillNearRef.current) tl.to(hillNearRef.current, { y: '52%', ease: 'none', duration: 1 }, 0);
      if (townRef.current) tl.to(townRef.current, { y: '86%', ease: 'none', duration: 1 }, 0);
    });

    mm.add('(max-width: 767px)', () => {
      const mobileTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.55,
          invalidateOnRefresh: true,
        },
      });
      if (hillFarRef.current) mobileTl.to(hillFarRef.current, { y: '8%', ease: 'none' }, 0);
      if (gopuramRef.current) mobileTl.to(gopuramRef.current, { y: '14%', ease: 'none' }, 0);
      if (townRef.current) mobileTl.to(townRef.current, { y: '24%', ease: 'none' }, 0);
    });

    return () => mm.revert();
  }, [prefersReducedMotion, embeddedInIntro, totalLetters]);

  useEffect(() => {
    if (!introComplete) return;
    const raf = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(raf);
  }, [introComplete]);

  // Multi-layer depth fly-through transforms for Scene 7 (0.78->0.95); settles exactly at translate(0) scale(1) at Scene 8!
  const inv = Math.max(0, Math.min(1, 1 - flyProgress));
  const starFlyStyle: React.CSSProperties | undefined =
    embeddedInIntro && inv > 0.001
      ? { transform: `scale(${(1 + inv * 0.55).toFixed(3)}) translateY(${(-inv * 72).toFixed(1)}px)`, transformOrigin: '50% 45%' }
      : undefined;
  const sunFlyStyle: React.CSSProperties | undefined =
    embeddedInIntro && inv > 0.001
      ? { transform: `scale(${(0.56 + flyProgress * 0.44).toFixed(3)}) translateY(${(inv * 78).toFixed(1)}px)` }
      : undefined;
  const farHillFlyStyle: React.CSSProperties | undefined =
    embeddedInIntro && inv > 0.001
      ? { transform: `translateY(${(inv * 62).toFixed(1)}px) scale(${(1 + inv * 0.16).toFixed(3)})`, transformOrigin: '50% 100%' }
      : undefined;
  const midHillFlyStyle: React.CSSProperties | undefined =
    embeddedInIntro && inv > 0.001
      ? { transform: `translateY(${(inv * 98).toFixed(1)}px) scale(${(1 + inv * 0.24).toFixed(3)})`, transformOrigin: '50% 100%' }
      : undefined;
  const nearHillFlyStyle: React.CSSProperties | undefined =
    embeddedInIntro && inv > 0.001
      ? { transform: `translateY(${(inv * 136).toFixed(1)}px)` }
      : undefined;
  const gopuramFlyStyle: React.CSSProperties | undefined =
    embeddedInIntro && inv > 0.001
      ? { transform: `translateY(${(inv * 124).toFixed(1)}px) scale(${(0.84 + flyProgress * 0.16).toFixed(3)})`, transformOrigin: '50% 100%' }
      : undefined;
  const townFlyStyle: React.CSSProperties | undefined =
    embeddedInIntro && inv > 0.001
      ? { transform: `translateY(${(inv * 172).toFixed(1)}px)` }
      : undefined;
  const copyFlyStyle: React.CSSProperties | undefined = embeddedInIntro
    ? {
        opacity: nameOpacity,
        transform: nameOpacity < 0.999 ? `scale(${(0.92 + nameOpacity * 0.08).toFixed(3)}) translateY(${((1 - nameOpacity) * 16).toFixed(1)}px)` : undefined,
      }
    : undefined;

  let runningIndex = 0;

  return (
    <section
      ref={sectionRef}
      id="chapter-launchpad"
      data-chapter-id="launchpad"
      data-chapter-index={0}
      aria-labelledby="heading-launchpad"
      className={`band-launchpad relative w-full ${
        embeddedInIntro ? 'h-full' : 'min-h-[100svh] md:h-[100vh] md:min-h-[800px]'
      } flex flex-col justify-between overflow-hidden pt-14`}
    >
      <div
        ref={spaceFadeRef}
        className="pointer-events-none absolute inset-0 bg-[#100D0B] opacity-0 z-[1]"
        aria-hidden="true"
      />

      {/* Starfield */}
      <div
        ref={starsScrollRef}
        className="pointer-events-none absolute inset-x-0 top-14 h-[52%] z-[2] will-change-transform"
        style={starFlyStyle}
        aria-hidden="true"
      >
        <PosterStarSkySvg />
      </div>

      {/* Exact-diameter sun disc: 520px desktop, 320px mobile, 24 rays, centered behind name */}
      <div
        ref={sunScrollRef}
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[84px] md:top-[80px] z-[3] will-change-transform"
        style={sunFlyStyle}
        aria-hidden="true"
      >
        <BrightSunDiscSvg className="w-[320px] h-[320px] md:w-[520px] md:h-[520px]" />
      </div>

      {/* Realistic crossing satellite */}
      <div ref={satelliteScrollRef} className="pointer-events-none absolute top-[14%] left-0 z-[4]" aria-hidden="true">
        <div className={prefersReducedMotion ? 'translate-x-[14vw]' : 'poster-satellite-flight'}>
          <RealisticSatelliteSvg className="w-12 h-7 sm:w-16 sm:h-9" />
        </div>
      </div>

      {/* Hero text block: label strictly >= 24px below the 56px top nav on BOTH 1280x800 and 375px */}
      <div
        className="relative z-20 flex flex-col items-center text-center pt-7 md:pt-[26px] px-5 sm:px-8 will-change-transform"
        style={copyFlyStyle}
      >
        <motion.p
          data-hero-eyebrow
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          className="poster-body text-[14px] font-bold tracking-[0.16em] uppercase text-[#EFE6D2] mb-2 md:mb-1.5 m-0"
          style={{
            WebkitTextStroke: '0.5px rgba(21,17,15,0.65)',
            textShadow: '0 2px 10px rgba(21,17,15,0.98), 0 0 16px rgba(21,17,15,0.9), 0 1px 0 rgba(21,17,15,1)',
          }}
        >
          TIRUPATI · ISRO RESEARCH INTERN
        </motion.p>

        {/* Two centered lines: scales cleanly down on short 800px desktop heights so label & button have breathing room */}
        <h1
          id="heading-launchpad"
          aria-label={hero.heading}
          className="poster-display text-[clamp(56px,min(17vw,17.2vh),160px)] leading-[0.9] m-0 flex flex-col items-center isolate"
        >
          {words.map((word) => (
            <span key={word} className="block whitespace-nowrap" aria-hidden="true">
              {word.split('').map((char, charIdx) => {
                const idx = runningIndex;
                runningIndex += 1;
                return (
                  <span
                    key={`${word}-${charIdx}`}
                    ref={(el) => {
                      letterOuterRefs.current[idx] = el;
                    }}
                    className="inline-block will-change-transform"
                  >
                    <span className="inline-block">
                      <span className="hero-misprint-letter" data-char={char}>
                        {char}
                      </span>
                    </span>
                  </span>
                );
              })}
            </span>
          ))}
        </h1>

        <div ref={copyFadeRef} className="mt-3 md:mt-2 flex flex-col items-center gap-4 md:gap-2.5 w-full max-w-2xl">
          {/* One unboxed line: 28px desktop, 18px mobile */}
          <p
            data-hero-tagline
            className="poster-body text-[18px] md:text-[28px] leading-[1.22] font-semibold text-[#EFE6D2] m-0"
            style={{
              textShadow:
                '0 2px 12px rgba(21,17,15,0.95), 0 0 22px rgba(21,17,15,0.85), 0 1px 0 rgba(21,17,15,0.95)',
            }}
          >
            {hero.tagline}
          </p>

          {/* Primary button: 60px tall, 18px text, full-width on 375px */}
          <button
            type="button"
            data-hero-cta
            data-cursor="projects"
            onClick={() => onJumpToChapter(hero.primaryCta.targetId)}
            className="poster-btn-primary w-full sm:w-auto leading-none"
            style={{ height: '60px', fontSize: '18px', paddingLeft: '2.25rem', paddingRight: '2.25rem' }}
          >
            SEE MY PROJECTS
          </button>
        </div>
      </div>

      {/* Bottom 35% of screen (280px at 800px height): 3 rounded hills + ~220px gopuram + varied rooftops */}
      <div
        data-hero-landscape
        className="relative w-full h-[418px] sm:h-[320px] md:h-[280px] mt-auto shrink-0 z-10 pointer-events-none"
      >
        {/* Layer 1: Far rounded rocky domes */}
        <div ref={hillFarRef} className="absolute inset-x-0 bottom-0 h-[100%] will-change-transform" style={farHillFlyStyle} aria-hidden="true">
          <FarTirumalaHillsSvg />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[48%] h-[20%] overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="w-full h-full poster-mist-a">
            <MistBandSvg gradId="mistFar" opacity={0.16} />
          </div>
        </div>

        {/* Layer 2: Mid rounded rocky hills */}
        <div ref={hillMidRef} className="absolute inset-x-0 bottom-0 h-[84%] will-change-transform" style={midHillFlyStyle} aria-hidden="true">
          <MidTirumalaHillsSvg />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[40%] h-[18%] overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="w-full h-full poster-mist-b">
            <MistBandSvg gradId="mistMid" opacity={0.12} />
          </div>
        </div>

        {/* Layer 3: Front rocky ridge */}
        <div ref={hillNearRef} className="absolute inset-x-0 bottom-0 h-[66%] will-change-transform z-[11]" style={nearHillFlyStyle} aria-hidden="true">
          <NearTirumalaHillsSvg />
        </div>

        {/* Full Temple Gopuram (~220px tall on desktop) standing on the front ridge, fully visible down to its base */}
        <div
          ref={gopuramRef}
          data-hero-gopuram
          className="absolute left-1/2 -translate-x-1/2 bottom-[118px] md:bottom-[86px] will-change-transform z-[15]"
          style={gopuramFlyStyle}
          aria-hidden="true"
        >
          <TempleGopuramSvg className="w-[215px] h-[200px] md:w-[236px] md:h-[220px]" />
        </div>

        {/* Varied South Indian town rooftops with lit windows sitting cleanly above the 52px bottom progress line */}
        <div
          ref={townRef}
          className="absolute inset-x-0 bottom-[44px] h-[108px] md:bottom-[44px] md:h-[76px] will-change-transform z-[14]"
          style={townFlyStyle}
          aria-hidden="true"
        >
          <TownRooftopsSvg />
        </div>

        {/* Solid dark earth strip behind bottom satellite progress line */}
        <div className="absolute inset-x-0 bottom-0 h-[44px] bg-[#0E0B0A] z-[13]" aria-hidden="true" />
      </div>
    </section>
  );
}
