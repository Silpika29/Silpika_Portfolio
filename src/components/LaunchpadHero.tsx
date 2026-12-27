import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT } from '../content';
import {
  EngravedMoonSvg,
  FarTirumalaHillsSvg,
  ForegroundTreesSvg,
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

/**
 * Deterministic calm outward letter drift as the camera ascends into the stars.
 * No chaotic rotation — dignified typographic parting.
 */
function getDriftVector(index: number, total: number) {
  const centered = index - (total - 1) / 2;
  const spreadX = centered * 28;
  const gentleY = -36 - Math.abs(centered) * 6 - (index % 2) * 14;
  return { x: spreadX, y: gentleY };
}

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

  // Separate refs by transform concern (ScrollTrigger vs pointer parallax)
  const sectionRef = useRef<HTMLElement | null>(null);
  const spaceFadeRef = useRef<HTMLDivElement | null>(null);
  const starsScrollRef = useRef<HTMLDivElement | null>(null);
  const starsMouseRef = useRef<HTMLDivElement | null>(null);
  const moonScrollRef = useRef<HTMLDivElement | null>(null);
  const moonMouseRef = useRef<HTMLDivElement | null>(null);
  const satelliteScrollRef = useRef<HTMLDivElement | null>(null);
  const copyFadeRef = useRef<HTMLDivElement | null>(null);
  const noteFadeRef = useRef<HTMLDivElement | null>(null);
  const hillFarRef = useRef<HTMLDivElement | null>(null);
  const hillMidRef = useRef<HTMLDivElement | null>(null);
  const gopuramRef = useRef<HTMLDivElement | null>(null);
  const hillNearRef = useRef<HTMLDivElement | null>(null);
  const townRef = useRef<HTMLDivElement | null>(null);
  const treesRef = useRef<HTMLDivElement | null>(null);
  const letterOuterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // Quiet, restrained pointer parallax for moon & stars (desktop fine pointers only)
  useEffect(() => {
    const section = sectionRef.current;
    const moonEl = moonMouseRef.current;
    const starsEl = starsMouseRef.current;
    if (prefersReducedMotion || !section || !moonEl || !starsEl) return;

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!canHover) return;

    const moonX = gsap.quickTo(moonEl, 'x', { duration: 1.1, ease: 'power2.out' });
    const moonY = gsap.quickTo(moonEl, 'y', { duration: 1.1, ease: 'power2.out' });
    const starsX = gsap.quickTo(starsEl, 'x', { duration: 1.4, ease: 'power2.out' });
    const starsY = gsap.quickTo(starsEl, 'y', { duration: 1.4, ease: 'power2.out' });

    const handleMove = (event: PointerEvent) => {
      const nx = event.clientX / window.innerWidth - 0.5;
      const ny = event.clientY / window.innerHeight - 0.5;
      moonX(nx * -18);
      moonY(ny * -14);
      starsX(nx * 10);
      starsY(ny * 8);
    };

    const handleLeave = () => {
      moonX(0);
      moonY(0);
      starsX(0);
      starsY(0);
    };

    section.addEventListener('pointermove', handleMove, { passive: true });
    section.addEventListener('pointerleave', handleLeave);

    return () => {
      section.removeEventListener('pointermove', handleMove);
      section.removeEventListener('pointerleave', handleLeave);
    };
  }, [prefersReducedMotion]);

  // Slow cinematic scroll parallax: camera rises from town, past hills, into stars
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion) return;

    const mm = gsap.matchMedia();

    // Desktop (>= 768px): pinned slow cinematic ascent
    mm.add('(min-width: 768px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=145%',
          pin: true,
          scrub: 0.9,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // Sky settles softly into deep velvety night
      if (spaceFadeRef.current) {
        tl.to(spaceFadeRef.current, { opacity: 0.88, ease: 'none', duration: 1 }, 0);
      }

      // Moon & stars gently rise slightly as viewer enters orbit
      if (starsScrollRef.current) {
        tl.to(starsScrollRef.current, { y: -34, ease: 'none', duration: 1 }, 0);
      }
      if (moonScrollRef.current) {
        tl.to(moonScrollRef.current, { y: -58, scale: 1.06, ease: 'none', duration: 1 }, 0);
      }
      if (satelliteScrollRef.current) {
        tl.to(satelliteScrollRef.current, { x: 80, y: -24, ease: 'none', duration: 1 }, 0);
      }

      // Name letters drift calmly apart
      letterOuterRefs.current.forEach((el, idx) => {
        if (!el) return;
        const vec = getDriftVector(idx, totalLetters);
        tl.to(
          el,
          {
            x: vec.x,
            y: vec.y,
            opacity: 0,
            ease: 'power1.inOut',
            duration: 0.88,
          },
          0.06,
        );
      });

      if (copyFadeRef.current) {
        tl.to(copyFadeRef.current, { y: -26, opacity: 0, ease: 'power1.in', duration: 0.55 }, 0);
      }
      if (noteFadeRef.current) {
        tl.to(noteFadeRef.current, { opacity: 0, y: -12, ease: 'none', duration: 0.35 }, 0);
      }

      // Camera ascends cleanly past each layer (foreground drops fastest, far ridge slowest)
      if (hillFarRef.current) {
        tl.to(hillFarRef.current, { y: '18%', ease: 'none', duration: 1 }, 0);
      }
      if (hillMidRef.current) {
        tl.to(hillMidRef.current, { y: '34%', ease: 'none', duration: 1 }, 0);
      }
      if (gopuramRef.current) {
        tl.to(gopuramRef.current, { y: '52%', ease: 'none', duration: 1 }, 0);
      }
      if (hillNearRef.current) {
        tl.to(hillNearRef.current, { y: '58%', ease: 'none', duration: 1 }, 0);
      }
      if (townRef.current) {
        tl.to(townRef.current, { y: '86%', ease: 'none', duration: 1 }, 0);
      }
      if (treesRef.current) {
        tl.to(treesRef.current, { y: '108%', ease: 'none', duration: 1 }, 0);
      }
    });

    // Phones (< 768px): NO pinning — gentle slow vertical parallax
    mm.add('(max-width: 767px)', () => {
      const mobileTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });

      if (hillFarRef.current) {
        mobileTl.to(hillFarRef.current, { y: '10%', ease: 'none' }, 0);
      }
      if (gopuramRef.current) {
        mobileTl.to(gopuramRef.current, { y: '22%', ease: 'none' }, 0);
      }
      if (townRef.current) {
        mobileTl.to(townRef.current, { y: '36%', ease: 'none' }, 0);
      }
      if (treesRef.current) {
        mobileTl.to(treesRef.current, { y: '48%', ease: 'none' }, 0);
      }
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
      className="hero-poster-theme hero-poster-sky relative w-full min-h-[100svh] md:h-[100vh] flex flex-col justify-between overflow-hidden"
    >
      {/* Subtle deep-night vignette fading in on ascent */}
      <div
        ref={spaceFadeRef}
        className="pointer-events-none absolute inset-0 bg-[#0E0F1A] opacity-0 z-[1]"
        aria-hidden="true"
      />

      {/* Fine archival paper grain inside the poster */}
      <div className="poster-grain pointer-events-none absolute inset-0 z-[40]" aria-hidden="true" />

      {/* Whisper-thin museum poster registration border (desktop/tablet) */}
      <div
        className="pointer-events-none hidden sm:block absolute inset-4 md:inset-5 border border-[#EFE6D2]/12 z-[35]"
        aria-hidden="true"
      >
        <span className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t border-l border-[#E8862E]/60" />
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t border-r border-[#E8862E]/60" />
        <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b border-l border-[#E8862E]/60" />
        <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b border-r border-[#E8862E]/60" />
      </div>

      {/* Subtle warm horizon breath rising quietly behind the Tirumala gopuram */}
      <div
        className="pointer-events-none absolute left-1/2 md:left-[56%] -translate-x-1/2 bottom-[14%] w-[64vw] max-w-[680px] h-[34vh] max-h-[300px] z-[2]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 70%, rgba(232,134,46,0.18) 0%, rgba(62,140,132,0.1) 42%, rgba(14,15,26,0) 76%)',
        }}
        aria-hidden="true"
      />

      {/* LAYER 1: Fine starfield + orbital arc */}
      <div
        ref={starsScrollRef}
        className="pointer-events-none absolute inset-x-0 top-0 h-[62%] z-[2]"
        aria-hidden="true"
      >
        <div ref={starsMouseRef} className="w-full h-full will-change-transform">
          <PosterStarSkySvg />
        </div>
      </div>

      {/* Realistic small satellite crossing the sky (ISRO nod) */}
      <div
        ref={satelliteScrollRef}
        className="pointer-events-none absolute top-[18%] sm:top-[20%] left-0 z-[4] will-change-transform"
        aria-hidden="true"
      >
        <div className={prefersReducedMotion ? 'translate-x-[18vw] opacity-90' : 'poster-satellite-flight'}>
          <RealisticSatelliteSvg className="w-12 h-7 sm:w-16 sm:h-9 md:w-18 md:h-10" />
        </div>
      </div>

      {/* Large copperplate-engraved moon */}
      <div
        ref={moonScrollRef}
        className="pointer-events-none absolute top-10 right-2 opacity-75 sm:opacity-100 sm:top-10 sm:right-12 md:top-10 md:right-[10%] z-[3]"
        aria-hidden="true"
      >
        <div ref={moonMouseRef} className="will-change-transform">
          <EngravedMoonSvg className="w-28 h-28 sm:w-44 sm:h-44 md:w-56 md:h-56 lg:w-64 lg:h-64" />
        </div>
      </div>

      {/* TYPOGRAPHY: Name very large in the sky, one short line below, lots of space */}
      <div className="relative z-20 flex flex-col items-start sm:items-center text-left sm:text-center pt-24 sm:pt-24 md:pt-[11vh] pl-6 pr-12 sm:px-12 md:px-16">
        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="poster-body text-[11px] sm:text-xs tracking-[0.28em] uppercase text-[#E8862E] mb-4 sm:mb-5 m-0"
        >
          {profile.location} · ISRO Research Intern
        </motion.p>

        {/* Huge sculptural heading in Rozha One — fits 375px cleanly with zero overflow */}
        <h1
          id="heading-launchpad"
          aria-label={hero.heading}
          className="poster-display text-[clamp(2.8rem,10.5vw,6.8rem)] leading-[0.98] tracking-[-0.01em] text-[#EFE6D2] max-w-5xl m-0 flex flex-wrap justify-start sm:justify-center gap-x-[0.22em] gap-y-0.5"
          style={{
            textShadow: '0 8px 32px rgba(14, 15, 26, 0.55)',
          }}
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
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                      animate={
                        introComplete
                          ? { opacity: 1, y: 0 }
                          : { opacity: 0, y: 18 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              duration: 0.8,
                              ease: [0.22, 1, 0.36, 1],
                              delay: 0.1 + idx * 0.032,
                            }
                      }
                    >
                      {char}
                    </motion.span>
                  </span>
                );
              })}
            </span>
          ))}
        </h1>

        {/* Single calm line below + understated poster actions */}
        <div ref={copyFadeRef} className="mt-5 sm:mt-6 flex flex-col items-start sm:items-center will-change-transform">
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.75, delay: 0.42 }}
            className="poster-body text-[15px] sm:text-lg font-light tracking-[0.02em] text-[#EFE6D2]/88 max-w-md m-0"
          >
            {hero.tagline}
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.75, delay: 0.56 }}
            className="mt-6 sm:mt-7 flex flex-wrap items-center gap-3.5"
          >
            <button
              type="button"
              onClick={() => onJumpToChapter(hero.primaryCta.targetId)}
              className="poster-btn-primary poster-body text-xs sm:text-[13px] tracking-[0.14em] uppercase px-5 py-2.5 cursor-pointer"
            >
              {hero.primaryCta.label}
            </button>
            <button
              type="button"
              onClick={() => onJumpToChapter(hero.secondaryCta.targetId)}
              className="poster-btn-secondary poster-body text-xs sm:text-[13px] tracking-[0.14em] uppercase px-5 py-2.5 cursor-pointer"
            >
              {hero.secondaryCta.label}
            </button>
          </motion.div>
        </div>

        {/* Tiny Caveat note & hairline scroll cue */}
        <div
          ref={noteFadeRef}
          className="mt-6 sm:mt-7 flex items-center gap-2.5 self-start sm:self-center will-change-transform"
        >
          <span className="poster-note text-lg sm:text-xl text-[#EFE6D2]/72">
            scroll to ascend
          </span>
          <span
            className="poster-cue inline-block w-px h-7 bg-gradient-to-b from-[#E8862E] to-transparent"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* LAYERED TIRUMALA NIGHT LANDSCAPE (back → front) */}
      <div className="relative w-full h-[250px] sm:h-[300px] md:h-[340px] lg:h-[390px] mt-auto shrink-0 z-10 pointer-events-none">
        {/* Layer 2a: Far hatched Tirumala hills (1 & 2) */}
        <div
          ref={hillFarRef}
          className="absolute inset-x-0 bottom-0 h-[100%] will-change-transform"
          aria-hidden="true"
        >
          <FarTirumalaHillsSvg />
        </div>

        {/* Drifting mist band between far & mid ridges */}
        <div className="absolute inset-x-[-6%] bottom-[38%] h-[28%] overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="w-full h-full poster-mist-a">
            <MistBandSvg gradId="mistFar" opacity={0.2} />
          </div>
        </div>

        {/* Layer 2b: Mid hatched Tirumala hills (3, 4, 5) + footpath lamps */}
        <div
          ref={hillMidRef}
          className="absolute inset-x-0 bottom-0 h-[82%] will-change-transform"
          aria-hidden="true"
        >
          <MidTirumalaHillsSvg />
        </div>

        {/* Layer 3: Dravidian temple gopuram silhouette with warm saffron lamp light */}
        <div
          ref={gopuramRef}
          className="absolute left-1/2 -translate-x-1/2 md:left-[56%] bottom-[29%] sm:bottom-[31%] will-change-transform z-[11]"
          aria-hidden="true"
        >
          <TempleGopuramSvg className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 lg:w-48 lg:h-48" />
        </div>

        {/* Drifting mist curling gently around the temple base */}
        <div className="absolute inset-x-[-6%] bottom-[24%] h-[22%] overflow-hidden pointer-events-none z-[12]" aria-hidden="true">
          <div className="w-full h-full poster-mist-b">
            <MistBandSvg gradId="mistMid" opacity={0.14} />
          </div>
        </div>

        {/* Layer 2c: Near foothills (6 & 7) */}
        <div
          ref={hillNearRef}
          className="absolute inset-x-0 bottom-0 h-[58%] will-change-transform z-[13]"
          aria-hidden="true"
        >
          <NearTirumalaHillsSvg />
        </div>

        {/* Layer 4: Tirupati town rooftops with small lit windows */}
        <div
          ref={townRef}
          className="absolute inset-x-0 bottom-0 h-[34%] sm:h-[36%] will-change-transform z-[14]"
          aria-hidden="true"
        >
          <TownRooftopsSvg />
        </div>

        {/* Mist curl softly crossing the sleeping town */}
        <div className="absolute inset-x-[-6%] bottom-[12%] h-[16%] overflow-hidden pointer-events-none z-[15]" aria-hidden="true">
          <div className="w-full h-full poster-mist-a" style={{ animationDelay: '6s' }}>
            <MistBandSvg gradId="mistTown" opacity={0.09} />
          </div>
        </div>

        {/* Layer 5: Foreground coconut palms & banyan/neem trees framing both corners */}
        <div
          ref={treesRef}
          className="absolute inset-x-0 bottom-0 h-[76%] will-change-transform z-[16]"
          aria-hidden="true"
        >
          <ForegroundTreesSvg />
        </div>
      </div>
    </section>
  );
}
