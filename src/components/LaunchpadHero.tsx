import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT } from '../content';
import {
  BrightSunDiscSvg,
  FarTirumalaHillsSvg,
  ForegroundTreesSvg,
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
  return {
    x: centered * 28,
    y: -36 - Math.abs(centered) * 6 - (index % 2) * 12,
  };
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

  const sectionRef = useRef<HTMLElement | null>(null);
  const spaceFadeRef = useRef<HTMLDivElement | null>(null);
  const starsScrollRef = useRef<HTMLDivElement | null>(null);
  const sunScrollRef = useRef<HTMLDivElement | null>(null);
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

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=130%',
          pin: true,
          scrub: 0.85,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      if (spaceFadeRef.current) tl.to(spaceFadeRef.current, { opacity: 0.82, ease: 'none', duration: 1 }, 0);
      if (starsScrollRef.current) tl.to(starsScrollRef.current, { y: -32, ease: 'none', duration: 1 }, 0);
      if (sunScrollRef.current) tl.to(sunScrollRef.current, { y: -56, scale: 1.06, ease: 'none', duration: 1 }, 0);
      if (satelliteScrollRef.current) tl.to(satelliteScrollRef.current, { x: 88, y: -24, ease: 'none', duration: 1 }, 0);

      letterOuterRefs.current.forEach((el, idx) => {
        if (!el) return;
        const vec = getDriftVector(idx, totalLetters);
        tl.to(el, { x: vec.x, y: vec.y, opacity: 0, ease: 'power1.inOut', duration: 0.86 }, 0.06);
      });

      if (copyFadeRef.current) tl.to(copyFadeRef.current, { y: -24, opacity: 0, ease: 'power1.in', duration: 0.55 }, 0);
      if (noteFadeRef.current) tl.to(noteFadeRef.current, { opacity: 0, y: -10, ease: 'none', duration: 0.35 }, 0);
      if (hillFarRef.current) tl.to(hillFarRef.current, { y: '18%', ease: 'none', duration: 1 }, 0);
      if (hillMidRef.current) tl.to(hillMidRef.current, { y: '34%', ease: 'none', duration: 1 }, 0);
      if (gopuramRef.current) tl.to(gopuramRef.current, { y: '48%', ease: 'none', duration: 1 }, 0);
      if (hillNearRef.current) tl.to(hillNearRef.current, { y: '56%', ease: 'none', duration: 1 }, 0);
      if (townRef.current) tl.to(townRef.current, { y: '86%', ease: 'none', duration: 1 }, 0);
      if (treesRef.current) tl.to(treesRef.current, { y: '108%', ease: 'none', duration: 1 }, 0);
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
      if (hillFarRef.current) mobileTl.to(hillFarRef.current, { y: '10%', ease: 'none' }, 0);
      if (gopuramRef.current) mobileTl.to(gopuramRef.current, { y: '20%', ease: 'none' }, 0);
      if (townRef.current) mobileTl.to(townRef.current, { y: '34%', ease: 'none' }, 0);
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
      className="band-launchpad relative w-full min-h-[100svh] md:h-[100vh] flex flex-col justify-between overflow-hidden pb-12"
    >
      <div
        ref={spaceFadeRef}
        className="pointer-events-none absolute inset-0 bg-[#100D0B] opacity-0 z-[1]"
        aria-hidden="true"
      />

      {/* Quiet hairline poster border */}
      <div
        className="pointer-events-none hidden sm:block absolute inset-4 bottom-16 border border-[#EFE6D2]/16 z-[35]"
        aria-hidden="true"
      >
        <span className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-[#F7C843]" />
        <span className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-[#E0452F]" />
        <span className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-[#E0452F]" />
        <span className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-[#F7C843]" />
      </div>

      {/* Starfield */}
      <div ref={starsScrollRef} className="pointer-events-none absolute inset-x-0 top-0 h-[58%] z-[2]" aria-hidden="true">
        <PosterStarSkySvg />
      </div>

      {/* Large bright saffron-to-yellow sun behind name */}
      <div
        ref={sunScrollRef}
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[7%] sm:top-[2%] md:top-[1%] z-[3]"
        aria-hidden="true"
      >
        <BrightSunDiscSvg className="w-[290px] h-[290px] sm:w-[400px] sm:h-[400px] md:w-[470px] md:h-[470px] lg:w-[520px] lg:h-[520px]" />
      </div>

      {/* Realistic crossing satellite */}
      <div ref={satelliteScrollRef} className="pointer-events-none absolute top-[14%] left-0 z-[4]" aria-hidden="true">
        <div className={prefersReducedMotion ? 'translate-x-[14vw]' : 'poster-satellite-flight'}>
          <RealisticSatelliteSvg className="w-12 h-7 sm:w-16 sm:h-9" />
        </div>
      </div>

      {/* TYPOGRAPHY: Name huge over the bright sun */}
      <div className="relative z-20 flex flex-col items-center text-center pt-16 sm:pt-[9vh] md:pt-[8vh] px-5 sm:px-10">
        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: 0.6 }}
          className="poster-eyebrow mb-2.5 px-3 py-0.5 bg-[#15110F]/72 border border-[#F7C843]/50 text-[#F7C843] m-0"
        >
          {hero.altitudeMarker} · {profile.location.split(',')[0]}
        </motion.p>

        <h1
          id="heading-launchpad"
          aria-label={hero.heading}
          className="poster-display text-[clamp(2.9rem,10.2vw,6.8rem)] leading-[0.95] max-w-5xl m-0 flex flex-wrap justify-center gap-x-[0.22em] gap-y-0.5 isolate"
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
                      animate={introComplete ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.68, ease: [0.22, 1, 0.36, 1], delay: 0.08 + idx * 0.028 }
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

        <div ref={copyFadeRef} className="mt-3 sm:mt-4 flex flex-col items-center">
          <p className="poster-body text-[17px] sm:text-lg font-medium text-[#EFE6D2] bg-[#15110F]/78 border border-[#EFE6D2]/18 px-4 py-1.5 max-w-lg m-0">
            {hero.tagline}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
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
          </div>
        </div>

        <div ref={noteFadeRef} className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <TornPaperSlip className="-rotate-1">{hero.scrollNote}</TornPaperSlip>
        </div>
      </div>

      {/* SOLID ROCKY SEVEN HILLS + GRAND 3x GOPURAM + VISIBLE TOWN ROOFTOPS */}
      <div className="relative w-full h-[270px] sm:h-[320px] md:h-[330px] lg:h-[380px] mt-auto shrink-0 z-10 pointer-events-none">
        <div ref={hillFarRef} className="absolute inset-x-0 bottom-0 h-[100%] will-change-transform" aria-hidden="true">
          <FarTirumalaHillsSvg />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[38%] h-[26%] overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="w-full h-full poster-mist-a">
            <MistBandSvg gradId="mistFar" opacity={0.18} />
          </div>
        </div>

        <div ref={hillMidRef} className="absolute inset-x-0 bottom-0 h-[82%] will-change-transform" aria-hidden="true">
          <MidTirumalaHillsSvg />
        </div>

        {/* GRAND 3x BIGGER Temple Gopuram radiating warm saffron/yellow/red light */}
        <div
          ref={gopuramRef}
          className="absolute left-1/2 -translate-x-1/2 md:left-[56%] bottom-[16%] sm:bottom-[15%] will-change-transform z-[11]"
          aria-hidden="true"
        >
          <TempleGopuramSvg className="w-[185px] h-[176px] sm:w-[240px] sm:h-[228px] md:w-[280px] md:h-[266px] lg:w-[320px] lg:h-[304px]" />
        </div>

        <div className="absolute inset-x-[-6%] bottom-[24%] h-[20%] overflow-hidden pointer-events-none z-[12]" aria-hidden="true">
          <div className="w-full h-full poster-mist-b">
            <MistBandSvg gradId="mistMid" opacity={0.13} />
          </div>
        </div>

        <div ref={hillNearRef} className="absolute inset-x-0 bottom-0 h-[56%] will-change-transform z-[13]" aria-hidden="true">
          <NearTirumalaHillsSvg />
        </div>

        {/* Clearly visible Tirupati town rooftops */}
        <div ref={townRef} className="absolute inset-x-0 bottom-0 h-[36%] sm:h-[38%] will-change-transform z-[14]" aria-hidden="true">
          <TownRooftopsSvg />
        </div>

        <div ref={treesRef} className="absolute inset-x-0 bottom-0 h-[66%] will-change-transform z-[15]" aria-hidden="true">
          <ForegroundTreesSvg />
        </div>
      </div>

      {/* Seamless gradient fade into First signal */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#100D0B] z-[25]"
        aria-hidden="true"
      />
    </section>
  );
}
