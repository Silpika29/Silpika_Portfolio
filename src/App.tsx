import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SITE_CONTENT, type ChapterMeta } from './content';
import { ChapterShell } from './components/ChapterShell';
import { CustomCursor } from './components/CustomCursor';
import { IntroCountdown } from './components/IntroCountdown';
import { LaunchpadHero } from './components/LaunchpadHero';
import { SatelliteProgress } from './components/SatelliteProgress';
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
  const [introComplete, setIntroComplete] = useState(false);

  useMobileComicPopIn(prefersReducedMotion);

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
  }, []);

  const mainRef = useRef<HTMLElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const markerRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);

  const activeChapter = SITE_CONTENT.chapters[activeIndex] ?? SITE_CONTENT.chapters[0];

  useEffect(() => {
    const markerEl = markerRef.current;
    const fillEl = fillRef.current;

    const updateProgress = (progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));
      if (markerEl) markerEl.style.bottom = `${clamped * 100}%`;
      if (fillEl) fillEl.style.transform = `scaleY(${clamped})`;
    };

    const updateActiveChapterFromViewport = () => {
      const centerY = window.innerHeight * 0.45;
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('section[data-chapter-index]'),
      );
      if (sections.length === 0) return;

      let chosen = 0;
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= centerY && rect.bottom >= centerY) {
          chosen = Number(sec.dataset.chapterIndex ?? '0');
          break;
        }
        if (rect.top <= centerY) {
          chosen = Number(sec.dataset.chapterIndex ?? '0');
        }
      }
      setActiveIndex(chosen);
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

      {/* Under-2s skippable night poster intro counter */}
      <IntroCountdown
        prefersReducedMotion={prefersReducedMotion}
        onComplete={handleIntroComplete}
      />

      {/* Archival cotton-paper grain across the entire continuous night world */}
      <div className="paper-grain" aria-hidden="true" />

      {/* Keyboard skip link */}
      <a href="#chapter-launchpad" className="skip-link">
        {SITE_CONTENT.skipToContentLabel}
      </a>

      {/* Quiet unified header mark */}
      <header className="fixed top-4 left-4 sm:top-6 sm:left-6 z-50 max-w-[calc(100vw-4.5rem)] pointer-events-none select-none">
        <div className="inline-flex items-center gap-2.5 text-[#EFE6D2]/85">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E8862E] shrink-0" aria-hidden="true" />
          <span className="poster-body text-[11px] tracking-[0.24em] uppercase truncate">
            {SITE_CONTENT.siteTitle}
          </span>
          <span className="md:hidden poster-body text-[10px] tracking-[0.18em] uppercase text-[#E8862E] shrink-0">
            {activeChapter.number}
          </span>
        </div>
      </header>

      {/* Small satellite climbing a vertical hairline with clickable chapter names */}
      <SatelliteProgress
        chapters={SITE_CONTENT.chapters}
        activeIndex={activeIndex}
        navLabel={SITE_CONTENT.progressNavLabel}
        altitudeLabelTop={SITE_CONTENT.altitudeLabelTop}
        altitudeLabelBottom={SITE_CONTENT.altitudeLabelBottom}
        markerRef={markerRef}
        fillRef={fillRef}
        onJumpToChapter={handleJumpToChapter}
      />

      {/* One continuous night-to-orbit world */}
      <main ref={mainRef} id="main-content" className="world-canvas relative w-full">
        {SITE_CONTENT.chapters.map((chapter, index) => {
          if (chapter.id === 'launchpad') {
            return (
              <LaunchpadHero
                key={chapter.id}
                prefersReducedMotion={prefersReducedMotion}
                introComplete={introComplete}
                onJumpToChapter={handleJumpToChapter}
              />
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
              totalChapters={SITE_CONTENT.chapters.length}
              foundationBadge={SITE_CONTENT.foundationBadge}
            />
          );
        })}
      </main>

      <footer className="bg-[#080A11] text-[#EFE6D2] border-t border-[#EFE6D2]/14 px-5 sm:px-10 pr-14 sm:pr-20 py-10 text-center">
        <p className="poster-display text-xl text-[#EFE6D2] m-0">
          {SITE_CONTENT.footer.credit}
        </p>
        <p className="poster-body text-xs tracking-[0.2em] uppercase text-[#EFE6D2]/55 mt-1.5 mb-0">
          {SITE_CONTENT.footer.locationNote}
        </p>
      </footer>
    </MotionConfig>
  );
}

export default App;
