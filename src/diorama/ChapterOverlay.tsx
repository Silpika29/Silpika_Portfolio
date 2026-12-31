import { AnimatePresence, motion } from 'framer-motion';
import {
  type CityScoreState,
  MAX_STARS_PER_GAME,
  type ScoredProjectId,
  TOTAL_MAX_CITY_STARS,
  getTotalCityStars,
} from './cityScore';
import { SkillObservatoryOverlay } from './SkillObservatoryOverlay';
import type { NarlInteractTarget } from './islands/NarlCc0Pad';
import type { BaInteractTarget } from './islands/BaCc0Pad';
import type { HomeInteractTarget } from './islands/HomeIsland';
import type { AboutInteractTarget } from './islands/AboutCc0Props';
import {
  APPROVED_NARL_BULLETS,
  BA_BULLETS,
  type DioramaChapter,
  type DioramaChapterId,
  EXPERIENCE_AREA_IDS,
  PROJECT_AREA_IDS,
  VERIFIED_PROJECTS,
} from './chapters';

interface ChapterHudProps {
  chapter: DioramaChapter;
  visible: boolean;
  panelWrapRef: React.RefObject<HTMLDivElement | null>;
  cityScore: CityScoreState;
  onResetCityScore: () => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
  onOpenReadMore: (chapter: DioramaChapter) => void;
  onOpenNarlActivity: () => void;
  onOpenBaActivity: () => void;
  onOpenExpCaseStudy: (id: 'narl' | 'ba') => void;
  narlFactCard: { title: string; body: string } | null;
  onDismissNarlFact: () => void;
  onNarlInteract: (target: NarlInteractTarget) => void;
  onNarlHoverChange: (target: NarlInteractTarget | null) => void;
  baFactCard: { title: string; body: string } | null;
  onDismissBaFact: () => void;
  onBaInteract: (target: BaInteractTarget) => void;
  onBaHoverChange: (target: BaInteractTarget | null) => void;
  homeHousesLit: boolean;
  homeGopuramGlow: boolean;
  homeSkyName: string;
  homeFactCard: { title: string; body: string } | null;
  onDismissHomeFact: () => void;
  onHomeInteract: (target: HomeInteractTarget) => void;
  onHomeHoverChange: (target: HomeInteractTarget | null) => void;
  aboutLampOn: boolean;
  aboutFactCard: { title: string; body: string } | null;
  onDismissAboutFact: () => void;
  onAboutInteract: (target: AboutInteractTarget) => void;
  onAboutHoverChange: (target: AboutInteractTarget | null) => void;
  onOpenMineGame: () => void;
  onOpenMineCaseStudy: () => void;
  onOpenRythuGame: () => void;
  onOpenRythuCaseStudy: () => void;
  onOpenNomadGame: () => void;
  onOpenNomadCaseStudy: () => void;
  onOpenEduGame: () => void;
  onOpenEduCaseStudy: () => void;
  onOpenSareeGame: () => void;
  onOpenSareeCaseStudy: () => void;
  onOpenAboutLaptop: (instant: boolean) => void;
  selectedSkills: string[];
  onToggleSkill: (skill: string) => void;
  onClearSkills: () => void;
  onOpenOffDutyRide: () => void;
  onOpenContactModal: () => void;
  inOrbitEnding: boolean;
  onToggleOrbitEnding: () => void;
  activeJourneyStop: number;
  onJumpJourneyStop: (stopIdx: number) => void;
}

/** Exact verified EDUCATION-ONLY Journey milestone panels from src/content.ts */
const JOURNEY_COMIC_STOPS = [
  {
    year: '2020–21',
    title: 'Class X',
    line1: 'Bharatiya Vidya Bhavan, SV Vidyalaya',
    line2: 'Secondary Education · Score: 84%.',
  },
  {
    year: '2022–23',
    title: 'Class XII',
    line1: 'Viswasai Jr. College',
    line2: 'Higher Secondary Education · Score: 91.6%.',
  },
  {
    year: '2023–27',
    title: 'B.Tech AI & ML',
    line1: 'Panimalar Engineering College, Chennai',
    line2: 'CGPA: 8.86/10 · Co-founder & VP, GLITCH Club.',
  },
];

const EXP_AREA_DOTS: Array<{ id: DioramaChapterId; label: string }> = [
  { id: 'narl', label: 'NARL, ISRO' },
  { id: 'ba', label: 'British Airways' },
];

const AREA_DOTS: Array<{ id: DioramaChapterId; label: string }> = [
  { id: 'mine-minds', label: 'Mine Minds' },
  { id: 'rythuvani', label: 'RythuVani' },
  { id: 'nomadcare', label: 'NomadCare' },
  { id: 'education-support', label: 'Education Support' },
  { id: 'saree-try-on', label: 'Saree Try-On' },
];

