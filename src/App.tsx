import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SITE_CONTENT } from './content';
import { IntroAudioEngine } from './components/introAudio';
import { ScrollKatanaIntro } from './components/ScrollKatanaIntro';
import {
  type CityScoreState,
  type ScoredProjectId,
  clearCityScore,
  getTotalCityStars,
  loadCityScore,
  saveCityScore,
} from './diorama/cityScore';
import { AboutLaptopModal } from './diorama/AboutLaptopModal';
import { BaDataCleanModal } from './diorama/BaDataCleanModal';
import { ChapterHud, ReadMoreDrawer } from './diorama/ChapterOverlay';
import { EducationSupportCaseStudyModal } from './diorama/EducationSupportCaseStudyModal';
import { EducationSupportGameModal } from './diorama/EducationSupportGameModal';
import {
  type ExperienceCaseId,
  ExperienceCaseStudyModal,
} from './diorama/ExperienceCaseStudyModal';
import type { NarlInteractTarget } from './diorama/islands/NarlCc0Pad';
import type { BaInteractTarget } from './diorama/islands/BaCc0Pad';
import { HOME_SKY_PRESETS, type HomeInteractTarget } from './diorama/islands/HomeIsland';
import { ABOUT_TRAIN_CARDS, type AboutCardId } from './diorama/aboutTrainData';
import { AboutPhotoLightbox } from './diorama/AboutPhotoLightbox';
import { BOOK_ORDER, type BookSpreadId } from './diorama/journeyBookData';
import { JourneyBookAudio } from './diorama/journeyBookAudio';
import {
  APPROVED_NARL_BULLETS,
  DIORAMA_CHAPTERS,
  type DioramaChapter,
  type DioramaChapterId,
} from './diorama/chapters';
import { MineMindsCaseStudyModal } from './diorama/MineMindsCaseStudyModal';
import { MineMindsGameModal } from './diorama/MineMindsGameModal';
import { NarlAnomalyModal } from './diorama/NarlAnomalyModal';
import { NomadCareCaseStudyModal } from './diorama/NomadCareCaseStudyModal';
import { NomadCareGameModal } from './diorama/NomadCareGameModal';
import {
  type OffDutyStyle,
  getBikeHex,
  getHelmetHex,
  loadOffDutyStyle,
  saveOffDutyStyle,
} from './diorama/offDutyData';
import { OffDutyAudio } from './diorama/offDutyAudio';
import { ChaiStallAudio } from './diorama/chaiStallAudio';
import type { ChaiInteractTarget } from './diorama/islands/ChaiStallIsland';
import { RythuVaniCaseStudyModal } from './diorama/RythuVaniCaseStudyModal';
import { RythuVaniGameModal } from './diorama/RythuVaniGameModal';
import { SareeTryOnCaseStudyModal } from './diorama/SareeTryOnCaseStudyModal';
import { SareeTryOnGameModal } from './diorama/SareeTryOnGameModal';
import { MAX_REACTOR_SLOTS, computeReaction } from './diorama/skillReactorData';
import { SkillReactorAudio } from './diorama/skillReactorAudio';
import { ChapterRail, NavBar } from './diorama/NavBar';
import { QuickView } from './diorama/QuickView';
import {
  detectWebGLSupport,
  useIsMobileViewport,
  useIsTabHidden,
  usePrefersReducedMotion,
} from './diorama/useWebGLSupport';
import { ISLAND_STATIONS } from './diorama/worldLayout';
import type { ScrollStateRef } from './diorama/DioramaCanvas';

const DioramaCanvas = lazy(() =>
  import('./diorama/DioramaCanvas').then((m) => ({
    default: m.DioramaCanvas,
  })),
);
const OffDutyRideModal = lazy(() =>
  import('./diorama/OffDutyRideModal').then((m) => ({
    default: m.OffDutyRideModal,
  })),
);
const OffDutyGarageModal = lazy(() =>
  import('./diorama/OffDutyGarageModal').then((m) => ({
    default: m.OffDutyGarageModal,
  })),
);

gsap.registerPlugin(ScrollTrigger);
// Prevent phone address-bar show/hide from stuttering or recalculating scroll trigger positions
ScrollTrigger.config({ ignoreMobileResize: true });

