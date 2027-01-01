import { SITE_CONTENT } from '../content';
import {
  DIORAMA_CHAPTERS,
  EXPERIENCE_AREA_IDS,
  GATE_STOP_IDS,
  PROJECT_AREA_IDS,
  type DioramaChapterId,
} from './chapters';

interface NavBarProps {
  activeId: DioramaChapterId;
  quickViewOpen: boolean;
  canUseDiorama: boolean;
  inIntro: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
  onSkipIntro: () => void;
  onToggleQuickView: () => void;
}

export function NavBar({
  activeId,
  quickViewOpen,
  canUseDiorama,
  inIntro,
  soundEnabled,
  onToggleSound,
  onJumpToChapter,
  onSkipIntro,
  onToggleQuickView,
}: NavBarProps) {
  return (
    <header className="fixed top-0 inset-x-0 z-[80] bg-[#15110F]/94 backdrop-blur-[4px] border-b border-[#EFE6D2]/20 px-2 sm:px-7 h-14 flex items-center justify-between gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={() => (quickViewOpen ? onToggleQuickView() : onJumpToChapter('home'))}
        className={`items-center gap-1.5 sm:gap-2 bg-transparent border-0 p-0 text-[#EFE6D2] cursor-pointer min-w-0 shrink ${
          inIntro ? 'hidden sm:inline-flex' : 'inline-flex'
        }`}
      >
        <span className="inline-block w-2 h-2 rounded-full bg-[#F7C843] shrink-0" aria-hidden="true" />
        <span className="poster-display text-[13px] sm:text-xl leading-none tracking-wide whitespace-nowrap truncate">
          <span className="sm:hidden">{SITE_CONTENT.profile.name.split(' ')[0]}</span>
          <span className="hidden sm:inline">{SITE_CONTENT.profile.name}</span>
        </span>
      </button>

      <nav aria-label="Recruiter navigation" className={`flex items-center gap-1.5 sm:gap-3 shrink-0 ${inIntro ? 'w-full justify-between sm:w-auto sm:justify-end' : ''}`}>
        {!quickViewOpen && (
          <>
            <button
              type="button"
              data-nav-jump="projects"
              onClick={() => onJumpToChapter('projects')}
              className={`bg-transparent border-0 p-0 poster-body text-[11px] sm:text-[14px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                activeId === 'projects' ? 'text-[#F7C843]' : 'text-[#EFE6D2] hover:text-[#F7C843]'
              }`}
            >
              Projects
            </button>
            {__HAS_RESUME_PDF__ && (
              <a
                href={SITE_CONTENT.profile.resumeUrl}
                download
                data-nav-resume
                className="poster-body text-[11px] sm:text-[14px] font-semibold text-[#F7C843] hover:text-[#E8862E] no-underline transition-colors whitespace-nowrap"
              >
                Resume
              </a>
            )}
            <button
              type="button"
              data-nav-jump="contact"
              onClick={() => onJumpToChapter('contact')}
              className="border border-[#E8862E] bg-[#E8862E]/15 hover:bg-[#E8862E] hover:text-[#15110F] text-[#EFE6D2] px-1.5 sm:px-3 py-1 poster-body text-[11px] sm:text-[14px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
            >
              Contact
            </button>
            {inIntro && (
              <button
                type="button"
                data-nav-skip-intro
                onClick={onSkipIntro}
                className="border border-[#EFE6D2]/35 bg-[#1E1815] hover:border-[#F7C843] text-[#EFE6D2] hover:text-[#F7C843] px-1.5 sm:px-2.5 py-1 poster-body text-[11px] sm:text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
              >
                Skip intro
              </button>
            )}
          </>
        )}

        {/* Single persistent sound button with speaker icon on every stop */}
        <button
          type="button"
          data-nav-sound-toggle
          aria-pressed={soundEnabled}
          onClick={onToggleSound}
          className={`inline-flex items-center gap-1 border px-1.5 sm:px-2.5 py-1 poster-body text-[11px] sm:text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843] ${
            soundEnabled
              ? 'border-[#F7C843] bg-[#F7C843]/20 text-[#F7C843] hover:bg-[#F7C843] hover:text-[#15110F]'
              : 'border-[#EFE6D2]/35 bg-[#1E1815] text-[#EFE6D2]/88 hover:border-[#F7C843] hover:text-[#F7C843]'
          }`}
        >
          {soundEnabled ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          )}
          <span>{soundEnabled ? 'Sound on' : 'Sound off'}</span>
        </button>

        {canUseDiorama && (
          <button
            type="button"
            data-nav-quick-view
            onClick={onToggleQuickView}
            className={`border px-1.5 sm:px-3 py-1 poster-body text-[11px] sm:text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
              quickViewOpen
                ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                : 'border-[#3E8C84] bg-[#3E8C84]/18 text-[#EFE6D2] hover:bg-[#3E8C84] hover:text-[#15110F]'
            }`}
          >
            {quickViewOpen ? '3D view' : 'Quick view'}
          </button>
        )}
      </nav>
    </header>
  );
}