/**
 * Fixed real-HTML chapter HUD.
 * Continuous opacity/transform fade is tied directly to road progress via panelWrapRef
 * (zero React re-renders per frame); buttons stay clickable throughout the slow zone.
 */
export function ChapterHud({
  chapter,
  visible,
  panelWrapRef,
  cityScore,
  onResetCityScore,
  onJumpToChapter,
  onOpenReadMore,
  onOpenNarlActivity,
  onOpenBaActivity,
  onOpenExpCaseStudy,
  narlFactCard,
  onDismissNarlFact,
  onNarlInteract,
  onNarlHoverChange,
  baFactCard,
  onDismissBaFact,
  onBaInteract,
  onBaHoverChange,
  homeHousesLit,
  homeGopuramGlow,
  homeSkyName,
  homeFactCard,
  onDismissHomeFact,
  onHomeInteract,
  onHomeHoverChange,
  aboutLampOn,
  aboutFactCard,
  onDismissAboutFact,
  onAboutInteract,
  onAboutHoverChange,
  onOpenMineGame,
  onOpenMineCaseStudy,
  onOpenRythuGame,
  onOpenRythuCaseStudy,
  onOpenNomadGame,
  onOpenNomadCaseStudy,
  onOpenEduGame,
  onOpenEduCaseStudy,
  onOpenSareeGame,
  onOpenSareeCaseStudy,
  onOpenAboutLaptop,
  selectedSkills,
  onToggleSkill,
  onClearSkills,
  onOpenOffDutyRide,
  onOpenContactModal,
  inOrbitEnding,
  onToggleOrbitEnding,
  activeJourneyStop,
  onJumpJourneyStop,
}: ChapterHudProps) {
  const isProjectsOverview = chapter.id === 'projects';
  const isGateStop = chapter.id === 'experience-gate' || chapter.id === 'projects-gate';
  const isProjectArea = PROJECT_AREA_IDS.includes(chapter.id);
  const inProjectCity = isProjectsOverview || isProjectArea;
  const isExperienceOverview = chapter.id === 'experience';
  const isExperienceArea = EXPERIENCE_AREA_IDS.includes(chapter.id);
  const inExperienceHub = isExperienceOverview || isExperienceArea;
  const isNarl = chapter.id === 'narl';
  const isBa = chapter.id === 'ba';
  const isHome = chapter.id === 'home';
  const isAbout = chapter.id === 'about';
  const isJourney = chapter.id === 'journey';
  const isSkills = chapter.id === 'skills';
  const isOffDuty = chapter.id === 'off-duty';
  const isContact = chapter.id === 'contact';
  const journeyStop = JOURNEY_COMIC_STOPS[Math.max(0, Math.min(2, activeJourneyStop))];

  const projectFact = isProjectArea
    ? VERIFIED_PROJECTS.find((p) => p.id === chapter.id)
    : undefined;
  const hasGame =
    chapter.id === 'mine-minds' ||
    chapter.id === 'rythuvani' ||
    chapter.id === 'nomadcare' ||
    chapter.id === 'education-support' ||
    chapter.id === 'saree-try-on';
  const hasCaseStudy =
    chapter.id === 'mine-minds' ||
    chapter.id === 'rythuvani' ||
    chapter.id === 'nomadcare' ||
    chapter.id === 'education-support' ||
    chapter.id === 'saree-try-on';

  return (
    <div
      aria-live="polite"
      className={`fixed top-14 inset-x-0 bottom-16 z-[30] pointer-events-none flex flex-col ${
        isGateStop
          ? 'justify-end items-center pb-4 sm:pb-6'
          : isSkills
            ? 'justify-between px-3 sm:px-4 py-1.5 sm:py-1.5'
            : 'justify-end md:justify-center px-5 sm:px-9 lg:px-12 pb-3 md:pb-4'
      } transition-opacity duration-250 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        ref={panelWrapRef}
        data-chapter-hud-panel
        data-clickable="true"
        style={{
          opacity: 1,
          transition: 'opacity 250ms ease, transform 250ms ease',
          willChange: 'opacity, transform',
        }}
        className={`relative z-10 flex flex-col gap-2.5 sm:gap-3.5 [&[data-clickable=false]_button]:pointer-events-none [&[data-clickable=false]_a]:pointer-events-none ${
          isGateStop
            ? 'items-center'
            : isSkills
              ? 'w-full h-full'
              : 'w-full md:max-w-[35%] lg:max-w-[440px]'
        }`}
      >
        {/* Calm protective backdrop fades WITH the panel (only active while PARKED — bright clear travel!) */}
        {!isSkills && !isGateStop && (
          <>
            <div
              aria-hidden="true"
              className="hidden md:block fixed -top-40 -left-16 -bottom-40 w-[520px] -z-10 pointer-events-none bg-gradient-to-r from-[#15110F] via-[#15110F]/94 to-transparent"
            />
            <div
              aria-hidden="true"
              className="md:hidden fixed -inset-x-8 -bottom-16 h-[380px] -z-10 pointer-events-none bg-gradient-to-t from-[#15110F] via-[#15110F]/94 to-transparent"
            />
          </>
        )}
        {isGateStop ? (
          <p
            data-gate-scroll-hint={chapter.id}
            className="poster-eyebrow text-[12px] sm:text-[13px] tracking-[0.22em] text-[#FFD447] bg-[#15110F]/86 border border-[#FFD447]/45 px-4 py-1.5 m-0 uppercase shadow-lg"
          >
            scroll to enter
          </p>
        ) : isSkills ? (
          <SkillObservatoryOverlay
            visible={visible}
            selectedSkills={selectedSkills}
            onToggleSkill={onToggleSkill}
            onClearSkills={onClearSkills}
            onJumpToChapter={onJumpToChapter}
          />
        ) : isExperienceArea ? (
          <>
            <div>
              <p className="poster-eyebrow text-[11px] sm:text-[14px] text-[#F7C843] m-0 mb-0.5 sm:mb-1 drop-shadow-[0_2px_6px_rgba(21,17,15,0.92)]">
                {chapter.eyebrow}
              </p>
              <h2
                id={`heading-${chapter.id}`}
                className="poster-display text-[32px] sm:text-[clamp(48px,7.8vw,96px)] leading-[0.9] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
              >
                {isNarl ? 'NARL, ISRO' : 'British Airways'}
              </h2>
              <p className="mt-1 sm:mt-2 poster-body text-[13px] sm:text-[18px] font-semibold text-[#EFE6D2]/92 m-0 drop-shadow-[0_2px_10px_rgba(21,17,15,0.95)]">
                {isNarl
                  ? 'AI/ML Research Intern · Jun 2025 – Jul 2025'
                  : 'Virtual experience program (Forage) · Dec 2024'}
              </p>
              <ul className="mt-1 sm:mt-2 m-0 pl-4 list-disc marker:text-[#E8862E] flex flex-col gap-0.5 sm:gap-1 poster-body text-[11px] sm:text-[14px] leading-[1.18] sm:leading-[1.32] text-[#EFE6D2]/88">
                {(isNarl ? APPROVED_NARL_BULLETS : BA_BULLETS.slice(0, 2)).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-1 sm:gap-1.5">
              {chapter.readMoreTags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="border border-[#EFE6D2]/32 bg-[#15110F]/86 px-2 sm:px-2.5 py-0.5 sm:py-1 poster-body text-[11.5px] sm:text-[13px] font-semibold text-[#EFE6D2]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div
              data-arrival-buttons
              style={{ opacity: 'var(--arrival-buttons, 1)' }}
              className="flex flex-wrap items-center gap-2 pt-0.5 sm:pt-1"
            >
              <button
                type="button"
                data-narl-try-it={isNarl ? '' : undefined}
                data-ba-clean-btn={isBa ? '' : undefined}
                onClick={isNarl ? onOpenNarlActivity : onOpenBaActivity}
                className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-primary min-h-[44px] sm:min-h-[58px] px-4 sm:px-6 text-[13.5px] sm:text-[15px]`}
              >
                {isNarl ? 'Spot the anomaly' : 'Clean the data'}
              </button>
              <button
                type="button"
                data-exp-read-more={chapter.id}
                onClick={() => onOpenExpCaseStudy(isNarl ? 'narl' : 'ba')}
                className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-secondary min-h-[44px] sm:min-h-[58px] px-3.5 sm:px-5 text-[13px] sm:text-[14px]`}
                style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
              >
                Read more
              </button>
            </div>

            {isNarl && (
              <div className="flex flex-col gap-1.5 pt-0.5 pointer-events-auto">
                <div className="flex flex-wrap items-center gap-1.5" aria-label="Interactive NARL objects">
                  {(
                    [
                      { id: 'dish', label: 'Dish' },
                      { id: 'screens', label: 'Screens' },
                      { id: 'satellite', label: 'Satellite' },
                      { id: 'avatar', label: 'Avatar' },
                    ] as Array<{ id: NarlInteractTarget; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-narl-obj-btn={item.id}
                      onFocus={() => onNarlHoverChange(item.id)}
                      onBlur={() => onNarlHoverChange(null)}
                      onMouseEnter={() => onNarlHoverChange(item.id)}
                      onMouseLeave={() => onNarlHoverChange(null)}
                      onClick={() => onNarlInteract(item.id)}
                      className="border border-[#F7C843]/45 bg-[#1B1613]/92 hover:bg-[#F7C843] hover:text-[#15110F] text-[#EFE6D2] px-2.5 py-1 poster-body text-[12px] font-semibold cursor-pointer transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {narlFactCard && (
                  <div
                    data-narl-fact-card
                    role="status"
                    className="border border-[#F7C843]/70 bg-[#1B1613]/96 px-3 py-2 flex items-start justify-between gap-2 shadow-xl"
                  >
                    <div>
                      <p className="poster-eyebrow text-[10px] text-[#F7C843] m-0">{narlFactCard.title}</p>
                      <p className="poster-body text-[12.5px] sm:text-[13px] leading-snug text-[#EFE6D2] m-0 mt-0.5">
                        {narlFactCard.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss note"
                      onClick={onDismissNarlFact}
                      className="text-[#EFE6D2]/70 hover:text-[#F7C843] bg-transparent border-0 text-[16px] leading-none cursor-pointer px-1"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            )}
            {isBa && (
              <div className="flex flex-col gap-1.5 pt-0.5 pointer-events-auto">
                <div className="flex flex-wrap items-center gap-1.5" aria-label="Interactive British Airways objects">
                  {(
                    [
                      { id: 'plane', label: 'Plane' },
                      { id: 'radar', label: 'Radar' },
                      { id: 'desk', label: 'Data desk' },
                    ] as Array<{ id: BaInteractTarget; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-ba-obj-btn={item.id}
                      onFocus={() => onBaHoverChange(item.id)}
                      onBlur={() => onBaHoverChange(null)}
                      onMouseEnter={() => onBaHoverChange(item.id)}
                      onMouseLeave={() => onBaHoverChange(null)}
                      onClick={() => onBaInteract(item.id)}
                      className="border border-[#F7C843]/45 bg-[#1B1613]/92 hover:bg-[#F7C843] hover:text-[#15110F] text-[#EFE6D2] px-2.5 py-1 poster-body text-[12px] font-semibold cursor-pointer transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {baFactCard && (
                  <div
                    data-ba-fact-card
                    role="status"
                    className="border border-[#F7C843]/70 bg-[#1B1613]/96 px-3 py-2 flex items-start justify-between gap-2 shadow-xl"
                  >
                    <div>
                      <p className="poster-eyebrow text-[10px] text-[#F7C843] m-0">{baFactCard.title}</p>
                      <p className="poster-body text-[12.5px] sm:text-[13px] leading-snug text-[#EFE6D2] m-0 mt-0.5">
                        {baFactCard.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss note"
                      onClick={onDismissBaFact}
                      className="text-[#EFE6D2]/70 hover:text-[#F7C843] bg-transparent border-0 text-[16px] leading-none cursor-pointer px-1"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : isJourney ? (
          <div className="flex flex-col gap-3 pointer-events-auto">
            <p className="poster-eyebrow text-[12px] sm:text-[14px] text-[#F7C843] m-0 drop-shadow-[0_2px_6px_rgba(21,17,15,0.92)]">
              06 · Journey · Education
            </p>
            <div style={{ filter: 'drop-shadow(6px 6px 0 #E8862E)' }}>
              <AnimatePresence mode="wait">
                <motion.article
                  key={journeyStop.year}
                  data-journey-panel={activeJourneyStop}
                  initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
                  animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    backgroundImage:
                      'radial-gradient(rgba(239,230,210,0.09) 1.25px, transparent 1.25px)',
                    backgroundSize: '10px 10px',
                  }}
                  className="border-4 border-[#EFE6D2] bg-[#171311] p-4 sm:p-5 flex flex-col gap-1.5"
                >
                  <p
                    data-journey-year
                    className="poster-display text-[40px] sm:text-[64px] leading-[0.95] text-[#F7C843] m-0"
                  >
                    {journeyStop.year}
                  </p>
                  <h2
                    id={`heading-${chapter.id}`}
                    className="poster-display text-[22px] sm:text-[28px] leading-[1.1] text-[#EFE6D2] m-0"
                  >
                    {journeyStop.title}
                  </h2>
                  <p className="poster-body text-[15px] sm:text-[18px] text-[#EFE6D2]/90 m-0 leading-snug">
                    {journeyStop.line1}
                    <br />
                    {journeyStop.line2}
                  </p>
                </motion.article>
              </AnimatePresence>
            </div>

            {/* 3 education milestone jump dots */}
            <div
              data-journey-dots
              aria-label="Journey milestones"
              className="flex flex-wrap items-center gap-2 pt-1"
            >
              {JOURNEY_COMIC_STOPS.map((stop, idx) => {
                const active = idx === activeJourneyStop;
                const passed = idx <= activeJourneyStop;
                return (
                  <button
                    key={stop.year}
                    type="button"
                    data-journey-dot={idx}
                    aria-label={`Jump to ${stop.year}: ${stop.title}`}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => onJumpJourneyStop(idx)}
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 poster-body text-[12px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                        : passed
                          ? 'border-[#F7C843]/70 bg-[#251E19] text-[#F7C843]'
                          : 'border-[#EFE6D2]/30 bg-[#15110F]/86 text-[#EFE6D2]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        active ? 'bg-[#15110F]' : passed ? 'bg-[#F7C843]' : 'bg-[#EFE6D2]/40'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">{stop.year}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : isProjectArea && projectFact ? (
          <>
            <div>
              <p className="poster-eyebrow text-[12px] sm:text-[14px] text-[#F7C843] m-0 mb-1 drop-shadow-[0_2px_6px_rgba(21,17,15,0.92)]">
                {chapter.eyebrow}
              </p>
              <h2
                id={`heading-${chapter.id}`}
                className="poster-display text-[clamp(34px,7.8vw,78px)] leading-[0.94] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
              >
                {projectFact.title}
              </h2>
              <p className="mt-2 poster-body text-[15px] sm:text-[19px] leading-[1.32] text-[#EFE6D2]/94 m-0 drop-shadow-[0_2px_10px_rgba(21,17,15,0.95)]">
                {chapter.oneLiner}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {chapter.readMoreTags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="border border-[#EFE6D2]/32 bg-[#15110F]/86 px-2.5 py-1 poster-body text-[13px] font-semibold text-[#EFE6D2]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Play button hidden cleanly until the game for that area is built — buttons arrive last! */}
            <div
              data-arrival-buttons
              style={{ opacity: 'var(--arrival-buttons, 1)' }}
              className="flex flex-wrap items-center gap-2 pt-1"
            >
              {hasGame && (
                <button
                  type="button"
                  data-area-play={chapter.id}
                  data-mine-play-btn={chapter.id === 'mine-minds' ? '' : undefined}
                  data-rythu-play-btn={chapter.id === 'rythuvani' ? '' : undefined}
                  data-nomad-play-btn={chapter.id === 'nomadcare' ? '' : undefined}
                  data-edu-play-btn={chapter.id === 'education-support' ? '' : undefined}
                  data-saree-play-btn={chapter.id === 'saree-try-on' ? '' : undefined}
                  onClick={
                    chapter.id === 'mine-minds'
                      ? onOpenMineGame
                      : chapter.id === 'rythuvani'
                        ? onOpenRythuGame
                        : chapter.id === 'nomadcare'
                          ? onOpenNomadGame
                          : chapter.id === 'education-support'
                            ? onOpenEduGame
                            : onOpenSareeGame
                  }
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-primary min-h-[50px] sm:min-h-[58px] px-5 sm:px-6 text-[15px]`}
                >
                  Play
                </button>
              )}
              {hasCaseStudy && (
                <button
                  type="button"
                  data-area-case-study={chapter.id}
                  data-mine-case-study-btn={chapter.id === 'mine-minds' ? '' : undefined}
                  data-rythu-case-study-btn={chapter.id === 'rythuvani' ? '' : undefined}
                  data-nomad-case-study-btn={chapter.id === 'nomadcare' ? '' : undefined}
                  data-edu-case-study-btn={chapter.id === 'education-support' ? '' : undefined}
                  data-saree-case-study-btn={chapter.id === 'saree-try-on' ? '' : undefined}
                  onClick={
                    chapter.id === 'mine-minds'
                      ? onOpenMineCaseStudy
                      : chapter.id === 'rythuvani'
                        ? onOpenRythuCaseStudy
                        : chapter.id === 'nomadcare'
                          ? onOpenNomadCaseStudy
                          : chapter.id === 'education-support'
                            ? onOpenEduCaseStudy
                            : onOpenSareeCaseStudy
                  }
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-secondary min-h-[50px] sm:min-h-[58px] px-4 sm:px-5 text-[14px]`}
                  style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
                >
                  Case study
                </button>
              )}
              {!hasCaseStudy && (
                <button
                  type="button"
                  data-read-more={chapter.id}
                  onClick={() => onOpenReadMore(chapter)}
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-secondary min-h-[50px] sm:min-h-[58px] px-4 sm:px-5 text-[14px]`}
                  style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
                >
                  Case study
                </button>
              )}
              <a
                href={projectFact.repoUrl}
                target="_blank"
                rel="noreferrer"
                data-area-github={chapter.id}
                className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-secondary no-underline min-h-[50px] sm:min-h-[58px] px-4 sm:px-5 text-[14px]`}
                style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
              >
                GitHub
              </a>
            </div>
          </>
        ) : (
          <>
            <div>
              <p className="poster-eyebrow text-[12px] sm:text-[14px] text-[#F7C843] m-0 mb-1 drop-shadow-[0_2px_6px_rgba(21,17,15,0.92)]">
                {chapter.eyebrow}
              </p>
              {isHome ? (
                <h1
                  id={`heading-${chapter.id}`}
                  className="poster-display text-[clamp(38px,10vw,92px)] leading-[0.94] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
                >
                  {chapter.heading}
                </h1>
              ) : (
                <h2
                  id={`heading-${chapter.id}`}
                  className="poster-display text-[clamp(38px,10vw,92px)] leading-[0.94] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.94)]"
                >
                  {chapter.heading}
                </h2>
              )}
              <p className="mt-1.5 sm:mt-2.5 poster-body text-[15px] sm:text-[20px] leading-[1.32] text-[#EFE6D2]/94 m-0 drop-shadow-[0_2px_10px_rgba(21,17,15,0.95)]">
                {chapter.oneLiner}
              </p>
            </div>

            {!isHome && !isExperienceOverview && !isAbout && !isSkills && !isOffDuty && !isContact && (
              <p className="poster-body text-[13px] sm:text-[15px] text-[#EFE6D2]/82 m-0 leading-snug bg-[#15110F]/72 border-l-2 border-[#E8862E] pl-3 py-1.5">
                {chapter.activityHint}
              </p>
            )}

            {isContact && (
              <div className="flex flex-wrap items-center gap-3 poster-body text-[13px] sm:text-[15px]">
                <a
                  href="mailto:silpikajattimyni@gmail.com"
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} text-[#F7C843] hover:text-[#EFE6D2] underline underline-offset-4 font-semibold`}
                >
                  Email
                </a>
                <a
                  href="https://linkedin.com/in/silpika-jattimyni"
                  target="_blank"
                  rel="noreferrer"
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} text-[#85E2D7] hover:text-[#F7C843] underline underline-offset-4 font-semibold`}
                >
                  LinkedIn
                </a>
                <a
                  href="https://github.com/Silpika29"
                  target="_blank"
                  rel="noreferrer"
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} text-[#85E2D7] hover:text-[#F7C843] underline underline-offset-4 font-semibold`}
                >
                  GitHub
                </a>
                <a
                  href="https://leetcode.com/u/Silpika_J"
                  target="_blank"
                  rel="noreferrer"
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} text-[#85E2D7] hover:text-[#F7C843] underline underline-offset-4 font-semibold`}
                >
                  LeetCode
                </a>
                {__HAS_RESUME_PDF__ && (
                  <a
                    href="/resume.pdf"
                    download
                    data-contact-resume
                    className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} text-[#F7C843] hover:text-[#EFE6D2] underline underline-offset-4 font-semibold`}
                  >
                    Resume
                  </a>
                )}
              </div>
            )}

            <div
              data-arrival-buttons
              style={{ opacity: 'var(--arrival-buttons, 1)' }}
              className="flex flex-wrap items-center gap-2.5 pt-1"
            >
              {isContact && (
                <>
                  <button
                    type="button"
                    data-contact-open-btn
                    onClick={onOpenContactModal}
                    className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-primary min-h-[56px] sm:min-h-[60px] px-5 text-[15px]`}
                  >
                    Send a postcard
                  </button>
                  {inOrbitEnding ? (
                    <button
                      type="button"
                      data-orbit-ride-again
                      onClick={() => {
                        onToggleOrbitEnding();
                        onJumpToChapter('home');
                      }}
                      className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-secondary min-h-[56px] sm:min-h-[60px] px-5 text-[15px]`}
                      style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
                    >
                      Ride again
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-orbit-ending-btn
                      onClick={onToggleOrbitEnding}
                      className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-secondary min-h-[56px] sm:min-h-[60px] px-5 text-[15px]`}
                      style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
                    >
                      Rise to orbit
                    </button>
                  )}
                </>
              )}
              {isOffDuty && (
                <button
                  type="button"
                  data-offduty-open-btn
                  onClick={onOpenOffDutyRide}
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-primary min-h-[56px] sm:min-h-[60px] px-6 text-[16px]`}
                >
                  Start night ride
                </button>
              )}
              {isAbout && (
                <>
                  <button
                    type="button"
                    data-about-hello-btn
                    onClick={() => onOpenAboutLaptop(false)}
                    className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-primary min-h-[60px] px-5 text-[15px]`}
                  >
                    Say hello to my laptop
                  </button>
                  <button
                    type="button"
                    data-about-just-show-btn
                    onClick={() => onOpenAboutLaptop(true)}
                    className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-secondary min-h-[60px] px-5 text-[15px]`}
                    style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
                  >
                    Just show me
                  </button>
                </>
              )}
              {!isAbout && !isSkills && !isOffDuty && !isContact && (
                <button
                  type="button"
                  data-read-more={chapter.id}
                  onClick={() => onOpenReadMore(chapter)}
                  className={`${visible ? 'pointer-events-auto' : 'pointer-events-none'} poster-btn-secondary min-h-[44px] sm:min-h-[48px] text-[14px] px-5`}
                  style={{ backgroundColor: 'rgba(21, 17, 15, 0.9)' }}
                >
                  Read more
                </button>
              )}
            </div>

            {isHome && (
              <div className="flex flex-col gap-1.5 pt-0.5 pointer-events-auto">
                <div className="flex flex-wrap items-center gap-1.5" aria-label="Interactive Home objects">
                  {(
                    [
                      { id: 'houses', label: homeHousesLit ? 'Houses · On' : 'Houses · Off' },
                      { id: 'gopuram', label: homeGopuramGlow ? 'Gopuram · Glow' : 'Gopuram' },
                      { id: 'sun', label: `Sky · ${homeSkyName}` },
                    ] as Array<{ id: HomeInteractTarget; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-home-obj-btn={item.id}
                      onFocus={() => onHomeHoverChange(item.id)}
                      onBlur={() => onHomeHoverChange(null)}
                      onMouseEnter={() => onHomeHoverChange(item.id)}
                      onMouseLeave={() => onHomeHoverChange(null)}
                      onClick={() => onHomeInteract(item.id)}
                      className="border border-[#F7C843]/45 bg-[#1B1613]/92 hover:bg-[#F7C843] hover:text-[#15110F] text-[#EFE6D2] px-2.5 py-1 poster-body text-[12px] font-semibold cursor-pointer transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {homeFactCard && (
                  <div
                    data-home-fact-card
                    role="status"
                    className="border border-[#F7C843]/70 bg-[#1B1613]/96 px-3 py-2 flex items-start justify-between gap-2 shadow-xl"
                  >
                    <div>
                      <p className="poster-eyebrow text-[10px] text-[#F7C843] m-0">{homeFactCard.title}</p>
                      <p className="poster-body text-[12.5px] sm:text-[13px] leading-snug text-[#EFE6D2] m-0 mt-0.5">
                        {homeFactCard.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss note"
                      onClick={onDismissHomeFact}
                      className="text-[#EFE6D2]/70 hover:text-[#F7C843] bg-transparent border-0 text-[16px] leading-none cursor-pointer px-1"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            )}

            {isAbout && (
              <div className="flex flex-col gap-1.5 pt-0.5 pointer-events-auto">
                <div className="flex flex-wrap items-center gap-1.5" aria-label="Interactive About desk objects">
                  {(
                    [
                      { id: 'laptop', label: 'Laptop' },
                      { id: 'lamp', label: aboutLampOn ? 'Lamp · On' : 'Lamp · Off' },
                      { id: 'tumbler', label: 'Tumbler · Steam' },
                    ] as Array<{ id: AboutInteractTarget; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-about-obj-btn={item.id}
                      onFocus={() => onAboutHoverChange(item.id)}
                      onBlur={() => onAboutHoverChange(null)}
                      onMouseEnter={() => onAboutHoverChange(item.id)}
                      onMouseLeave={() => onAboutHoverChange(null)}
                      onClick={() => onAboutInteract(item.id)}
                      className="border border-[#F7C843]/45 bg-[#1B1613]/92 hover:bg-[#F7C843] hover:text-[#15110F] text-[#EFE6D2] px-2.5 py-1 poster-body text-[12px] font-semibold cursor-pointer transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {aboutFactCard && (
                  <div
                    data-about-fact-card
                    role="status"
                    className="border border-[#F7C843]/70 bg-[#1B1613]/96 px-3 py-2 flex items-start justify-between gap-2 shadow-xl"
                  >
                    <div>
                      <p className="poster-eyebrow text-[10px] text-[#F7C843] m-0">{aboutFactCard.title}</p>
                      <p className="poster-body text-[12.5px] sm:text-[13px] leading-snug text-[#EFE6D2] m-0 mt-0.5">
                        {aboutFactCard.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Dismiss note"
                      onClick={onDismissAboutFact}
                      className="text-[#EFE6D2]/70 hover:text-[#F7C843] bg-transparent border-0 text-[16px] leading-none cursor-pointer px-1"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* 2-dot Experience Hub selector (identical pattern to Project City 5-dot selector) */}
        {inExperienceHub && (
          <div className="flex flex-col gap-2 pt-2 pointer-events-auto">
            <div
              data-experience-selector
              aria-label="Experience Hub areas"
              className="flex flex-wrap items-center gap-2"
            >
              {EXP_AREA_DOTS.map((dot) => {
                const active = chapter.id === dot.id;
                return (
                  <button
                    key={dot.id}
                    type="button"
                    data-exp-dot={dot.id}
                    aria-label={`Jump to ${dot.label}`}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => onJumpToChapter(dot.id)}
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-1 poster-body text-[12px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                        : 'border-[#EFE6D2]/30 bg-[#15110F]/86 text-[#EFE6D2] hover:border-[#F7C843]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${active ? 'bg-[#15110F]' : 'bg-[#F7C843]'}`}
                      aria-hidden="true"
                    />
                    <span>{dot.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 5-dot Project City selector + City Score total badge & Reset */}
        {inProjectCity && (
          <div className="flex flex-col gap-2 pt-2 pointer-events-auto">
            <div
              data-project-selector
              aria-label="Project City areas"
              className="flex flex-wrap items-center gap-2"
            >
              {AREA_DOTS.map((dot) => {
                const active = chapter.id === dot.id;
                const isScored =
                  dot.id === 'mine-minds' ||
                  dot.id === 'rythuvani' ||
                  dot.id === 'nomadcare' ||
                  dot.id === 'education-support' ||
                  dot.id === 'saree-try-on';
                const stars = isScored ? cityScore[dot.id as ScoredProjectId] : 0;
                return (
                  <button
                    key={dot.id}
                    type="button"
                    data-project-dot={dot.id}
                    aria-label={`Jump to ${dot.label}${isScored ? ` (${stars}/${MAX_STARS_PER_GAME} stars)` : ''}`}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => onJumpToChapter(dot.id)}
                    className={`inline-flex items-center gap-1.5 border px-2 py-1 poster-body text-[12px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F]'
                        : 'border-[#EFE6D2]/30 bg-[#15110F]/86 text-[#EFE6D2] hover:border-[#F7C843]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${active ? 'bg-[#15110F]' : 'bg-[#F7C843]'}`}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">{dot.label}</span>
                    {isScored && stars > 0 && (
                      <span
                        data-dot-stars={dot.id}
                        className={`hidden sm:inline text-[11px] font-bold ${active ? 'text-[#15110F]' : 'text-[#F7C843]'}`}
                      >
                        ★{stars}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                data-city-score-badge
                className="inline-flex items-center gap-1.5 border border-[#F7C843]/70 bg-[#15110F]/92 px-2.5 py-1 poster-body text-[13px] font-bold text-[#F7C843]"
              >
                <span aria-hidden="true">★</span>
                City Score {getTotalCityStars(cityScore)}/{TOTAL_MAX_CITY_STARS}
              </span>
              <button
                type="button"
                data-city-score-reset
                onClick={onResetCityScore}
                className="border border-[#EFE6D2]/30 bg-[#15110F]/90 hover:border-[#E0452F] hover:text-[#FF8573] text-[#EFE6D2]/85 px-2.5 py-1 poster-body text-[12px] font-semibold cursor-pointer transition-colors"
              >
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface ReadMoreDrawerProps {
  chapter: DioramaChapter | null;
  onClose: () => void;
}

export function ReadMoreDrawer({ chapter, onClose }: ReadMoreDrawerProps) {
  return (
    <AnimatePresence>
      {chapter && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="read-more-title"
          className="fixed inset-0 z-[95] flex items-end sm:items-stretch sm:justify-end"
        >
          <motion.button
            type="button"
            aria-label="Close details panel"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#0E0B0A]/72 border-0 cursor-pointer"
          />

          <motion.aside
            initial={{ y: 40, x: 0, opacity: 0 }}
            animate={{ y: 0, x: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:max-w-lg max-h-[82vh] sm:max-h-screen overflow-y-auto bg-[#15110F] border-t-2 sm:border-t-0 sm:border-l-2 border-[#E8862E] p-6 sm:p-8 flex flex-col gap-5 text-[#EFE6D2]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="poster-eyebrow text-[#F7C843] m-0 mb-1">
                  {chapter.eyebrow}
                </p>
                <h3
                  id="read-more-title"
                  className="poster-display text-[32px] sm:text-[38px] leading-[1.02] text-[#EFE6D2] m-0"
                >
                  {chapter.readMoreTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="border border-[#EFE6D2]/35 hover:border-[#F7C843] bg-[#1E1815] text-[#EFE6D2] hover:text-[#F7C843] px-3 py-1.5 poster-body text-[14px] font-semibold cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {chapter.readMoreParagraphs.map((p, idx) => (
                <p key={idx} className="poster-body text-[16px] leading-[1.58] text-[#EFE6D2]/90 m-0">
                  {p}
                </p>
              ))}
            </div>

            {chapter.readMoreBullets.length > 0 && (
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 poster-body text-[15px] leading-[1.45] text-[#EFE6D2]/92">
                {chapter.readMoreBullets.map((line, i) => (
                  <li key={i} className="pl-3.5 border-l-2 border-[#3E8C84]">
                    {line}
                  </li>
                ))}
              </ul>
            )}

            {chapter.id === 'projects' && (
              <div className="flex flex-col gap-3 pt-1">
                {VERIFIED_PROJECTS.map((proj) => (
                  <div key={proj.id} className="border border-[#EFE6D2]/22 bg-[#1E1815] p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="poster-display text-[22px] text-[#F7C843] m-0">{proj.title}</h4>
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="poster-body text-[13px] font-semibold text-[#3E8C84] hover:text-[#F7C843] underline"
                      >
                        GitHub
                      </a>
                    </div>
                    <p className="poster-body text-[14px] text-[#EFE6D2]/88 m-0 mt-1">
                      {proj.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFE6D2]/18">
              {chapter.readMoreTags.map((tag) => (
                <span
                  key={tag}
                  className="border border-[#EFE6D2]/28 bg-[#1E1815] px-2.5 py-1 poster-body text-[13px] font-semibold text-[#EFE6D2]/90"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
