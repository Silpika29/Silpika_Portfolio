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
  onJumpToChapter: (chapterId: string) => void;
}

function getDriftVector(index: number, total: number) {
  const centered = index - (total - 1) / 2;
  return {
    x: centered * 30,
    y: -40 - Math.abs(centered) * 6 - (index % 2) * 12,
  };
}

/**
 * Polished SECTION 1 — HERO ("Seven hills")
 * - Rounded rocky seven hills in 3 layers with hatched shading & dense trees.
 * - Full gopuram visible down to its base, standing right on the front ridge above town.
 * - Varied South Indian town rooftops with terraces, water tanks & coconut palms.
 * - Subtitle with NO box behind it.
 * - Compact 375px layout moving sun, hills & town upward with zero empty void.
 */
export function LaunchpadHero({
  prefersReducedMotion,
  introComplete,
  onJumpToChapter,
}: LaunchpadHeroProps) {
  const { hero, profile } = SITE_CONTENT;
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
    if (!section || prefersReducedMotion) return;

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
      if (sunScrollRef.current) tl.to(sunScrollRef.current, { y: -56, scale: 1.06, ease: 'none', duration: 1 }, 0);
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
  }, [prefersReducedMotion, totalLetters]);

  useEffect(() => {
    if (!introComplete) return;
    const raf = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(raf);
  }, [introComplete]);

  let runningIndex = 0;

  return (
    <section
      ref={sectionRef}
      id="chapter-launchpad"
      data-chapter-id="launchpad"
      data-chapter-index={0}
      aria-labelledby="heading-launchpad"
      className="band-launchpad relative w-full min-h-[100svh] md:h-[100vh] flex flex-col justify-between overflow-hidden pt-14 pb-12"
    >
      <div
        ref={spaceFadeRef}
        className="pointer-events-none absolute inset-0 bg-[#100D0B] opacity-0 z-[1]"
        aria-hidden="true"
      />

      {/* Starfield */}
      <div ref={starsScrollRef} className="pointer-events-none absolute inset-x-0 top-14 h-[50%] z-[2]" aria-hidden="true">
        <PosterStarSkySvg />
      </div>

      {/* Huge bright saffron-to-yellow sun centered behind name (fills mobile gap cleanly) */}
      <div
        ref={sunScrollRef}
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[8%] sm:top-[6%] md:top-[5%] z-[3]"
        aria-hidden="true"
      >
        <BrightSunDiscSvg className="w-[380px] h-[380px] sm:w-[440px] sm:h-[440px] md:w-[520px] md:h-[520px] lg:w-[560px] lg:h-[560px]" />
      </div>

      {/* Realistic crossing satellite */}
      <div ref={satelliteScrollRef} className="pointer-events-none absolute top-[15%] left-0 z-[4]" aria-hidden="true">
        <div className={prefersReducedMotion ? 'translate-x-[14vw]' : 'poster-satellite-flight'}>
          <RealisticSatelliteSvg className="w-12 h-7 sm:w-16 sm:h-9" />
        </div>
      </div>

      {/* 5-second Hero copy: 100px desktop heading + unboxed 20px subtitle + ONE button */}
      <div className="relative z-20 flex flex-col items-center text-center pt-5 sm:pt-[5vh] md:pt-[6.5vh] px-5 sm:px-10">
        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: 0.55 }}
          className="poster-eyebrow mb-2.5 text-[#F7C843] m-0"
          style={{ textShadow: '0 2px 10px rgba(21,17,15,0.9)' }}
        >
          {profile.location.split(',')[0]} · ISRO Research Intern
        </motion.p>

        <h1
          id="heading-launchpad"
          aria-label={hero.heading}
          className="poster-display text-[clamp(3rem,8.4vw,6.25rem)] leading-[0.94] max-w-6xl m-0 flex flex-wrap justify-center gap-x-[0.22em] gap-y-0.5 isolate"
        >
          {words.map((word) => (
            <span key={word} className="inline-block whitespace-nowrap" aria-hidden="true">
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
                    <motion.span
                      className="inline-block"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                      animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.36, ease: [0.22, 1, 0.36, 1], delay: 0.015 + idx * 0.014 }
                      }
                    >
                      <span className="hero-misprint-letter" data-char={char}>
                        {char}
                      </span>
                    </motion.span>
                  </span>
                );
              })}
            </span>
          ))}
        </h1>

        <div ref={copyFadeRef} className="mt-3 sm:mt-4 flex flex-col items-center gap-4">
          {/* Subtitle with NO box behind it — soft dark shadow for crisp legibility over the bright sun */}
          <p
            className="poster-body text-[18px] sm:text-[20px] leading-[1.4] font-semibold text-[#EFE6D2] max-w-xl m-0"
            style={{
              textShadow:
                '0 2px 12px rgba(21,17,15,0.95), 0 0 24px rgba(21,17,15,0.85), 0 1px 0 rgba(21,17,15,0.95)',
            }}
          >
            {hero.tagline}
          </p>

          <button
            type="button"
            data-cursor="projects"
            onClick={() => onJumpToChapter(hero.primaryCta.targetId)}
            className="poster-btn-primary text-[15px] px-6 py-3"
          >
            {hero.primaryCta.label} →
          </button>
        </div>
      </div>

      {/* ROUNDED ROCKY SEVEN HILLS + FULL GOPURAM ON FRONT RIDGE + VARIED TOWN */}
      <div className="relative w-full h-[465px] sm:h-[340px] md:h-[340px] lg:h-[390px] mt-auto shrink-0 z-10 pointer-events-none">
        {/* Layer 1: Far rounded rocky domes */}
        <div ref={hillFarRef} className="absolute inset-x-0 bottom-0 h-[100%] will-change-transform" aria-hidden="true">
          <FarTirumalaHillsSvg />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[44%] h-[22%] overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="w-full h-full poster-mist-a">
            <MistBandSvg gradId="mistFar" opacity={0.16} />
          </div>
        </div>

        {/* Layer 2: Mid rounded rocky hills */}
        <div ref={hillMidRef} className="absolute inset-x-0 bottom-0 h-[84%] will-change-transform" aria-hidden="true">
          <MidTirumalaHillsSvg />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[38%] h-[18%] overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="w-full h-full poster-mist-b">
            <MistBandSvg gradId="mistMid" opacity={0.12} />
          </div>
        </div>

        {/* Layer 3: Front rocky ridge */}
        <div ref={hillNearRef} className="absolute inset-x-0 bottom-0 h-[66%] will-change-transform z-[11]" aria-hidden="true">
          <NearTirumalaHillsSvg />
        </div>

        {/* FULL Temple Gopuram standing cleanly on top of the front ridge above the town */}
        <div
          ref={gopuramRef}
          className="absolute left-1/2 -translate-x-1/2 md:left-[52%] bottom-[29%] sm:bottom-[34%] md:bottom-[34%] will-change-transform z-[12]"
          aria-hidden="true"
        >
          <TempleGopuramSvg className="w-[186px] h-[173px] sm:w-[215px] sm:h-[200px] md:w-[245px] md:h-[228px] lg:w-[275px] lg:h-[256px]" />
        </div>

        {/* Varied South Indian town rooftops with water tanks, tiled roofs & palms */}
        <div ref={townRef} className="absolute inset-x-0 bottom-0 h-[26%] sm:h-[32%] will-change-transform z-[14]" aria-hidden="true">
          <TownRooftopsSvg />
        </div>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-transparent to-[#100D0B] z-[25]"
        aria-hidden="true"
      />
    </section>
  );
}
