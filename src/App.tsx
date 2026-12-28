import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SITE_CONTENT, type ChapterMeta } from './content';
import { ChapterShell } from './components/ChapterShell';
import { CustomCursor } from './components/CustomCursor';
import { IntroAudioEngine } from './components/introAudio';
import { InternshipsSection } from './components/InternshipsSection';
import { LaunchpadHero } from './components/LaunchpadHero';
import { SatelliteProgress } from './components/SatelliteProgress';
import { ScrollKatanaIntro } from './components/ScrollKatanaIntro';
import { useMobileComicPopIn } from './components/useMobileComicPopIn';

const FirstSignalSection = lazy(() =>
  import('./components/FirstSignalSection').then((m) => ({
    default: m.FirstSignalSection,
  })),
);
const ProjectsSection = lazy(() =>
  import('./components/ProjectsSection').then((m) => ({
    default: m.ProjectsSection,
  })),
);
const OrbitSection = lazy(() =>
  import('./components/OrbitSection').then((m) => ({ default: m.OrbitSection })),
);
const PayloadSection = lazy(() =>
  import('./components/PayloadSection').then((m) => ({
    default: m.PayloadSection,
  })),
);
const OffDutySection = lazy(() =>
  import('./components/OffDutySection').then((m) => ({
    default: m.OffDutySection,
  })),
);
const GroundStationSection = lazy(() =>
  import('./components/GroundStationSection').then((m) => ({
    default: m.GroundStationSection,
  })),
);

gsap.registerPlugin(ScrollTrigger);

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return reduced;
}

function SectionFallback({
  chapter,
  index,
}: {
  chapter: ChapterMeta;
  index: number;
}) {
  return (
    <section
      id={`chapter-${chapter.id}`}
      data-chapter-id={chapter.id}
      data-chapter-index={index}
      aria-label={`Loading ${chapter.title}`}
      className={`band-${chapter.id} min-h-[70vh] w-full flex items-center justify-center px-6 py-20`}
    >
      <p className="poster-eyebrow text-[#EFE6D2]/60 m-0">
        Loading {chapter.title}…
      </p>
    </section>
  );
}