export function App() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const isHidden = useIsTabHidden();
  const isMobile = useIsMobileViewport();

  const [webglAvailable, setWebglAvailable] = useState<boolean>(() => detectWebGLSupport());
  const [quickViewManual, setQuickViewManual] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeId, setActiveId] = useState<DioramaChapterId>('home');
  const [inIntro, setInIntro] = useState(true);
  const [readMoreChapter, setReadMoreChapter] = useState<DioramaChapter | null>(null);
  const [narlModalOpen, setNarlModalOpen] = useState(false);
  const [narlDishPulse, setNarlDishPulse] = useState(0);
  const [narlAvatarWave, setNarlAvatarWave] = useState(0);
  const [narlHoveredTarget, setNarlHoveredTarget] = useState<NarlInteractTarget | null>(null);
  const [narlFactCard, setNarlFactCard] = useState<{ title: string; body: string } | null>(null);
  const narlHoverLabelRef = useRef<HTMLDivElement | null>(null);
  const [baModalOpen, setBaModalOpen] = useState(false);
  const [baTakeoffCount, setBaTakeoffCount] = useState(0);
  const [baRadarPulseCount, setBaRadarPulseCount] = useState(0);
  const [baHoveredTarget, setBaHoveredTarget] = useState<BaInteractTarget | null>(null);
  const [baFactCard, setBaFactCard] = useState<{ title: string; body: string } | null>(null);
  const baHoverLabelRef = useRef<HTMLDivElement | null>(null);
  const [homeHousesLit, setHomeHousesLit] = useState(true);
  const [homeGopuramGlow, setHomeGopuramGlow] = useState(false);
  const [homeSkyPreset, setHomeSkyPreset] = useState(0);
  const [homeHoveredTarget, setHomeHoveredTarget] = useState<HomeInteractTarget | null>(null);
  const [homeFactCard, setHomeFactCard] = useState<{ title: string; body: string } | null>(null);
  const homeHoverLabelRef = useRef<HTMLDivElement | null>(null);
  const [aboutFedCards, setAboutFedCards] = useState<AboutCardId[]>([]);
  const [aboutPulseCount, setAboutPulseCount] = useState(0);
  const [aboutActivePhotoId, setAboutActivePhotoId] = useState<number | null>(null);
  const aboutHoverLabelRef = useRef<HTMLDivElement | null>(null);
  const [journeySpread, setJourneySpread] = useState<BookSpreadId>('cover');
  const [journeyShowAll, setJourneyShowAll] = useState<boolean>(false);
  const [journeyS1BellCount, setJourneyS1BellCount] = useState(0);
  const [journeyBellRang, setJourneyBellRang] = useState(false);
  const [journeyS2WindowLit, setJourneyS2WindowLit] = useState(false);
  const [journeyS3CapCount, setJourneyS3CapCount] = useState(0);
  const [journeyS3CapTossed, setJourneyS3CapTossed] = useState(false);
  const journeyBookAudioRef = useRef<JourneyBookAudio | null>(null);
  const [expCaseId, setExpCaseId] = useState<ExperienceCaseId>(null);
  const [mineGameOpen, setMineGameOpen] = useState(false);
  const [mineCaseStudyOpen, setMineCaseStudyOpen] = useState(false);
  const [rythuGameOpen, setRythuGameOpen] = useState(false);
  const [rythuCaseStudyOpen, setRythuCaseStudyOpen] = useState(false);
  const [nomadGameOpen, setNomadGameOpen] = useState(false);
  const [nomadCaseStudyOpen, setNomadCaseStudyOpen] = useState(false);
  const [eduGameOpen, setEduGameOpen] = useState(false);
  const [eduCaseStudyOpen, setEduCaseStudyOpen] = useState(false);
  const [sareeGameOpen, setSareeGameOpen] = useState(false);
  const [sareeCaseStudyOpen, setSareeCaseStudyOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [aboutInstantReveal, setAboutInstantReveal] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [reactorPulse, setReactorPulse] = useState(0);
  const reactorAudioRef = useRef<SkillReactorAudio | null>(null);
  const [offDutyOpen, setOffDutyOpen] = useState(false);
  const [offDutyGarageOpen, setOffDutyGarageOpen] = useState(false);
  const [offDutyStyle, setOffDutyStyle] = useState<OffDutyStyle>(() => loadOffDutyStyle());
  const [offDutyEngineOn, setOffDutyEngineOn] = useState(false);
  const offDutyAudioRef = useRef<OffDutyAudio | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [postcardLaunched, setPostcardLaunched] = useState(false);
  const [inOrbitEnding, setInOrbitEnding] = useState(false);
  const [chaiChatOpen, setChaiChatOpen] = useState(false);
  const [chaiSeated, setChaiSeated] = useState(false);
  const [chaiPourCount, setChaiPourCount] = useState(0);
  const [chaiKettleCount, setChaiKettleCount] = useState(0);
  const [chaiRadioOn, setChaiRadioOn] = useState(false);
  const [chaiJarCount, setChaiJarCount] = useState(0);
  const [chaiDogCount, setChaiDogCount] = useState(0);
  const [chaiHornCount, setChaiHornCount] = useState(0);
  const [chaiDeliveredCount, setChaiDeliveredCount] = useState(0);
  const [chaiCopiedCount, setChaiCopiedCount] = useState(0);
  const chaiHoverLabelRef = useRef<HTMLDivElement | null>(null);
  const chaiAudioRef = useRef<ChaiStallAudio | null>(null);
  const chaiChatTimerRef = useRef<number | null>(null);
  const [cityScore, setCityScore] = useState<CityScoreState>(() => loadCityScore());
  const lastFocusedElRef = useRef<HTMLElement | null>(null);

  const [soundChoice, setSoundChoice] = useState<'pending' | 'sound' | 'silent'>(() => {
    if (prefersReducedMotion) return 'silent';
    try {
      const saved = window.localStorage.getItem('portfolio:soundChoice');
      if (saved === 'sound' || saved === 'silent') return saved;
    } catch {
      // ignore storage errors
    }
    return 'pending';
  });
  const [journeySoundHintVisible, setJourneySoundHintVisible] = useState(false);
  const journeySoundHintShownRef = useRef(false);
  const journeySoundHintTimerRef = useRef<number | null>(null);

  const canUseDiorama = webglAvailable && !prefersReducedMotion;
  const showQuickView = !canUseDiorama || quickViewManual;

  const trackRef = useRef<HTMLDivElement | null>(null);
  const introWrapRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const bikeTagRef = useRef<HTMLDivElement | null>(null);
  const panelWrapRef = useRef<HTMLDivElement | null>(null);
  const travelPillRef = useRef<HTMLDivElement | null>(null);
  const starLabelRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const lenisRef = useRef<Lenis | null>(null);
  const skipIntroRef = useRef<(() => void) | null>(null);
  const audioRef = useRef<IntroAudioEngine | null>(null);
  const scrollStateRef = useRef<ScrollStateRef>({
    rawProgress: 0,
    smoothedProgress: 0,
    smoothedRoadU: 0,
    activeIndex: 0,
    activeId: 'home',
  });

  const anyModalOpen =
    narlModalOpen ||
    baModalOpen ||
    Boolean(expCaseId) ||
    mineGameOpen ||
    mineCaseStudyOpen ||
    rythuGameOpen ||
    rythuCaseStudyOpen ||
    nomadGameOpen ||
    nomadCaseStudyOpen ||
    eduGameOpen ||
    eduCaseStudyOpen ||
    sareeGameOpen ||
    sareeCaseStudyOpen ||
    aboutModalOpen ||
    aboutActivePhotoId !== null ||
    offDutyOpen ||
    offDutyGarageOpen ||
    contactOpen ||
    Boolean(readMoreChapter);

  // Procedural intro audio engine (preserved from redesign)
  useEffect(() => {
    if (showQuickView) return;
    const engine = new IntroAudioEngine();
    audioRef.current = engine;

    const onVisibility = () => engine.handleVisibilityChange(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      engine.destroy();
      audioRef.current = null;
    };
  }, [showQuickView]);

  const handleChooseSound = useCallback((withSound: boolean) => {
    const next = withSound ? 'sound' : 'silent';
    setSoundChoice(next);
    try {
      window.localStorage.setItem('portfolio:soundChoice', next);
    } catch {
      // ignore storage errors
    }
    journeyBookAudioRef.current?.setEnabled(withSound);
    reactorAudioRef.current?.setEnabled(withSound);
    offDutyAudioRef.current?.setEnabled(withSound);
    if (withSound) {
      setJourneySoundHintVisible(false);
      audioRef.current?.start();
      journeyBookAudioRef.current?.unlock();
      reactorAudioRef.current?.unlock();
      offDutyAudioRef.current?.unlock();
    } else {
      audioRef.current?.setMuted(true);
    }
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundChoice((prev) => {
      const next = prev === 'sound' ? 'silent' : 'sound';
      const on = next === 'sound';
      try {
        window.localStorage.setItem('portfolio:soundChoice', next);
      } catch {
        // ignore storage errors
      }
      journeyBookAudioRef.current?.setEnabled(on);
      reactorAudioRef.current?.setEnabled(on);
      offDutyAudioRef.current?.setEnabled(on);
      if (on) {
        setJourneySoundHintVisible(false);
        audioRef.current?.setMuted(false);
        journeyBookAudioRef.current?.unlock();
        reactorAudioRef.current?.unlock();
        offDutyAudioRef.current?.unlock();
      } else {
        audioRef.current?.setMuted(true);
      }
      return next;
    });
  }, []);

  // Show a gentle 4-second hint on the FIRST visit to Journey while muted (never turns sound on!)
  useEffect(() => {
    if (inIntro || activeId !== 'journey') {
      setJourneySoundHintVisible(false);
      return;
    }
    if (soundChoice === 'sound') {
      setJourneySoundHintVisible(false);
      return;
    }
    if (journeySoundHintShownRef.current) return;
    journeySoundHintShownRef.current = true;
    setJourneySoundHintVisible(true);
    journeySoundHintTimerRef.current = window.setTimeout(() => {
      setJourneySoundHintVisible(false);
    }, 4000);
    return () => {
      if (journeySoundHintTimerRef.current !== null) {
        window.clearTimeout(journeySoundHintTimerRef.current);
        journeySoundHintTimerRef.current = null;
      }
    };
  }, [activeId, inIntro, soundChoice]);

  useEffect(() => {
    const ba = new JourneyBookAudio();
    const ra = new SkillReactorAudio();
    const oa = new OffDutyAudio();
    const ca = new ChaiStallAudio();
    journeyBookAudioRef.current = ba;
    reactorAudioRef.current = ra;
    offDutyAudioRef.current = oa;
    chaiAudioRef.current = ca;
    const onVis = () => {
      if (document.hidden) {
        oa.stopEngine();
        ca.stopRadio();
        setOffDutyEngineOn(false);
        setChaiRadioOn(false);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (chaiChatTimerRef.current !== null) window.clearTimeout(chaiChatTimerRef.current);
      ba.destroy();
      ra.destroy();
      oa.destroy();
      ca.destroy();
      journeyBookAudioRef.current = null;
      reactorAudioRef.current = null;
      offDutyAudioRef.current = null;
      chaiAudioRef.current = null;
    };
  }, []);

  useEffect(() => {
    journeyBookAudioRef.current?.setEnabled(soundChoice === 'sound');
    reactorAudioRef.current?.setEnabled(soundChoice === 'sound');
    offDutyAudioRef.current?.setEnabled(soundChoice === 'sound');
    chaiAudioRef.current?.setEnabled(soundChoice === 'sound');
    if (soundChoice !== 'sound') setChaiRadioOn(false);
  }, [soundChoice]);

  useEffect(() => {
    if (activeId !== 'off-duty' && offDutyEngineOn) {
      offDutyAudioRef.current?.stopEngine();
      setOffDutyEngineOn(false);
    }
    if (activeId !== 'contact' && chaiRadioOn) {
      chaiAudioRef.current?.stopRadio();
      setChaiRadioOn(false);
    }
  }, [activeId, offDutyEngineOn, chaiRadioOn]);

  // Follow pointer for Chai Stall floating hover label
  useEffect(() => {
    if (activeId !== 'contact') return;
    const onMove = (e: PointerEvent) => {
      const el = chaiHoverLabelRef.current;
      if (el) {
        el.style.transform = `translate3d(${e.clientX + 14}px, ${e.clientY - 28}px, 0)`;
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [activeId]);

  const handleChaiSitWithMe = useCallback(() => {
    setChaiSeated(true);
    setChaiPourCount((c) => c + 1);
    chaiAudioRef.current?.playPour();
    if (chaiChatTimerRef.current !== null) window.clearTimeout(chaiChatTimerRef.current);
    chaiChatTimerRef.current = window.setTimeout(() => {
      setChaiChatOpen(true);
    }, prefersReducedMotion ? 0 : 120); // always opens cleanly within 1s!
  }, [prefersReducedMotion]);

  const handleChaiInteract = useCallback(
    (target: ChaiInteractTarget) => {
      if (target === 'seat') {
        handleChaiSitWithMe();
        return;
      }
      if (target === 'kettle') {
        setChaiKettleCount((c) => c + 1);
        chaiAudioRef.current?.playWhistle();
        return;
      }
      if (target === 'radio') {
        const playing = chaiAudioRef.current?.toggleRadio() ?? false;
        setChaiRadioOn(playing);
        return;
      }
      if (target === 'jar') {
        setChaiJarCount((c) => c + 1);
        chaiAudioRef.current?.playBiscuitPop();
        return;
      }
      if (target === 'dog') {
        setChaiDogCount((c) => c + 1);
        chaiAudioRef.current?.playDogWag();
        return;
      }
      if (target === 'bike') {
        setChaiHornCount((c) => c + 1);
        chaiAudioRef.current?.playHorn();
        return;
      }
      if (target === 'postbox') {
        const addr = SITE_CONTENT.contact.email;
        void navigator.clipboard?.writeText(addr).catch(() => {});
        setChaiCopiedCount((c) => c + 1);
      }
    },
    [handleChaiSitWithMe],
  );

  const handleOffDutyToggleEngine = useCallback(() => {
    setOffDutyEngineOn((prev) => {
      const next = !prev;
      const oa = offDutyAudioRef.current;
      if (oa) {
        oa.unlock();
        if (next) {
          oa.startEngine();
          oa.updateEngine(0.08, 1);
        } else {
          oa.stopEngine();
        }
      }
      return next;
    });
  }, []);

  const handleOffDutyHorn = useCallback(() => {
    offDutyAudioRef.current?.unlock();
    offDutyAudioRef.current?.playHorn();
  }, []);

  const handleOffDutyChangeBikeColor = useCallback((id: string) => {
    setOffDutyStyle((prev) => {
      const next = { ...prev, bikeColorId: id };
      saveOffDutyStyle(next);
      return next;
    });
  }, []);

  const handleOffDutyChangeHelmetColor = useCallback((id: string) => {
    setOffDutyStyle((prev) => {
      const next = { ...prev, helmetColorId: id };
      saveOffDutyStyle(next);
      return next;
    });
  }, []);

  const handleRegisterSkip = useCallback((fn: () => void) => {
    skipIntroRef.current = fn;
  }, []);

  const handleActiveChapterChange = useCallback((idx: number, id: DioramaChapterId) => {
    setActiveIndex(idx);
    setActiveId(id);
  }, []);

  const handleCloseMineGame = useCallback(() => setMineGameOpen(false), []);
  const handleCloseRythuGame = useCallback(() => setRythuGameOpen(false), []);
  const handleCloseNomadGame = useCallback(() => setNomadGameOpen(false), []);
  const handleCloseEduGame = useCallback(() => setEduGameOpen(false), []);
  const handleCloseSareeGame = useCallback(() => setSareeGameOpen(false), []);
  const handleCloseSareeCase = useCallback(() => setSareeCaseStudyOpen(false), []);
  const handleOpenAboutLaptop = useCallback((instant: boolean) => {
    setAboutInstantReveal(instant);
    setAboutModalOpen(true);
  }, []);
  const handleCloseAboutLaptop = useCallback(() => setAboutModalOpen(false), []);
  const handleNarlInteract = useCallback((target: NarlInteractTarget) => {
    if (target === 'dish') {
      setNarlDishPulse((c) => c + 1);
      setNarlFactCard({
        title: 'Signal sent',
        body: 'Radar dish pulsed a signal upward toward the orbiting satellite.',
      });
    } else if (target === 'screens') {
      setNarlModalOpen(true);
    } else if (target === 'satellite') {
      setNarlFactCard({
        title: 'NARL, ISRO · Verified fact',
        body: APPROVED_NARL_BULLETS[0],
      });
    } else if (target === 'avatar') {
      setNarlAvatarWave((c) => c + 1);
      setNarlFactCard({
        title: 'Silpika Jattimyni · Role',
        body: 'AI/ML Research Intern at NARL, ISRO (Jun 2025 – Jul 2025).',
      });
    }
  }, []);
  const handleBaInteract = useCallback((target: BaInteractTarget) => {
    if (target === 'plane') {
      setBaTakeoffCount((c) => c + 1);
      setBaFactCard({
        title: 'Takeoff cleared',
        body: 'Plane departing on runway circuit — British Airways virtual experience program (Forage, Dec 2024).',
      });
    } else if (target === 'radar') {
      setBaRadarPulseCount((c) => c + 1);
      setBaFactCard({
        title: 'Tower radar sweep',
        body: 'Control tower radar active — monitoring the runway. Task: cleaned 1,000+ records using Python and Pandas.',
      });
    } else if (target === 'desk') {
      setBaModalOpen(true);
    }
  }, []);
  const handleHomeInteract = useCallback((target: HomeInteractTarget) => {
    if (target === 'houses') {
      setHomeHousesLit((prev) => {
        const next = !prev;
        setHomeFactCard({
          title: 'Seven hills town',
          body: next ? 'Town house windows lit in a warm wave.' : 'Town lights dimmed for a quiet night view.',
        });
        return next;
      });
    } else if (target === 'gopuram') {
      setHomeGopuramGlow((prev) => {
        const next = !prev;
        setHomeFactCard({
          title: 'Gopuram aura',
          body: next ? 'Soft golden glow illuminated around the 7-tier gopuram.' : 'Gopuram returned to standard night lighting.',
        });
        return next;
      });
    } else if (target === 'sun') {
      setHomeSkyPreset((prev) => {
        const next = (prev + 1) % HOME_SKY_PRESETS.length;
        setHomeFactCard({
          title: `Sky · ${HOME_SKY_PRESETS[next].name}`,
          body: 'Tap the sun again to cycle between Warm night, Golden dusk, and Starry indigo.',
        });
        return next;
      });
    }
  }, []);
  const handleAboutFeedCard = useCallback((id: AboutCardId) => {
    setAboutFedCards((prev) => {
      if (prev.includes(id)) return prev;
      setAboutPulseCount((c) => c + 1);
      return [...prev, id];
    });
  }, []);
  const handleAboutFeedNext = useCallback(() => {
    setAboutFedCards((prev) => {
      const next = ABOUT_TRAIN_CARDS.find((c) => !prev.includes(c.id));
      if (!next) return prev;
      setAboutPulseCount((c) => c + 1);
      return [...prev, next.id];
    });
  }, []);
  const handleAboutReadAll = useCallback(() => {
    setAboutFedCards(ABOUT_TRAIN_CARDS.map((c) => c.id));
    setAboutPulseCount((c) => c + 1);
  }, []);
  const handleAboutReset = useCallback(() => {
    setAboutFedCards([]);
  }, []);

  const handleJourneyOpenBook = useCallback(() => {
    journeyBookAudioRef.current?.unlock();
    setJourneyShowAll(false);
    setJourneySpread('s1');
  }, []);

  const handleJourneyPrevSpread = useCallback(() => {
    journeyBookAudioRef.current?.unlock();
    setJourneyShowAll(false);
    setJourneySpread((prev) => {
      const i = BOOK_ORDER.indexOf(prev);
      return i > 0 ? BOOK_ORDER[i - 1] : prev;
    });
  }, []);

  const handleJourneyNextSpread = useCallback(() => {
    journeyBookAudioRef.current?.unlock();
    setJourneyShowAll(false);
    setJourneySpread((prev) => {
      const i = BOOK_ORDER.indexOf(prev);
      return i >= 0 && i < BOOK_ORDER.length - 1 ? BOOK_ORDER[i + 1] : prev;
    });
  }, []);

  const handleJourneySetSpread = useCallback((target: BookSpreadId) => {
    journeyBookAudioRef.current?.unlock();
    setJourneyShowAll(false);
    setJourneySpread(target);
  }, []);

  const handleJourneyPullTab = useCallback((id: 's1' | 's2' | 's3') => {
    journeyBookAudioRef.current?.unlock();
    if (id === 's1') {
      journeyBookAudioRef.current?.playBell();
      setJourneyS1BellCount((c) => c + 1);
      setJourneyBellRang(true);
    } else if (id === 's2') {
      journeyBookAudioRef.current?.playSwitch();
      setJourneyS2WindowLit((lit) => !lit);
    } else if (id === 's3') {
      journeyBookAudioRef.current?.playCapToss();
      setJourneyS3CapCount((c) => c + 1);
      setJourneyS3CapTossed(true);
    }
  }, []);

  const handleJourneyShowAll = useCallback(() => {
    setJourneyShowAll(true);
  }, []);

  const handleJourneyCloseShowAll = useCallback(() => {
    setJourneyShowAll(false);
  }, []);

  // Keyboard ArrowRight / ArrowLeft turn pages across ALL 5 spreads when parked on Journey
  useEffect(() => {
    if (inIntro || activeId !== 'journey' || anyModalOpen || journeyShowAll) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLAnchorElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleJourneyNextSpread();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleJourneyPrevSpread();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeId, anyModalOpen, handleJourneyNextSpread, handleJourneyPrevSpread, inIntro, journeyShowAll]);

  // Keyboard shortcuts 1-5 feed data cards when parked on About with no modal open
  useEffect(() => {
    if (inIntro || activeId !== 'about' || anyModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < ABOUT_TRAIN_CARDS.length) {
        handleAboutFeedCard(ABOUT_TRAIN_CARDS[idx].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeId, anyModalOpen, handleAboutFeedCard, inIntro]);
  const handleToggleSkill = useCallback((skill: string) => {
    reactorAudioRef.current?.unlock();
    setSelectedSkills((prev) => {
      if (prev.includes(skill)) {
        reactorAudioRef.current?.playPick();
        return prev.filter((s) => s !== skill);
      }
      if (prev.length >= MAX_REACTOR_SLOTS) return prev;
      reactorAudioRef.current?.playPick();
      reactorAudioRef.current?.playDrop();
      reactorAudioRef.current?.playBubbling();
      const next = [...prev, skill];
      if (computeReaction(next).exact.length > 0) {
        window.setTimeout(() => reactorAudioRef.current?.playCrystal(), 180);
      }
      setReactorPulse((p) => p + 1);
      return next;
    });
  }, []);
  const handleApplySkillPreset = useCallback((skills: string[]) => {
    reactorAudioRef.current?.unlock();
    reactorAudioRef.current?.playDrop();
    reactorAudioRef.current?.playBubbling();
    const clamped = skills.slice(0, MAX_REACTOR_SLOTS);
    setSelectedSkills(clamped);
    setReactorPulse((p) => p + 1);
    if (computeReaction(clamped).exact.length > 0) {
      window.setTimeout(() => reactorAudioRef.current?.playCrystal(), 220);
    }
  }, []);
  const handleClearSkills = useCallback(() => {
    reactorAudioRef.current?.unlock();
    reactorAudioRef.current?.playPick();
    setSelectedSkills([]);
  }, []);

  // Save & restore trigger focus across modal open/close for keyboard accessibility
  useEffect(() => {
    if (anyModalOpen && !lastFocusedElRef.current) {
      if (document.activeElement instanceof HTMLElement) {
        lastFocusedElRef.current = document.activeElement;
      }
    } else if (!anyModalOpen && lastFocusedElRef.current) {
      const target = lastFocusedElRef.current;
      lastFocusedElRef.current = null;
      window.setTimeout(() => {
        if (target.isConnected) target.focus({ preventScroll: true });
      }, 30);
    }
  }, [anyModalOpen]);

  const handleRecordCityStars = useCallback((id: ScoredProjectId, stars: number) => {
    setCityScore((prev) => {
      if (stars <= prev[id]) return prev;
      const next: CityScoreState = { ...prev, [id]: stars };
      saveCityScore(next);
      return next;
    });
  }, []);

  const handleRecordMineStars = useCallback(
    (stars: number) => handleRecordCityStars('mine-minds', stars),
    [handleRecordCityStars],
  );
  const handleRecordRythuStars = useCallback(
    (stars: number) => handleRecordCityStars('rythuvani', stars),
    [handleRecordCityStars],
  );
  const handleRecordNomadStars = useCallback(
    (stars: number) => handleRecordCityStars('nomadcare', stars),
    [handleRecordCityStars],
  );
  const handleRecordEduStars = useCallback(
    (stars: number) => handleRecordCityStars('education-support', stars),
    [handleRecordCityStars],
  );
  const handleRecordSareeStars = useCallback(
    (stars: number) => handleRecordCityStars('saree-try-on', stars),
    [handleRecordCityStars],
  );

  const handleResetCityScore = useCallback(() => {
    setCityScore(clearCityScore());
  }, []);

  const handleContextLost = useCallback(() => {
    setWebglAvailable(false);
  }, []);

  // Wire Lenis + GSAP ScrollTrigger scrub driving the single 3D camera spline
  useEffect(() => {
    if (showQuickView) {
      setInIntro(false);
      return;
    }

    const track = trackRef.current;
    const introWrap = introWrapRef.current;
    if (!track) return;

    // Reset raw progress cleanly when returning from Quick View
    const syncProgress = (p: number) => {
      const clamped = Math.max(0, Math.min(1, p));
      scrollStateRef.current.rawProgress = clamped;
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${clamped})`;
      }
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => syncProgress(self.progress),
        onRefresh: (self) => syncProgress(self.progress),
      });

      if (introWrap) {
        ScrollTrigger.create({
          trigger: introWrap,
          start: 'top top',
          end: 'bottom top+=120',
          onLeave: () => setInIntro(false),
          onEnterBack: () => setInIntro(true),
          onRefresh: (self) => setInIntro(self.progress < 0.99),
        });
      }
    }, trackRef);

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 1.0,
    });
    lenisRef.current = lenis;

    const handleLenisScroll = () => ScrollTrigger.update();
    lenis.on('scroll', handleLenisScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Pause Lenis loop nicely when tab hidden
    const onVis = () => {
      if (document.hidden) lenis.stop();
      else if (document.body.style.overflow !== 'hidden') lenis.start();
    };
    document.addEventListener('visibilitychange', onVis);

    ScrollTrigger.refresh();

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      gsap.ticker.remove(onTick);
      lenis.off('scroll', handleLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
      ctx.revert();
    };
  }, [showQuickView]);

  // Lock scroll cleanly while any game/modal/drawer is open; closing causes zero jump
  useEffect(() => {
    const lenis = lenisRef.current;
    if (anyModalOpen) {
      document.body.style.overflow = 'hidden';
      lenis?.stop();
    } else {
      document.body.style.overflow = '';
      if (!document.hidden) lenis?.start();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [anyModalOpen]);

  // Global always-mounted Escape handler so modals close immediately even right after opening
  useEffect(() => {
    if (!anyModalOpen) return;
    const onGlobalEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.code !== 'Escape') return;
      e.preventDefault();
      if (mineGameOpen) setMineGameOpen(false);
      else if (rythuGameOpen) setRythuGameOpen(false);
      else if (nomadGameOpen) setNomadGameOpen(false);
      else if (eduGameOpen) setEduGameOpen(false);
      else if (sareeGameOpen) setSareeGameOpen(false);
      else if (narlModalOpen) setNarlModalOpen(false);
      else if (baModalOpen) setBaModalOpen(false);
      else if (expCaseId) setExpCaseId(null);
      else if (mineCaseStudyOpen) setMineCaseStudyOpen(false);
      else if (rythuCaseStudyOpen) setRythuCaseStudyOpen(false);
      else if (nomadCaseStudyOpen) setNomadCaseStudyOpen(false);
      else if (eduCaseStudyOpen) setEduCaseStudyOpen(false);
      else if (sareeCaseStudyOpen) setSareeCaseStudyOpen(false);
      else if (aboutActivePhotoId !== null) setAboutActivePhotoId(null);
      else if (aboutModalOpen) setAboutModalOpen(false);
      else if (offDutyOpen) setOffDutyOpen(false);
      else if (offDutyGarageOpen) setOffDutyGarageOpen(false);
      else if (contactOpen) setContactOpen(false);
      else if (readMoreChapter) setReadMoreChapter(null);
    };
    window.addEventListener('keydown', onGlobalEscape, true);
    return () => window.removeEventListener('keydown', onGlobalEscape, true);
  }, [
    aboutModalOpen,
    anyModalOpen,
    baModalOpen,
    contactOpen,
    eduCaseStudyOpen,
    eduGameOpen,
    expCaseId,
    mineCaseStudyOpen,
    mineGameOpen,
    narlModalOpen,
    nomadCaseStudyOpen,
    nomadGameOpen,
    offDutyOpen,
    offDutyGarageOpen,
    readMoreChapter,
    rythuCaseStudyOpen,
    rythuGameOpen,
    sareeCaseStudyOpen,
    sareeGameOpen,
  ]);

  const handleSkipIntro = useCallback(() => {
    audioRef.current?.stopAndFade(0.35);
    // Never turn sound on by itself: skipping from 'pending' keeps sound muted ('silent')!
    setSoundChoice((prev) => {
      if (prev !== 'pending') return prev;
      try {
        window.localStorage.setItem('portfolio:soundChoice', 'silent');
      } catch {
        // ignore
      }
      return 'silent';
    });
    const homeEl = document.getElementById('chapter-home');
    if (homeEl && lenisRef.current) {
      lenisRef.current.scrollTo(homeEl, { offset: 0, immediate: true });
    } else if (skipIntroRef.current) {
      skipIntroRef.current();
    } else if (homeEl) {
      homeEl.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
    ScrollTrigger.update();
    setInIntro(false);
  }, []);

  // Fast < 1.2s camera flight to any chapter station on the spline
  const handleJumpToChapter = useCallback((chapterId: DioramaChapterId) => {
    audioRef.current?.stopAndFade(0.3);
    const station = ISLAND_STATIONS.find((s) => s.id === chapterId);
    const track = trackRef.current;
    if (!station || !track) return;

    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(0, track.offsetHeight - window.innerHeight);
    const targetY = trackTop + station.jumpProgress * scrollable;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 0.95 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
    setInIntro(false);
  }, []);

  const handleNextFromMine = useCallback(() => {
    setMineGameOpen(false);
    window.setTimeout(() => handleJumpToChapter('rythuvani'), 60);
  }, [handleJumpToChapter]);

  const handleNextFromRythu = useCallback(() => {
    setRythuGameOpen(false);
    window.setTimeout(() => handleJumpToChapter('nomadcare'), 60);
  }, [handleJumpToChapter]);

  const handleNextFromNomad = useCallback(() => {
    setNomadGameOpen(false);
    window.setTimeout(() => handleJumpToChapter('education-support'), 60);
  }, [handleJumpToChapter]);

  const handleNextFromEdu = useCallback(() => {
    setEduGameOpen(false);
    window.setTimeout(() => handleJumpToChapter('saree-try-on'), 60);
  }, [handleJumpToChapter]);

  const handleNextFromSaree = useCallback(() => {
    setSareeGameOpen(false);
    window.setTimeout(() => handleJumpToChapter('skills'), 60);
  }, [handleJumpToChapter]);

  const handleToggleQuickView = useCallback(() => {
    setReadMoreChapter(null);
    setQuickViewManual((prev) => !prev);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const quickViewReason = !webglAvailable
    ? 'WebGL is unavailable in this browser, so Quick View is shown for fast access.'
    : prefersReducedMotion
      ? 'Reduced motion is enabled on your device, so Quick View is shown automatically.'
      : null;

  return (
    <MotionConfig reducedMotion="user">
      <a href={showQuickView ? '#quick-view' : '#chapter-home'} className="skip-link">
        {SITE_CONTENT.skipToContentLabel}
      </a>

      {/* Always-visible recruiter navigation (hidden during intro & inside full-screen games/modals) */}
      {(showQuickView || (!inIntro && !anyModalOpen)) && (
        <NavBar
          activeId={activeId}
          quickViewOpen={showQuickView}
          canUseDiorama={canUseDiorama}
          inIntro={inIntro}
          soundEnabled={soundChoice === 'sound'}
          onToggleSound={handleToggleSound}
          onJumpToChapter={handleJumpToChapter}
          onSkipIntro={handleSkipIntro}
          onToggleQuickView={handleToggleQuickView}
        />
      )}

      {journeySoundHintVisible && !showQuickView && !inIntro && activeId === 'journey' && (
        <div
          data-journey-sound-hint
          role="status"
          className="fixed top-16 right-3 sm:right-7 z-[79] pointer-events-none select-none bg-[#15110F]/95 border border-[#F7C843]/75 text-[#F7C843] px-3 py-1.5 poster-body text-[12px] sm:text-[13px] font-semibold shadow-lg"
        >
          Turn on sound for page turns ↑
        </div>
      )}

      {showQuickView ? (
        <QuickView
          reasonMessage={quickViewReason}
          canReturnToDiorama={canUseDiorama}
          onReturnToDiorama={handleToggleQuickView}
        />
      ) : (
        <>
          {/* Single continuous lazy-loaded WebGL diorama canvas (pauses when tab hidden or modal open!) */}
          <Suspense fallback={null}>
            <DioramaCanvas
              scrollStateRef={scrollStateRef}
              bikeTagRef={bikeTagRef}
              panelWrapRef={panelWrapRef}
              travelPillRef={travelPillRef}
              activeIndex={activeIndex}
              selectedSkills={selectedSkills}
              reactorPulse={reactorPulse}
              reactorReducedMotion={prefersReducedMotion}
              onNarlInteract={handleNarlInteract}
              narlDishPulse={narlDishPulse}
              narlAvatarWave={narlAvatarWave}
              narlHoverLabelRef={narlHoverLabelRef}
              narlHoveredTarget={narlHoveredTarget}
              onNarlHoverChange={setNarlHoveredTarget}
              onBaInteract={handleBaInteract}
              baTakeoffCount={baTakeoffCount}
              baRadarPulseCount={baRadarPulseCount}
              baHoverLabelRef={baHoverLabelRef}
              baHoveredTarget={baHoveredTarget}
              onBaHoverChange={setBaHoveredTarget}
              homeHousesLit={homeHousesLit}
              homeGopuramGlow={homeGopuramGlow}
              homeSkyPreset={homeSkyPreset}
              homeHoveredTarget={homeHoveredTarget}
              homeHoverLabelRef={homeHoverLabelRef}
              onHomeInteract={handleHomeInteract}
              onHomeHoverChange={setHomeHoveredTarget}
              aboutFedCards={aboutFedCards}
              aboutPulseCount={aboutPulseCount}
              aboutHoverLabelRef={aboutHoverLabelRef}
              onAboutFeedNext={handleAboutFeedNext}
              onAboutOpenPhoto={setAboutActivePhotoId}
              journeySpread={journeySpread}
              journeyReducedMotion={prefersReducedMotion}
              journeyS1BellCount={journeyS1BellCount}
              journeyS2WindowLit={journeyS2WindowLit}
              journeyS3CapCount={journeyS3CapCount}
              journeyBookAudioRef={journeyBookAudioRef}
              onJourneySetSpread={handleJourneySetSpread}
              onJourneyPullTab={handleJourneyPullTab}
              offDutyBikeColorHex={getBikeHex(offDutyStyle.bikeColorId)}
              offDutyHelmetColorHex={getHelmetHex(offDutyStyle.helmetColorId)}
              offDutyEngineOn={offDutyEngineOn}
              onOffDutyTapBike={handleOffDutyToggleEngine}
              chaiSeated={chaiSeated}
              chaiPourCount={chaiPourCount}
              chaiKettleCount={chaiKettleCount}
              chaiRadioOn={chaiRadioOn}
              chaiJarCount={chaiJarCount}
              chaiDogCount={chaiDogCount}
              chaiHornCount={chaiHornCount}
              chaiDeliveredCount={chaiDeliveredCount}
              chaiReducedMotion={prefersReducedMotion}
              chaiHoverLabelRef={chaiHoverLabelRef}
              onChaiInteract={handleChaiInteract}
              canvasInteractive={!inIntro && !anyModalOpen && (activeId === 'home' || activeId === 'narl' || activeId === 'ba' || activeId === 'about' || activeId === 'journey' || activeId === 'off-duty' || activeId === 'contact')}
              postcardLaunched={postcardLaunched}
              inOrbitEnding={inOrbitEnding}
              onActiveChapterChange={handleActiveChapterChange}
              onJourneyStopChange={() => {}}
              isHidden={isHidden || anyModalOpen}
              isModalOpen={anyModalOpen}
              isMobile={isMobile}
              onContextLost={handleContextLost}
            />
          </Suspense>

          {/* Real-HTML constellation star labels floating above the observatory dome */}
          {!inIntro && activeId === 'skills' && (
            <div className="fixed inset-0 z-[26] pointer-events-none select-none" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  ref={(el) => {
                    starLabelRefs.current[i] = el;
                  }}
                  data-constellation-label={i}
                  style={{ opacity: 0, transition: 'opacity 180ms ease' }}
                  className="fixed top-0 left-0 px-2 py-0.5 bg-[#15110F]/92 border border-[#F7C843] text-[#FFD447] poster-body text-[12px] font-bold tracking-wide whitespace-nowrap shadow-md"
                >
                  {selectedSkills[i] ?? ''}
                </div>
              ))}
            </div>
          )}

          {/* Floating hover label for interactive CC0 NARL objects */}
          {!inIntro && activeId === 'narl' && (
            <div
              ref={narlHoverLabelRef}
              data-narl-hover-label
              aria-hidden="true"
              style={{ opacity: 0, transition: 'opacity 140ms ease' }}
              className="fixed top-0 left-0 z-[27] pointer-events-none select-none px-2.5 py-1 bg-[#15110F]/94 border border-[#F7C843] text-[#FFD447] poster-body text-[12px] font-bold tracking-wide whitespace-nowrap shadow-lg"
            />
          )}

          {/* Floating hover label for interactive CC0 British Airways objects */}
          {!inIntro && activeId === 'ba' && (
            <div
              ref={baHoverLabelRef}
              data-ba-hover-label
              aria-hidden="true"
              style={{ opacity: 0, transition: 'opacity 140ms ease' }}
              className="fixed top-0 left-0 z-[27] pointer-events-none select-none px-2.5 py-1 bg-[#15110F]/94 border border-[#F7C843] text-[#FFD447] poster-body text-[12px] font-bold tracking-wide whitespace-nowrap shadow-lg"
            />
          )}

          {/* Floating hover label for interactive Home objects */}
          {!inIntro && activeId === 'home' && (
            <div
              ref={homeHoverLabelRef}
              data-home-hover-label
              aria-hidden="true"
              style={{ opacity: 0, transition: 'opacity 140ms ease' }}
              className="fixed top-0 left-0 z-[27] pointer-events-none select-none px-2.5 py-1 bg-[#15110F]/94 border border-[#F7C843] text-[#FFD447] poster-body text-[12px] font-bold tracking-wide whitespace-nowrap shadow-lg"
            />
          )}

          {/* Floating hover label for interactive About desk objects */}
          {!inIntro && activeId === 'about' && (
            <div
              ref={aboutHoverLabelRef}
              data-about-hover-label
              aria-hidden="true"
              style={{ opacity: 0, transition: 'opacity 140ms ease' }}
              className="fixed top-0 left-0 z-[27] pointer-events-none select-none px-2.5 py-1 bg-[#15110F]/94 border border-[#F7C843] text-[#FFD447] poster-body text-[12px] font-bold tracking-wide whitespace-nowrap shadow-lg"
            />
          )}

          {/* Floating hover label for interactive Chai stall props */}
          {!inIntro && activeId === 'contact' && (
            <div
              ref={chaiHoverLabelRef}
              data-chai-hover-label
              aria-hidden="true"
              style={{ opacity: 0, transition: 'opacity 140ms ease' }}
              className="fixed top-0 left-0 z-[27] pointer-events-none select-none px-2.5 py-1 bg-[#15110F]/94 border border-[#F7C843] text-[#FFD447] poster-body text-[12px] font-bold tracking-wide whitespace-nowrap shadow-lg"
            />
          )}

          {/* Small real-HTML name tag following the green sports bike (strictly below headings/buttons/panels) */}
          {!inIntro && (
            <div
              ref={bikeTagRef}
              data-bike-tag
              aria-hidden="true"
              style={{ opacity: 0, transition: 'opacity 140ms ease' }}
              className="fixed top-0 left-0 z-[18] pointer-events-none select-none px-2 py-0.5 bg-[#15110F]/92 border border-[#46C93A] text-[#EFE6D2] poster-body text-[12px] leading-tight font-bold tracking-wide whitespace-nowrap"
            >
              Silpika
            </div>
          )}

          {/* Compact travel indicator pill so screen never feels empty during brief transitions */}
          {!inIntro && (
            <div
              ref={travelPillRef}
              data-travel-pill
              data-visible="false"
              aria-hidden="true"
              style={{
                opacity: 0,
                transform: 'translate(-50%, 8px)',
                transition: 'opacity 180ms ease, transform 180ms ease',
              }}
              className="fixed bottom-20 left-1/2 z-[28] pointer-events-none select-none px-4 py-1.5 bg-[#15110F]/92 border border-[#F7C843]/70 text-[#F7C843] poster-eyebrow text-[12px] tracking-wider whitespace-nowrap"
            >
              Riding to {DIORAMA_CHAPTERS[activeIndex]?.shortLabel ?? 'next stop'} →
            </div>
          )}

          {/* Subtle archival grain above canvas, below HTML text */}
          <div className="paper-grain" aria-hidden="true" />

          {/* Chapter 0: Existing katana, smoke & fire intro opening into the 3D world */}
          <div ref={introWrapRef} className="relative z-20">
            <ScrollKatanaIntro
              prefersReducedMotion={prefersReducedMotion}
              audioRef={audioRef}
              soundChoice={soundChoice}
              onChooseSound={handleChooseSound}
              onRegisterSkip={handleRegisterSkip}
            >
              {() => (
                <div
                  className="w-full h-full bg-transparent pointer-events-none"
                  aria-hidden="true"
                />
              )}
            </ScrollKatanaIntro>
          </div>

          {/* Fixed real-HTML chapter HUD (continuous progress fade, buttons always clickable in slow zone) */}
          <ChapterHud
            chapter={DIORAMA_CHAPTERS[activeIndex] ?? DIORAMA_CHAPTERS[0]}
            visible={!inIntro}
            panelWrapRef={panelWrapRef}
            cityScore={cityScore}
            onResetCityScore={handleResetCityScore}
            onJumpToChapter={handleJumpToChapter}
            onOpenReadMore={setReadMoreChapter}
            onOpenNarlActivity={() => setNarlModalOpen(true)}
            onOpenBaActivity={() => setBaModalOpen(true)}
            onOpenExpCaseStudy={setExpCaseId}
            narlFactCard={narlFactCard}
            onDismissNarlFact={() => setNarlFactCard(null)}
            onNarlInteract={handleNarlInteract}
            onNarlHoverChange={setNarlHoveredTarget}
            baFactCard={baFactCard}
            onDismissBaFact={() => setBaFactCard(null)}
            onBaInteract={handleBaInteract}
            onBaHoverChange={setBaHoveredTarget}
            homeHousesLit={homeHousesLit}
            homeGopuramGlow={homeGopuramGlow}
            homeSkyName={HOME_SKY_PRESETS[homeSkyPreset % HOME_SKY_PRESETS.length].name}
            homeFactCard={homeFactCard}
            onDismissHomeFact={() => setHomeFactCard(null)}
            onHomeInteract={handleHomeInteract}
            onHomeHoverChange={setHomeHoveredTarget}
            aboutFedCards={aboutFedCards}
            onAboutFeedCard={handleAboutFeedCard}
            onAboutReadAll={handleAboutReadAll}
            onAboutReset={handleAboutReset}
            onAboutOpenPhoto={setAboutActivePhotoId}
            journeySpread={journeySpread}
            journeyShowAll={journeyShowAll}
            journeyBellRang={journeyBellRang}
            journeyS2WindowLit={journeyS2WindowLit}
            journeyS3CapTossed={journeyS3CapTossed}
            onJourneyOpenBook={handleJourneyOpenBook}
            onJourneyPrevSpread={handleJourneyPrevSpread}
            onJourneyNextSpread={handleJourneyNextSpread}
            onJourneySelectSpread={handleJourneySetSpread}
            onJourneyPullTab={handleJourneyPullTab}
            onJourneyShowAll={handleJourneyShowAll}
            onJourneyCloseShowAll={handleJourneyCloseShowAll}
            onOpenMineGame={() => setMineGameOpen(true)}
            onOpenMineCaseStudy={() => setMineCaseStudyOpen(true)}
            onOpenRythuGame={() => setRythuGameOpen(true)}
            onOpenRythuCaseStudy={() => setRythuCaseStudyOpen(true)}
            onOpenNomadGame={() => setNomadGameOpen(true)}
            onOpenNomadCaseStudy={() => setNomadCaseStudyOpen(true)}
            onOpenEduGame={() => setEduGameOpen(true)}
            onOpenEduCaseStudy={() => setEduCaseStudyOpen(true)}
            onOpenSareeGame={() => setSareeGameOpen(true)}
            onOpenSareeCaseStudy={() => setSareeCaseStudyOpen(true)}
            onOpenAboutLaptop={handleOpenAboutLaptop}
            selectedSkills={selectedSkills}
            onToggleSkill={handleToggleSkill}
            onApplySkillPreset={handleApplySkillPreset}
            onClearSkills={handleClearSkills}
            offDutyReducedMotion={prefersReducedMotion}
            onOpenOffDutyRide={() => {
              offDutyAudioRef.current?.stopEngine();
              setOffDutyEngineOn(false);
              setOffDutyGarageOpen(false);
              setOffDutyOpen(true);
            }}
            onOpenOffDutyGarage={() => {
              setOffDutyGarageOpen(true);
            }}
            soundEnabled={soundChoice === 'sound'}
            chaiChatOpen={chaiChatOpen}
            onChaiSitWithMe={handleChaiSitWithMe}
            onChaiCloseChat={() => setChaiChatOpen(false)}
            chaiExternalCopiedCount={chaiCopiedCount}
            chaiRadioOn={chaiRadioOn}
            onChaiPropAction={handleChaiInteract}
            onSignalDelivered={() => {
              setChaiDeliveredCount((c) => c + 1);
              chaiAudioRef.current?.playClink();
              setPostcardLaunched(true);
            }}
            onOpenContactModal={handleChaiSitWithMe}
            inOrbitEnding={inOrbitEnding}
            onToggleOrbitEnding={() => setInOrbitEnding((p) => !p)}
          />

          {/* Chapters 1–9 scroll track driving the damped CatmullRom camera spline */}
          <main
            ref={trackRef}
            id="diorama-track"
            className="relative z-10 w-full pointer-events-none"
          >
            {DIORAMA_CHAPTERS.map((chapter) => (
              <section
                key={chapter.id}
                id={`chapter-${chapter.id}`}
                data-chapter-id={chapter.id}
                aria-label={chapter.heading}
                style={{ minHeight: `${chapter.scrollVh}vh` }}
                className="w-full pointer-events-none"
              />
            ))}
          </main>

          {/* Bottom chapter rail for instant < 1.2s jumping */}
          <ChapterRail
            activeIndex={activeIndex}
            progressFillRef={progressFillRef}
            onJumpToChapter={handleJumpToChapter}
          />

          {/* Accessible "Read more" details drawer */}
          <ReadMoreDrawer
            chapter={readMoreChapter}
            onClose={() => setReadMoreChapter(null)}
          />

          {/* NARL "Spot the anomaly" interactive HTML panel (800x500 desktop, fullscreen mobile) */}
          <NarlAnomalyModal
            open={narlModalOpen}
            onClose={() => setNarlModalOpen(false)}
          />

          {/* British Airways Forage "Clean the data" interactive panel (1000px desktop, fullscreen mobile) */}
          <BaDataCleanModal
            open={baModalOpen}
            onClose={() => setBaModalOpen(false)}
          />

          {/* Full-screen lightbox viewer for About gallery room photos (Esc, arrows) */}
      <AboutPhotoLightbox
        activePhotoId={aboutActivePhotoId}
        onSelectPhoto={setAboutActivePhotoId}
        onClose={() => setAboutActivePhotoId(null)}
      />

      {/* Experience case-study modal matching Project City style */}
          <ExperienceCaseStudyModal
            activeId={expCaseId}
            onClose={() => setExpCaseId(null)}
            onTryNarl={() => {
              setExpCaseId(null);
              setNarlModalOpen(true);
            }}
            onTryBa={() => {
              setExpCaseId(null);
              setBaModalOpen(true);
            }}
          />

          {/* Mine Minds interactive rescue game (1000x600 desktop, fullscreen mobile) */}
          <MineMindsGameModal
            open={mineGameOpen}
            onClose={handleCloseMineGame}
            bestStars={cityScore['mine-minds']}
            onRecordStars={handleRecordMineStars}
            onNextProject={handleNextFromMine}
          />

          {/* Mine Minds full-screen case study panel */}
          <MineMindsCaseStudyModal
            open={mineCaseStudyOpen}
            onClose={() => setMineCaseStudyOpen(false)}
          />

          {/* RythuVani Demo slip-sorting game */}
          <RythuVaniGameModal
            open={rythuGameOpen}
            onClose={handleCloseRythuGame}
            bestStars={cityScore.rythuvani}
            onRecordStars={handleRecordRythuStars}
            onNextProject={handleNextFromRythu}
          />

          {/* RythuVani full-screen case study panel */}
          <RythuVaniCaseStudyModal
            open={rythuCaseStudyOpen}
            onClose={() => setRythuCaseStudyOpen(false)}
          />

          {/* NomadCare Triage & Translate game (1000x600 desktop, fullscreen mobile) */}
          <NomadCareGameModal
            open={nomadGameOpen}
            onClose={handleCloseNomadGame}
            bestStars={cityScore.nomadcare}
            onRecordStars={handleRecordNomadStars}
            onNextProject={handleNextFromNomad}
          />

          {/* NomadCare full-screen case study panel */}
          <NomadCareCaseStudyModal
            open={nomadCaseStudyOpen}
            onClose={() => setNomadCaseStudyOpen(false)}
          />

          {/* Education Support Match the Thread game (1000x600 desktop, fullscreen mobile) */}
          <EducationSupportGameModal
            open={eduGameOpen}
            onClose={handleCloseEduGame}
            bestStars={cityScore['education-support']}
            onRecordStars={handleRecordEduStars}
            onNextProject={handleNextFromEdu}
          />

          {/* Education Support full-screen case study panel */}
          <EducationSupportCaseStudyModal
            open={eduCaseStudyOpen}
            onClose={() => setEduCaseStudyOpen(false)}
            onPlay={() => {
              setEduCaseStudyOpen(false);
              setEduGameOpen(true);
            }}
          />

          {/* Saree Try-On Drape Studio game (demo illustration, drag/tap/1-5) */}
          <SareeTryOnGameModal
            open={sareeGameOpen}
            onClose={handleCloseSareeGame}
            bestStars={cityScore['saree-try-on']}
            totalCityStars={getTotalCityStars(cityScore)}
            onRecordStars={handleRecordSareeStars}
            onNextProject={handleNextFromSaree}
          />

          {/* Saree Try-On full-screen case study panel */}
          <SareeTryOnCaseStudyModal
            open={sareeCaseStudyOpen}
            onClose={handleCloseSareeCase}
            onPlay={() => {
              setSareeCaseStudyOpen(false);
              setSareeGameOpen(true);
            }}
          />

          {/* About My desk interactive laptop typing modal (900x600 desktop, fullscreen mobile) */}
          <AboutLaptopModal
            open={aboutModalOpen}
            instantReveal={aboutInstantReveal}
            onClose={handleCloseAboutLaptop}
          />

          {/* Off duty lazy-loaded 3D Showroom Garage (drag to rotate bike.glb + helmet on seat) */}
          {offDutyGarageOpen && (
            <Suspense fallback={null}>
              <OffDutyGarageModal
                open={offDutyGarageOpen}
                style={offDutyStyle}
                engineOn={offDutyEngineOn}
                onClose={() => {
                  offDutyAudioRef.current?.stopEngine();
                  setOffDutyEngineOn(false);
                  setOffDutyGarageOpen(false);
                }}
                onToggleEngine={handleOffDutyToggleEngine}
                onHorn={handleOffDutyHorn}
                onChangeBikeColor={handleOffDutyChangeBikeColor}
                onChangeHelmetColor={handleOffDutyChangeHelmetColor}
                onStartRide={() => {
                  offDutyAudioRef.current?.stopEngine();
                  setOffDutyEngineOn(false);
                  setOffDutyGarageOpen(false);
                  setOffDutyOpen(true);
                }}
              />
            </Suspense>
          )}

          {/* Off duty lazy-loaded endless 3D chase & handlebar ride */}
          {offDutyOpen && (
            <Suspense fallback={null}>
              <OffDutyRideModal
                open={offDutyOpen}
                bikeColorHex={getBikeHex(offDutyStyle.bikeColorId)}
                helmetColorHex={getHelmetHex(offDutyStyle.helmetColorId)}
                audioRef={offDutyAudioRef}
                reducedMotion={prefersReducedMotion}
                onClose={() => setOffDutyOpen(false)}
              />
            </Suspense>
          )}

        </>
      )}
    </MotionConfig>
  );
}

export default App;