interface ChapterRailProps {
  activeIndex: number;
  progressFillRef: React.RefObject<HTMLDivElement | null>;
  onJumpToChapter: (id: DioramaChapterId) => void;
}

export function ChapterRail({
  activeIndex,
  progressFillRef,
  onJumpToChapter,
}: ChapterRailProps) {
  const railChapters = DIORAMA_CHAPTERS.filter(
    (ch) =>
      !PROJECT_AREA_IDS.includes(ch.id) &&
      !EXPERIENCE_AREA_IDS.includes(ch.id) &&
      !GATE_STOP_IDS.includes(ch.id),
  );
  const currentId = DIORAMA_CHAPTERS[activeIndex]?.id;
  const effectiveRailId =
    currentId && (PROJECT_AREA_IDS.includes(currentId) || currentId === 'projects-gate')
      ? 'projects'
      : currentId && (EXPERIENCE_AREA_IDS.includes(currentId) || currentId === 'experience-gate')
        ? 'experience'
        : currentId;

  return (
    <div
      aria-label="Chapter timeline"
      className="fixed bottom-0 inset-x-0 z-[75] bg-[#15110F]/92 backdrop-blur-[3px] border-t border-[#EFE6D2]/18 px-3 sm:px-8 pt-2 pb-1.5"
    >
      <div className="mx-auto max-w-[1180px] flex flex-col gap-1.5">
        {/* Labels & dots row — strictly ABOVE progress line so nothing ever crosses through text */}
        <div className="flex items-center justify-between gap-1">
          {railChapters.map((ch) => {
            const isCurrent = ch.id === effectiveRailId;
            return (
              <button
                key={ch.id}
                type="button"
                data-rail-chapter={ch.id}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Jump to chapter ${ch.number}: ${ch.shortLabel}`}
                onClick={() => onJumpToChapter(ch.id)}
                className="flex flex-col items-center gap-0.5 bg-transparent border-0 px-1 py-0 cursor-pointer group"
              >
                <span
                  className={`block rounded-full border transition-all ${
                    isCurrent
                      ? 'w-2.5 h-2.5 bg-[#F7C843] border-[#F7C843]'
                      : 'w-2 h-2 bg-[#15110F] border-[#EFE6D2]/60 group-hover:border-[#F7C843]'
                  }`}
                />
                <span
                  className={`hidden md:block poster-body text-[14px] leading-tight tracking-wide whitespace-nowrap ${
                    isCurrent
                      ? 'text-[#F7C843] font-bold'
                      : 'text-[#EFE6D2] group-hover:text-[#F7C843]'
                  }`}
                >
                  {ch.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dedicated progress line row strictly BELOW labels */}
        <div className="relative h-[3px] w-full bg-[#EFE6D2]/18 overflow-hidden rounded-full pointer-events-none">
          <div
            ref={progressFillRef}
            className="absolute inset-0 bg-[#E8862E] origin-left"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </div>
    </div>
  );
}
