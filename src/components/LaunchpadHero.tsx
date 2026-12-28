import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT } from '../content';
import {
  EngravedMoonSvg,
  FarTirumalaHillsSvg,
  ForegroundTreesSvg,
  HiddenLampDetailsSvg,
  MidTirumalaHillsSvg,
  MistBandSvg,
  NearTirumalaHillsSvg,
  PosterStarSkySvg,
  RealisticSatelliteSvg,
  TempleGopuramSvg,
  TornPaperSlip,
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

  // Separate transform wrappers (ScrollTrigger vs pointer parallax vs lamp mask)
  const sectionRef = useRef<HTMLElement | null>(null);
  const lampLayerRef = useRef<HTMLDivElement | null>(null);
  const lampHaloRef = useRef<HTMLDivElement | null>(null);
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

  // Interactive pointer lamp + slow auto-glide fallback when idle ("if they do nothing, it plays itself")
  useEffect(() => {
    const section = sectionRef.current;
    const lampLayer = lampLayerRef.current;
    const lampHalo = lampHaloRef.current;
    if (!section || !lampLayer || !lampHalo) return;

    const setLampPos = (xPx: number, yPx: number, radiusPx: number) => {
      const xs = `${xPx.toFixed(1)}px`;
      const ys = `${yPx.toFixed(1)}px`;
      const rs = `${radiusPx}px`;
      lampLayer.style.setProperty('--lamp-x', xs);
      lampLayer.style.setProperty('--lamp-y', ys);
      lampLayer.style.setProperty('--lamp-r', rs);
      lampHalo.style.setProperty('--lamp-x', xs);
      lampHalo.style.setProperty('--lamp-y', ys);
      lampHalo.style.setProperty('--lamp-r', `${radiusPx + 38}px`);
    };

    if (prefersReducedMotion) {
      const rect = section.getBoundingClientRect();
      setLampPos(rect.width * 0.5, rect.height * 0.36, 220);
      return;
    }

    let pointerActive = false;
    let targetX = section.clientWidth * 0.5;
    let targetY = section.clientHeight * 0.36;
    let currentX = targetX;
    let currentY = targetY;
    let idleTimeout: number | null = null;
    let rafId = 0;

    const moonEl = moonMouseRef.current;
    const starsEl = starsMouseRef.current;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const moonX = canHover && moonEl ? gsap.quickTo(moonEl, 'x', { duration: 1.1, ease: 'power2.out' }) : null;
    const moonY = canHover && moonEl ? gsap.quickTo(moonEl, 'y', { duration: 1.1, ease: 'power2.out' }) : null;
    const starsX = canHover && starsEl ? gsap.quickTo(starsEl, 'x', { duration: 1.4, ease: 'power2.out' }) : null;
    const starsY = canHover && starsEl ? gsap.quickTo(starsEl, 'y', { duration: 1.4, ease: 'power2.out' }) : null;

    const handleMove = (event: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      pointerActive = true;
      targetX = event.clientX - rect.left;
      targetY = event.clientY - rect.top;

      if (moonX && moonY && starsX && starsY) {
        const nx = event.clientX / window.innerWidth - 0.5;
        const ny = event.clientY / window.innerHeight - 0.5;
        moonX(nx * -16);
        moonY(ny * -12);
        starsX(nx * 10);
        starsY(ny * 8);
      }

      if (idleTimeout) window.clearTimeout(idleTimeout);
      idleTimeout = window.setTimeout(() => {
        pointerActive = false;
      }, 3600);
    };

    const handleLeave = () => {
      pointerActive = false;
      moonX?.(0);
      moonY?.(0);
      starsX?.(0);
      starsY?.(0);
    };

    const startTime = performance.now();
    const tick = (now: number) => {
      const w = section.clientWidth || 1200;
      const h = section.clientHeight || 800;

      if (!pointerActive) {
        const t = (now - startTime) * 0.00042;
        // Graceful lazy figure-eight sweep across star chart, satellite, gopuram & hills
        targetX = w * (0.5 + 0.31 * Math.sin(t));
        targetY = h * (0.44 + 0.2 * Math.sin(t * 2));
      }

      currentX += (targetX - currentX) * 0.1;
      currentY += (targetY - currentY) * 0.1;
      setLampPos(currentX, currentY, w < 640 ? 120 : 185);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    section.addEventListener('pointermove', handleMove, { passive: true });
    section.addEventListener('pointerleave', handleLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (idleTimeout) window.clearTimeout(idleTimeout);
      section.removeEventListener('pointermove', handleMove);
      section.removeEventListener('pointerleave', handleLeave);
    };
  }, [prefersReducedMotion]);

  // GSAP ScrollTrigger: camera rises from town, past seven hills, into stars
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion) return;

    const mm = gsap.matchMedia();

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

      if (spaceFadeRef.current) {
        tl.to(spaceFadeRef.current, { opacity: 0.88, ease: 'none', duration: 1 }, 0);
      }
      if (starsScrollRef.current) {
        tl.to(starsScrollRef.current, { y: -34, ease: 'none', duration: 1 }, 0);
      }
      if (moonScrollRef.current) {
        tl.to(moonScrollRef.current, { y: -48, scale: 1.08, ease: 'none', duration: 1 }, 0);
      }
      if (satelliteScrollRef.current) {
        tl.to(satelliteScrollRef.current, { x: 88, y: -26, ease: 'none', duration: 1 }, 0);
      }

      letterOuterRefs.current.forEach((el, idx) => {
        if (!el) return;
        const vec = getDriftVector(idx, totalLetters);
        tl.to(
          el,
          { x: vec.x, y: vec.y, opacity: 0, ease: 'power1.inOut', duration: 0.88 },
          0.06,
        );
      });

      if (copyFadeRef.current) {
        tl.to(copyFadeRef.current, { y: -26, opacity: 0, ease: 'power1.in', duration: 0.55 }, 0);
      }
      if (noteFadeRef.current) {
        tl.to(noteFadeRef.current, { opacity: 0, y: -12, ease: 'none', duration: 0.35 }, 0);
      }
      if (hillFarRef.current) tl.to(hillFarRef.current, { y: '18%', ease: 'none', duration: 1 }, 0);
      if (hillMidRef.current) tl.to(hillMidRef.current, { y: '34%', ease: 'none', duration: 1 }, 0);
      if (gopuramRef.current) tl.to(gopuramRef.current, { y: '52%', ease: 'none', duration: 1 }, 0);
      if (hillNearRef.current) tl.to(hillNearRef.current, { y: '58%', ease: 'none', duration: 1 }, 0);
      if (townRef.current) tl.to(townRef.current, { y: '86%', ease: 'none', duration: 1 }, 0);
      if (treesRef.current) tl.to(treesRef.current, { y: '108%', ease: 'none', duration: 1 }, 0);
    });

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

      if (hillFarRef.current) mobileTl.to(hillFarRef.current, { y: '10%', ease: 'none' }, 0);
      if (gopuramRef.current) mobileTl.to(gopuramRef.current, { y: '22%', ease: 'none' }, 0);
      if (townRef.current) mobileTl.to(townRef.current, { y: '36%', ease: 'none' }, 0);
      if (treesRef.current) mobileTl.to(treesRef.current, { y: '48%', ease: 'none' }, 0);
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
      className="band-launchpad relative w-full min-h-[100svh] md:h-[100vh] flex flex-col justify-between overflow-hidden"
    >
      {/* Subtle deep-night vignette fading in on ascent into First signal */}
      <div
        ref={spaceFadeRef}
        className="pointer-events-none absolute inset-0 bg-[#090C14] opacity-0 z-[1]"
        aria-hidden="true"
      />

      {/* Quiet hairline poster border with saffron registration corner ticks */}
      <div
        className="pointer-events-none hidden sm:block absolute inset-4 md:inset-5 border border-[#EFE6D2]/12 z-[35]"
        aria-hidden="true"
      >
        <span className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t border-l border-[#E8862E]/65" />
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t border-r border-[#E8862E]/65" />
        <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b border-l border-[#E8862E]/65" />
        <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b border-r border-[#E8862E]/65" />
      </div>

      {/* Warm horizon breath behind the Tirumala temple ridge */}
      <div
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[16%] w-[64vw] max-w-[680px] h-[34vh] max-h-[300px] z-[2]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 70%, rgba(232,134,46,0.18) 0%, rgba(62,140,132,0.1) 44%, rgba(14,15,26,0) 76%)',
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

      {/* BIG CENTERED PRINTED MOON DISC with radiating rays & halftone dots (behind name) */}
      <div
        ref={moonScrollRef}
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[11%] sm:top-[6%] md:top-[5%] z-[3]"
        aria-hidden="true"
      >
        <div ref={moonMouseRef} className="will-change-transform">
          <EngravedMoonSvg className="w-[270px] h-[270px] sm:w-[370px] sm:h-[370px] md:w-[440px] md:h-[440px] lg:w-[490px] lg:h-[490px]" />
        </div>
      </div>

      {/* Realistic small satellite crossing the sky (ISRO nod) */}
      <div
        ref={satelliteScrollRef}
        className="pointer-events-none absolute top-[17%] left-0 z-[4] will-change-transform"
        aria-hidden="true"
      >
        <div className={prefersReducedMotion ? 'translate-x-[16vw] opacity-90' : 'poster-satellite-flight'}>
          <RealisticSatelliteSvg className="w-12 h-7 sm:w-16 sm:h-9" />
        </div>
      </div>

      {/* INTERACTIVE LAMP REVEAL: Hidden engraved details layer masked by spotlight */}
      <div
        ref={lampLayerRef}
        className="hero-lamp-mask pointer-events-none absolute inset-0 z-[18]"
        aria-hidden="true"
      >
        <HiddenLampDetailsSvg />
      </div>

      {/* Soft warm oil-lamp halo tracking spotlight */}
      <div
        ref={lampHaloRef}
        className="hero-lamp-halo pointer-events-none absolute inset-0 z-[19]"
        aria-hidden="true"
      />

      {/* TYPOGRAPHY: Name HUGE, centered over the printed moon disc, one line below, torn paper slip hint */}
      <div className="relative z-20 flex flex-col items-center text-center pt-20 sm:pt-[11vh] md:pt-[9vh] lg:pt-[10vh] pl-5 pr-12 sm:px-12 md:px-16">
        {/* Altitude marker (VISUAL RULES: 0 km) */}
        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="poster-eyebrow mb-2.5 sm:mb-3 m-0"
        >
          {hero.altitudeMarker} · {profile.location}
        </motion.p>

        {/* Huge centered name in Rozha One with risograph misprint offsets */}
        <h1
          id="heading-launchpad"
          aria-label={hero.heading}
          className="poster-display text-[clamp(2.85rem,10.2vw,6.8rem)] leading-[0.95] tracking-[-0.01em] text-[#EFE6D2] max-w-5xl m-0 flex flex-wrap justify-center gap-x-[0.22em] gap-y-0.5 isolate"
          style={{ textShadow: '0 6px 26px rgba(14, 15, 26, 0.72)' }}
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
                              duration: 0.72,
                              ease: [0.22, 1, 0.36, 1],
                              delay: 0.08 + idx * 0.03,
                            }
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

        {/* One calm line below + understated poster actions */}
        <div ref={copyFadeRef} className="mt-3 sm:mt-4 flex flex-col items-center will-change-transform">
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.7, delay: 0.38 }}
            className="poster-body text-[15px] sm:text-lg font-normal text-[#EFE6D2] bg-[#0E0F1A]/55 px-3 py-1 max-w-md m-0"
          >
            {hero.tagline}
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="mt-4 flex flex-wrap items-center justify-center gap-3"
          >
            <button
              type="button"
              data-cursor="projects"
              onClick={() => onJumpToChapter(hero.primaryCta.targetId)}
              className="poster-btn-primary"
            >
              {hero.primaryCta.label}
            </button>
            <button
              type="button"
              data-cursor="contact"
              onClick={() => onJumpToChapter(hero.secondaryCta.targetId)}
              className="poster-btn-secondary"
            >
              {hero.secondaryCta.label}
            </button>
          </motion.div>
        </div>

        {/* Torn cream paper slip note hinting the interactive lamp + scroll cue (paired cleanly on one row) */}
        <div
          ref={noteFadeRef}
          className="mt-4 sm:mt-5 flex flex-row flex-wrap items-center justify-center gap-x-4 gap-y-1.5 will-change-transform"
        >
          <TornPaperSlip className="-rotate-1">
            {hero.lampHint}
          </TornPaperSlip>
          <span className="poster-note text-base sm:text-lg text-[#EFE6D2]/75">
            {hero.scrollNote}
          </span>
        </div>
      </div>

      {/* LAYERED TIRUMALA NIGHT LANDSCAPE (back → front) */}
      <div className="relative w-full h-[225px] sm:h-[265px] md:h-[260px] lg:h-[300px] xl:h-[340px] mt-auto shrink-0 z-10 pointer-events-none">
        <div
          ref={hillFarRef}
          className="absolute inset-x-0 bottom-0 h-[100%] will-change-transform"
          aria-hidden="true"
        >
          <FarTirumalaHillsSvg />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[38%] h-[28%] overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="w-full h-full poster-mist-a">
            <MistBandSvg gradId="mistFar" opacity={0.2} />
          </div>
        </div>

        <div
          ref={hillMidRef}
          className="absolute inset-x-0 bottom-0 h-[82%] will-change-transform"
          aria-hidden="true"
        >
          <MidTirumalaHillsSvg />
        </div>

        <div
          ref={gopuramRef}
          className="absolute left-1/2 -translate-x-1/2 md:left-[56%] bottom-[29%] sm:bottom-[31%] will-change-transform z-[11]"
          aria-hidden="true"
        >
          <TempleGopuramSvg className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 lg:w-48 lg:h-48" />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[24%] h-[22%] overflow-hidden pointer-events-none z-[12]" aria-hidden="true">
          <div className="w-full h-full poster-mist-b">
            <MistBandSvg gradId="mistMid" opacity={0.14} />
          </div>
        </div>

        <div
          ref={hillNearRef}
          className="absolute inset-x-0 bottom-0 h-[58%] will-change-transform z-[13]"
          aria-hidden="true"
        >
          <NearTirumalaHillsSvg />
        </div>

        <div
          ref={townRef}
          className="absolute inset-x-0 bottom-0 h-[34%] sm:h-[36%] will-change-transform z-[14]"
          aria-hidden="true"
        >
          <TownRooftopsSvg />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[12%] h-[16%] overflow-hidden pointer-events-none z-[15]" aria-hidden="true">
          <div className="w-full h-full poster-mist-a" style={{ animationDelay: '6s' }}>
            <MistBandSvg gradId="mistTown" opacity={0.09} />
          </div>
        </div>

        <div
          ref={treesRef}
          className="absolute inset-x-0 bottom-0 h-[76%] will-change-transform z-[16]"
          aria-hidden="true"
        >
          <ForegroundTreesSvg />
        </div>
      </div>

      {/* Soft continuous gradient seam melting Hero cleanly into First signal */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-[#090C14] z-[25]"
        aria-hidden="true"
      />
    </section>
  );
}
