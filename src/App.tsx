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
import { RocketProgress } from './components/RocketProgress';
import { useMobileComicPopIn } from './components/useMobileComicPopIn';

// Lazy-load heavier below-the-fold sections for faster initial Hero load
const FirstSignalSection = lazy(() =>
  import('./components/FirstSignalSection').then((m) => ({
    default: m.FirstSignalSection,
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
      <div className="sticker-pill bg-[var(--color-cream)] text-[var(--color-night)] px-5 py-2 font-note text-sm font-bold">
        Loading {chapter.title}…
      </div>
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
  const rocketRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);

  const activeChapter = SITE_CONTENT.chapters[activeIndex] ?? SITE_CONTENT.chapters[0];
  const isSpaceHeader = activeChapter.theme === 'space' || activeChapter.theme === 'transition';

  // Wire up Lenis smooth scroll + GSAP ScrollTrigger (respecting prefers-reduced-motion)
  useEffect(() => {
    const rocketEl = rocketRef.current;
    const fillEl = fillRef.current;

    const updateRocketPosition = (progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));
      if (rocketEl) {
        rocketEl.style.bottom = `${clamped * 100}%`;
      }
      if (fillEl) {
        fillEl.style.transform = `scaleY(${clamped})`;
      }
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => updateRocketPosition(self.progress),
        onRefresh: (self) => updateRocketPosition(self.progress),
      });

      const sections = gsap.utils.toArray<HTMLElement>('section[data-chapter-index]');
      sections.forEach((section) => {
        const index = Number(section.dataset.chapterIndex ?? '0');
        ScrollTrigger.create({
          trigger: section,
          start: 'top 52%',
          end: 'bottom 52%',
          onEnter: () => setActiveIndex(index),
          onEnterBack: () => setActiveIndex(index),
        });
      });
    }, mainRef);

    // Refresh ScrollTrigger whenever lazy-loaded sections mount and change page height
    let refreshTimer: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 120);
    });
    if (mainRef.current) {
      resizeObserver.observe(mainRef.current);
    }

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
      {/* Desktop-only playful custom cursor */}
      <CustomCursor prefersReducedMotion={prefersReducedMotion} />

      {/* Brief once-per-session launch countdown curtain */}
      <IntroCountdown
        prefersReducedMotion={prefersReducedMotion}
        onComplete={handleIntroComplete}
      />

      {/* Tactile paper grain overlay visible on both cream and night bands */}
      <div className="paper-grain" aria-hidden="true" />

      {/* Keyboard skip link */}
      <a href="#chapter-launchpad" className="skip-link">
        {SITE_CONTENT.skipToContentLabel}
      </a>

      {/* Compact floating mission status bar (quiet editorial mark on the Hero) */}
      <header className="fixed top-4 left-4 sm:top-6 sm:left-6 z-50 max-w-[calc(100vw-4.5rem)]">
        {activeChapter.id === 'launchpad' ? (
          <div className="inline-flex items-center gap-2.5 text-[#EFE6D2]/85 pointer-events-none select-none">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full bg-[#E8862E] shrink-0"
              aria-hidden="true"
            />
            <span className="poster-body text-[11px] sm:text-xs tracking-[0.24em] uppercase truncate">
              {SITE_CONTENT.siteTitle}
            </span>
          </div>
        ) : (
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border-[2.5px] transition-colors ${
              isSpaceHeader
                ? 'bg-[var(--color-cream)] text-[var(--color-night)] border-[var(--color-night)] shadow-[3px_3px_0_var(--color-teal)]'
                : 'bg-[var(--color-cream)] text-[var(--color-night)] border-[var(--color-night)] shadow-[3px_3px_0_var(--color-night)]'
            }`}
          >
            <span
              className="inline-block w-2.5 h-2.5 rounded-full border border-[var(--color-night)] bg-[var(--color-coral)] shrink-0"
              aria-hidden="true"
            />
            <span className="font-display text-sm sm:text-base tracking-wide truncate">
              {SITE_CONTENT.siteTitle}
            </span>
            <span className="hidden sm:inline-block font-note text-xs font-bold px-2 py-0.5 rounded-full border border-[var(--color-night)] bg-[var(--color-marigold)] shrink-0">
              {SITE_CONTENT.missionTag}
            </span>
            <span className="md:hidden font-note text-[11px] font-bold px-2 py-0.5 rounded-full border border-[var(--color-night)] bg-[var(--color-marigold)] shrink-0">
              {activeChapter.number} · {activeChapter.shortLabel}
            </span>
          </div>
        )}
      </header>

      {/* Climbing rocket progress indicator (subtly hushed on Hero to preserve poster serenity) */}
      <div
        className={`transition-opacity duration-500 ${
          activeChapter.id === 'launchpad'
            ? 'opacity-30 hover:opacity-95 focus-within:opacity-95'
            : 'opacity-100'
        }`}
      >
        <RocketProgress
          chapters={SITE_CONTENT.chapters}
          activeIndex={activeIndex}
          navLabel={SITE_CONTENT.progressNavLabel}
          altitudeLabelTop={SITE_CONTENT.altitudeLabelTop}
          altitudeLabelBottom={SITE_CONTENT.altitudeLabelBottom}
          rocketRef={rocketRef}
          fillRef={fillRef}
          onJumpToChapter={handleJumpToChapter}
        />
      </div>

      {/* Scroll-driven story: Hero eager-loaded, below-the-fold sections lazy-loaded */}
      <main ref={mainRef} id="main-content" className="relative w-full">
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
              <Suspense
                key={chapter.id}
                fallback={<SectionFallback chapter={chapter} index={index} />}
              >
                <FirstSignalSection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'orbit') {
            return (
              <Suspense
                key={chapter.id}
                fallback={<SectionFallback chapter={chapter} index={index} />}
              >
                <OrbitSection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'payload') {
            return (
              <Suspense
                key={chapter.id}
                fallback={<SectionFallback chapter={chapter} index={index} />}
              >
                <PayloadSection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'off-duty') {
            return (
              <Suspense
                key={chapter.id}
                fallback={<SectionFallback chapter={chapter} index={index} />}
              >
                <OffDutySection prefersReducedMotion={prefersReducedMotion} />
              </Suspense>
            );
          }

          if (chapter.id === 'ground-station') {
            return (
              <Suspense
                key={chapter.id}
                fallback={<SectionFallback chapter={chapter} index={index} />}
              >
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

      {/* Minimal grounded footer */}
      <footer className="bg-[var(--color-night)] text-[var(--color-cream)] border-t-[3px] border-[var(--color-cream)] px-4 sm:px-8 pr-14 sm:pr-20 py-10 text-center">
        <p className="font-display text-lg sm:text-xl text-[var(--color-marigold)] m-0">
          {SITE_CONTENT.footer.credit}
        </p>
        <p className="font-note text-xs sm:text-sm text-[var(--color-cream)] opacity-90 mt-1 mb-0">
          {SITE_CONTENT.footer.locationNote}
        </p>
      </footer>
    </MotionConfig>
  );
}

export default App;