export function App() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [soundChoice, setSoundChoice] = useState<'pending' | 'sound' | 'silent'>(() =>
    prefersReducedMotion ? 'silent' : 'pending',
  );
  const [isMuted, setIsMuted] = useState(true);

  useMobileComicPopIn(prefersReducedMotion);

  const mainRef = useRef<HTMLElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const markerRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const skipIntroRef = useRef<(() => void) | null>(null);
  const audioRef = useRef<IntroAudioEngine | null>(null);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const engine = new IntroAudioEngine();
    audioRef.current = engine;

    const onVisibility = () => engine.handleVisibilityChange(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      engine.destroy();
      audioRef.current = null;
    };
  }, [prefersReducedMotion]);

  const handleChooseSound = useCallback((withSound: boolean) => {
    setSoundChoice(withSound ? 'sound' : 'silent');
    setIsMuted(!withSound);
    if (withSound) {
      audioRef.current?.start();
    } else {
      audioRef.current?.setMuted(true);
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setSoundChoice((prev) => (prev === 'pending' ? (isMuted ? 'sound' : 'silent') : prev));
    setIsMuted((prev) => {
      const next = !prev;
      audioRef.current?.setMuted(next);
      return next;
    });
  }, [isMuted]);

  const handleRegisterSkip = useCallback((fn: () => void) => {
    skipIntroRef.current = fn;
  }, []);

  const visibleChapters = SITE_CONTENT.chapters.filter((ch) => {
    if (ch.id === 'off-duty') {
      return SITE_CONTENT.hobbies.some(
        (h) => !h.title.trim().toUpperCase().startsWith('TODO') && h.title.trim().length > 0,
      );
    }
    return true;
  });

  useEffect(() => {
    const markerEl = markerRef.current;
    const fillEl = fillRef.current;

    const updateProgress = (progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));
      if (markerEl) markerEl.style.left = `${clamped * 100}%`;
      if (fillEl) fillEl.style.transform = `scaleX(${clamped})`;
    };

    const updateActiveChapterFromViewport = () => {
      const centerY = window.innerHeight * 0.45;
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('section[data-chapter-id]'),
      );
      if (sections.length === 0) return;

      let chosenId = sections[0].dataset.chapterId ?? 'launchpad';
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= centerY && rect.bottom >= centerY) {
          chosenId = sec.dataset.chapterId ?? chosenId;
          break;
        }
        if (rect.top <= centerY) {
          chosenId = sec.dataset.chapterId ?? chosenId;
        }
      }
      const mappedIndex = visibleChapters.findIndex((c) => c.id === chosenId);
      setActiveIndex(mappedIndex >= 0 ? mappedIndex : 0);
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => updateProgress(self.progress),
        onRefresh: (self) => updateProgress(self.progress),
      });
    }, mainRef);

    updateActiveChapterFromViewport();
    window.addEventListener('scroll', updateActiveChapterFromViewport, { passive: true });
    window.addEventListener('resize', updateActiveChapterFromViewport);

    let refreshTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    if (mainRef.current) resizeObserver.observe(mainRef.current);

    if (!prefersReducedMotion) {
      const lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      lenisRef.current = lenis;

      const handleLenisScroll = () => ScrollTrigger.update();
      lenis.on('scroll', handleLenisScroll);

      const onTick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);

      return () => {
        window.removeEventListener('scroll', updateActiveChapterFromViewport);
        window.removeEventListener('resize', updateActiveChapterFromViewport);
        resizeObserver.disconnect();
        if (refreshTimer) window.clearTimeout(refreshTimer);
        gsap.ticker.remove(onTick);
        lenis.off('scroll', handleLenisScroll);
        lenis.destroy();
        lenisRef.current = null;
        ctx.revert();
      };
    }

    lenisRef.current = null;
    ScrollTrigger.refresh();

    return () => {
      window.removeEventListener('scroll', updateActiveChapterFromViewport);
      window.removeEventListener('resize', updateActiveChapterFromViewport);
      resizeObserver.disconnect();
      if (refreshTimer) window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, [prefersReducedMotion]);

  const handleJumpToChapter = useCallback(
    (chapterId: string) => {
      // Stop intro sound cleanly whenever jumping past the intro
      audioRef.current?.stopAndFade(0.35);

      // Jumping to the Hero jumps PAST the scroll-controlled intro straight to p=1.0
      if (chapterId === 'launchpad' && !prefersReducedMotion && skipIntroRef.current) {
        if (lenisRef.current) lenisRef.current.stop();
        skipIntroRef.current();
        if (lenisRef.current) lenisRef.current.start();
        return;
      }

      const target = document.getElementById(`chapter-${chapterId}`);
      if (!target) return;

      if (lenisRef.current && !prefersReducedMotion) {
        lenisRef.current.scrollTo(target, { offset: 0, duration: 0.9 });
      } else {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }

      const heading = target.querySelector('h1, h2');
      if (heading instanceof HTMLElement) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    },
    [prefersReducedMotion],
  );

  return (
    <MotionConfig reducedMotion="user">
      {/* Desktop-only custom cursor showing an action word over clickable elements */}
      <CustomCursor prefersReducedMotion={prefersReducedMotion} />

      {/* Archival cotton-paper grain across the entire continuous night world */}
      <div className="paper-grain" aria-hidden="true" />

      {/* Keyboard skip link */}
      <a href="#chapter-launchpad" className="skip-link">
        {SITE_CONTENT.skipToContentLabel}
      </a>

      {/* Persistent recruiter top bar: Projects, Resume, Contact always visible & clickable above intro */}
      <header className="fixed top-0 inset-x-0 z-[70] bg-[#15110F] border-b border-[#EFE6D2]/18 px-4 sm:px-8 h-14 flex items-center justify-between gap-3">
        <button
          type="button"
          data-cursor="top"
          onClick={() => handleJumpToChapter('launchpad')}
          className="inline-flex items-center gap-2 bg-transparent border-0 p-0 text-[#EFE6D2] cursor-pointer min-w-0"
        >
          <span className="inline-block w-2 h-2 rounded-full bg-[#F7C843] shrink-0" aria-hidden="true" />
          <span className="poster-display text-lg sm:text-xl leading-none tracking-wide whitespace-nowrap">
            <span className="sm:hidden">{SITE_CONTENT.profile.name.split(' ')[0]}</span>
            <span className="hidden sm:inline">{SITE_CONTENT.profile.name}</span>
          </span>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-2.5 sm:gap-5 shrink-0">
          <button
            type="button"
            data-cursor="projects"
            onClick={() => handleJumpToChapter('satellites')}
            className="bg-transparent border-0 p-0 poster-body text-[14px] sm:text-[15px] font-semibold text-[#EFE6D2] hover:text-[#F7C843] cursor-pointer transition-colors"
          >
            Projects
          </button>
          <a
            href={SITE_CONTENT.profile.resumeUrl}
            download
            data-cursor="resume"
            className="poster-body text-[14px] sm:text-[15px] font-semibold text-[#F7C843] hover:text-[#E8862E] no-underline transition-colors"
          >
            Resume
          </a>
          <button
            type="button"
            data-cursor="contact"
            onClick={() => handleJumpToChapter('ground-station')}
            className="border border-[#E8862E] bg-[#E8862E]/15 hover:bg-[#E8862E] hover:text-[#15110F] text-[#EFE6D2] px-2.5 sm:px-3.5 py-1 poster-body text-[14px] font-semibold cursor-pointer transition-colors"
          >
            Contact
          </button>
          {!prefersReducedMotion && (
            <button
              type="button"
              data-sound-toggle
              aria-label={isMuted ? 'Unmute intro sound' : 'Mute intro sound'}
              aria-pressed={!isMuted}
              title={isMuted ? 'Sound off' : 'Sound on'}
              onClick={handleToggleMute}
              className="inline-flex items-center justify-center w-8 h-8 border border-[#EFE6D2]/32 hover:border-[#F7C843] bg-[#15110F] text-[#EFE6D2] hover:text-[#F7C843] cursor-pointer transition-colors shrink-0"
            >
              {isMuted ? (
                <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4" aria-hidden="true">
                  <path d="M11 5L6 9H3v6h3l5 4V5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M22 9l-6 6M16 9l6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-[#F7C843]" aria-hidden="true">
                  <path d="M11 5L6 9H3v6h3l5 4V5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9.5 9.5 0 0 1 0 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </button>
          )}
        </nav>
      </header>

      {/* Slim satellite progress line along the bottom edge */}
      <SatelliteProgress
        chapters={visibleChapters}
        activeIndex={activeIndex}
        navLabel={SITE_CONTENT.progressNavLabel}
        markerRef={markerRef}
        fillRef={fillRef}
        onJumpToChapter={handleJumpToChapter}
      />

      {/* One continuous warm near-black night world */}
      <main ref={mainRef} id="main-content" className="world-canvas relative w-full">
        {visibleChapters.map((chapter, index) => {
          if (chapter.id === 'launchpad') {
            return (
              <div key={chapter.id}>
                <ScrollKatanaIntro
                  prefersReducedMotion={prefersReducedMotion}
                  audioRef={audioRef}
                  soundChoice={soundChoice}
                  onChooseSound={handleChooseSound}
                  onRegisterSkip={handleRegisterSkip}
                >
                  {(flyProgress, nameOpacity) => (
                    <LaunchpadHero
                      prefersReducedMotion={prefersReducedMotion}
                      introComplete={true}
                      embeddedInIntro={!prefersReducedMotion}
                      flyProgress={flyProgress}
                      nameOpacity={nameOpacity}
                      onJumpToChapter={handleJumpToChapter}
                    />
                  )}
                </ScrollKatanaIntro>
                <InternshipsSection prefersReducedMotion={prefersReducedMotion} />
              </div>
            );
          }

          if (chapter.id === 'first-signal') {
            return (
              <Suspense key={chapter.id} fallback={<SectionFallback chapter={chapter} index={index} />}>
                <FirstSignalSection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'satellites') {
            return (
              <Suspense key={chapter.id} fallback={<SectionFallback chapter={chapter} index={index} />}>
                <ProjectsSection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'orbit') {
            return (
              <Suspense key={chapter.id} fallback={<SectionFallback chapter={chapter} index={index} />}>
                <OrbitSection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'payload') {
            return (
              <Suspense key={chapter.id} fallback={<SectionFallback chapter={chapter} index={index} />}>
                <PayloadSection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'off-duty') {
            return (
              <Suspense key={chapter.id} fallback={<SectionFallback chapter={chapter} index={index} />}>
                <OffDutySection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'ground-station') {
            return (
              <Suspense key={chapter.id} fallback={<SectionFallback chapter={chapter} index={index} />}>
                <GroundStationSection
                  prefersReducedMotion={prefersReducedMotion}
                  onJumpToChapter={handleJumpToChapter}
                />
              </Suspense>
            );
          }

          return (
            <ChapterShell
              key={chapter.id}
              chapter={chapter}
              index={index}
              totalChapters={visibleChapters.length}
              foundationBadge={SITE_CONTENT.foundationBadge}
            />
          );
        })}
      </main>

      <footer className="bg-[#0E0B0A] text-[#EFE6D2] border-t border-[#EFE6D2]/18 px-5 sm:px-10 pt-10 pb-24 text-center">
        <p className="poster-display text-2xl text-[#F7C843] m-0">
          {SITE_CONTENT.footer.credit}
        </p>
        <p className="poster-body text-[15px] text-[#EFE6D2]/78 mt-1.5 mb-0">
          {SITE_CONTENT.footer.locationNote}
        </p>
      </footer>
    </MotionConfig>
  );
}

export default App;
