import { useRef } from 'react';
import { BOOK_ORDER, BOOK_SPREADS, type BookSpreadId } from './journeyBookData';
import type { DioramaChapterId } from './chapters';

interface JourneyBookOverlayProps {
  visible: boolean;
  spread: BookSpreadId;
  showAll: boolean;
  bellRang: boolean;
  s2WindowLit: boolean;
  s3CapTossed: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenBook: () => void;
  onPrevSpread: () => void;
  onNextSpread: () => void;
  onSelectSpread: (id: BookSpreadId) => void;
  onPullTab: (id: 's1' | 's2' | 's3') => void;
  onShowAll: () => void;
  onCloseShowAll: () => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
}

export function JourneyBookOverlay({
  visible,
  spread,
  showAll,
  bellRang,
  s2WindowLit,
  s3CapTossed,
  soundEnabled,
  onToggleSound,
  onOpenBook,
  onPrevSpread,
  onNextSpread,
  onSelectSpread,
  onPullTab,
  onShowAll,
  onCloseShowAll,
  onJumpToChapter,
}: JourneyBookOverlayProps) {
  const ptr = visible ? 'pointer-events-auto' : 'pointer-events-none';
  const touchXRef = useRef<number | null>(null);
  const activeSpread = BOOK_SPREADS.find((s) => s.id === spread) ?? null;

  const onTouchStart = (e: React.TouchEvent) => {
    touchXRef.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchXRef.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchXRef.current) - touchXRef.current;
    touchXRef.current = null;
    if (Math.abs(dx) < 42) return;
    const idx = BOOK_ORDER.indexOf(spread);
    if (dx < 0 && idx < BOOK_ORDER.length - 1) onNextSpread();
    if (dx > 0 && idx > 0) onPrevSpread();
  };

  if (showAll) {
    return (
      <div className={`flex flex-col gap-2 ${ptr}`} data-journey-show-all-panel aria-live="polite">
        <div>
          <p className="poster-eyebrow text-[11px] sm:text-[13px] text-[#F7C843] m-0">
            06 · Journey · Pop-up book
          </p>
          <h2
            id="heading-journey"
            className="poster-display text-[30px] sm:text-[clamp(44px,6vw,76px)] leading-[0.9] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
          >
            My journey
          </h2>
        </div>

        <div className="flex flex-col gap-1 sm:gap-1.5 max-h-[290px] sm:max-h-[340px] overflow-y-auto pr-1">
          {BOOK_SPREADS.map((sp) => (
            <article
              key={sp.id}
              data-journey-all-card={sp.pageNumber}
              style={{ borderLeftColor: sp.accent }}
              className="border border-[#EFE6D2]/25 border-l-4 bg-[#171311]/95 px-2.5 py-1.5 sm:px-3 sm:py-2"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="poster-display text-[19px] sm:text-[26px] leading-none text-[#F7C843]">
                  {sp.year}
                </span>
                <span className="poster-body text-[11px] sm:text-[13px] font-bold text-[#8AE0D8]">
                  {sp.marks}
                </span>
              </div>
              <h3 className="poster-body text-[13px] sm:text-[15.5px] font-bold text-[#EFE6D2] m-0 mt-0.5 leading-snug">
                {sp.name}
              </h3>
              <p className="poster-body text-[11.5px] sm:text-[13px] text-[#EFE6D2]/82 m-0 mt-0.5 leading-snug">
                {sp.line}
              </p>
            </article>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            data-journey-close-all
            onClick={onCloseShowAll}
            className={`${ptr} poster-btn-primary min-h-[52px] sm:min-h-[60px] px-5 text-[14px] sm:text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
          >
            Back to book
          </button>
        </div>
      </div>
    );
  }

  const tabDone =
    spread === 's1' ? bellRang : spread === 's2' ? s2WindowLit : spread === 's3' ? s3CapTossed : false;

  return (
    <div
      className={`flex flex-col gap-2 sm:gap-2.5 ${ptr}`}
      data-journey-book-panel
      data-spread={spread}
      aria-live="polite"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* COVER */}
      {spread === 'cover' && (
        <>
          <div>
            <div className="flex items-center justify-between gap-2">
            <p className="poster-eyebrow text-[11px] sm:text-[13px] text-[#F7C843] m-0">
              06 · Journey · Pop-up book
            </p>
            <button
              type="button"
              data-journey-sound-toggle
              aria-pressed={soundEnabled}
              onClick={onToggleSound}
              className={`${ptr} border border-[#EFE6D2]/35 bg-[#15110F]/90 hover:border-[#F7C843] text-[#EFE6D2] px-2.5 py-1 poster-body text-[11px] sm:text-[12px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
            >
              {soundEnabled ? 'Sound on' : 'Muted'}
            </button>
          </div>
            <h2
              id="heading-journey"
              className="poster-display text-[38px] sm:text-[clamp(56px,7.6vw,100px)] leading-[0.88] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
            >
              My journey
            </h2>
            <p className="mt-1 sm:mt-2 poster-body text-[14px] sm:text-[19px] font-semibold text-[#EFE6D2]/88 m-0">
              A hardbound story of three chapters so far.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              data-journey-open-book
              onClick={onOpenBook}
              className={`${ptr} poster-btn-primary min-h-[56px] sm:min-h-[60px] px-6 text-[15px] sm:text-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
            >
              Open the book
            </button>
            <button
              type="button"
              data-journey-show-all-btn
              onClick={onShowAll}
              className={`${ptr} poster-btn-secondary min-h-[56px] sm:min-h-[60px] px-5 text-[14px] sm:text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
              style={{ backgroundColor: 'rgba(21,17,15,0.92)' }}
            >
              Show all
            </button>
          </div>

          <p className="poster-body text-[11px] sm:text-[12.5px] text-[#EFE6D2]/65 m-0">
            Click the cover, drag the corner, swipe, or press →.
          </p>
        </>
      )}

      {/* SPREADS 1, 2, 3 */}
      {activeSpread && (
        <>
          <div className="flex items-center justify-between gap-2">
            <p className="poster-eyebrow text-[11px] sm:text-[13px] text-[#F7C843] m-0" data-journey-page-label>
              {activeSpread.pageLabel}
            </p>
            <div className="flex items-center gap-2" role="group" aria-label="Book pages">
              {BOOK_SPREADS.map((sp) => {
                const active = sp.id === spread;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    data-journey-dot={sp.pageNumber}
                    aria-label={`Page ${sp.pageNumber}: ${sp.year}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => onSelectSpread(sp.id)}
                    style={{
                      backgroundColor: active ? '#F7C843' : 'rgba(239,230,210,0.22)',
                      borderColor: active ? '#F7C843' : 'rgba(239,230,210,0.45)',
                    }}
                    className={`${ptr} w-3.5 h-3.5 shrink-0 rounded-full border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
                  />
                );
              })}
              <button
                type="button"
                data-journey-sound-toggle
                aria-pressed={soundEnabled}
                onClick={onToggleSound}
                className={`${ptr} ml-1 border border-[#EFE6D2]/35 bg-[#15110F]/90 hover:border-[#F7C843] text-[#EFE6D2] px-2 py-0.5 poster-body text-[11px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
              >
                {soundEnabled ? 'Sound on' : 'Muted'}
              </button>
            </div>
          </div>

          <article
            data-journey-spread-card={activeSpread.pageNumber}
            style={{ borderColor: activeSpread.accent }}
            className="border-2 bg-[#171311]/95 px-3.5 py-2.5 sm:px-5 sm:py-3.5 flex flex-col gap-1 shadow-xl"
          >
            <p data-journey-year className="poster-display text-[36px] sm:text-[64px] leading-[0.9] text-[#F7C843] m-0">
              {activeSpread.year}
            </p>
            <h2
              id="heading-journey"
              className="poster-body text-[18px] sm:text-[28px] leading-[1.15] font-extrabold text-[#EFE6D2] m-0 mt-0.5"
            >
              {activeSpread.name}
            </h2>
            <p className="poster-body text-[16px] sm:text-[22px] font-bold text-[#8AE0D8] m-0 mt-0.5">
              {activeSpread.marks}
            </p>
            <p className="poster-body text-[13px] sm:text-[15px] text-[#EFE6D2]/88 m-0 leading-snug">
              {activeSpread.line}
            </p>
          </article>

          <button
            type="button"
            data-journey-pull-tab
            onClick={() => onPullTab(activeSpread.id)}
            style={{
              borderColor: '#F7C843',
              backgroundColor: tabDone ? '#F7C843' : 'rgba(30,22,18,0.94)',
              color: tabDone ? '#15110F' : '#F7C843',
            }}
            className={`${ptr} border-2 px-4 py-2 min-h-[48px] poster-body text-[13px] sm:text-[15px] font-extrabold uppercase tracking-wider cursor-pointer self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EFE6D2]`}
          >
            {tabDone ? `✓ ${activeSpread.tabDoneLabel}` : `▸ Pull tab: ${activeSpread.tabLabel}`}
          </button>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              data-journey-prev
              onClick={onPrevSpread}
              className={`${ptr} poster-btn-secondary min-h-[52px] sm:min-h-[60px] px-4 text-[13px] sm:text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
              style={{ backgroundColor: 'rgba(21,17,15,0.92)' }}
            >
              Previous
            </button>
            <button
              type="button"
              data-journey-next
              onClick={onNextSpread}
              className={`${ptr} poster-btn-primary min-h-[52px] sm:min-h-[60px] px-4 text-[13px] sm:text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
            >
              Next
            </button>
            <button
              type="button"
              data-journey-show-all-btn
              onClick={onShowAll}
              className={`${ptr} border border-[#EFE6D2]/40 bg-[#15110F]/90 hover:border-[#F7C843] text-[#EFE6D2] min-h-[52px] sm:min-h-[60px] px-4 poster-body text-[13px] sm:text-[14px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
            >
              Show all
            </button>
          </div>
        </>
      )}

      {/* END SPREAD: "What's next?" */}
      {spread === 'end' && (
        <>
          <p className="poster-eyebrow text-[11px] sm:text-[13px] text-[#6CE5D8] m-0">
            06 · Journey · Epilogue
          </p>
          <h2
            id="heading-journey"
            className="poster-display text-[38px] sm:text-[clamp(52px,7vw,92px)] leading-[0.9] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
          >
            What&apos;s next?
          </h2>
          <p className="poster-body text-[13.5px] sm:text-[16px] text-[#EFE6D2]/88 m-0 leading-snug">
            Class X (84%) → Class XII (91.6%) → B.Tech AI &amp; ML (CGPA 8.86/10, expected 2027).
          </p>

          <div className="flex items-center gap-2 py-0.5" role="group" aria-label="Jump to education page">
            {BOOK_SPREADS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                data-journey-dot={sp.pageNumber}
                aria-label={`Page ${sp.pageNumber}: ${sp.year}`}
                onClick={() => onSelectSpread(sp.id)}
                style={{ borderColor: sp.accent }}
                className={`${ptr} border bg-[#171311]/92 text-[#EFE6D2] hover:bg-[#F7C843] hover:text-[#15110F] px-2.5 py-1 poster-body text-[11px] sm:text-[12px] font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
              >
                {sp.pageNumber}. {sp.year}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              data-journey-see-projects
              onClick={() => onJumpToChapter('projects')}
              className={`${ptr} poster-btn-primary min-h-[52px] sm:min-h-[60px] px-4 text-[13px] sm:text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
            >
              See my projects
            </button>
            <button
              type="button"
              data-journey-contact-btn
              onClick={() => onJumpToChapter('contact')}
              className={`${ptr} poster-btn-secondary min-h-[52px] sm:min-h-[60px] px-4 text-[13px] sm:text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
              style={{ backgroundColor: 'rgba(21,17,15,0.92)' }}
            >
              Contact
            </button>
            <button
              type="button"
              data-journey-read-again
              onClick={() => onSelectSpread('cover')}
              className={`${ptr} border border-[#EFE6D2]/40 bg-[#15110F]/90 hover:border-[#F7C843] text-[#EFE6D2] min-h-[52px] sm:min-h-[60px] px-4 poster-body text-[13px] sm:text-[14px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
            >
              Read again
            </button>
          </div>
        </>
      )}
    </div>
  );
}
