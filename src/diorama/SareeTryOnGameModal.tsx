import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MAX_STARS_PER_GAME,
  TOTAL_MAX_CITY_STARS,
  formatStarRow,
} from './cityScore';

const REPO_URL = 'https://github.com/Silpika29/Saree_Try_On_Virtually';

type SareeOccasion = 'Casual' | 'Party' | 'Wedding';

export interface SareeSwatch {
  id: string;
  keyNum: number;
  name: string;
  colorName: string;
  fabric: string;
  occasion: SareeOccasion;
  bodyHex: string;
  borderHex: string;
  accentHex: string;
}

/**
 * Exact 5 seeded sarees from Saree_Try_On_Virtually/virtual-saree-backend/backend/seed.py
 */
const SEEDED_SAREES: SareeSwatch[] = [
  {
    id: 'red-banarasi',
    keyNum: 1,
    name: 'Crimson Bridal Banarasi',
    colorName: 'Red',
    fabric: 'Banarasi Silk',
    occasion: 'Wedding',
    bodyHex: '#B82E2E',
    borderHex: '#F7C843',
    accentHex: '#7A1818',
  },
  {
    id: 'gold-kanjivaram',
    keyNum: 2,
    name: 'Golden Kanjivaram Masterpiece',
    colorName: 'Gold',
    fabric: 'Kanjivaram Silk',
    occasion: 'Wedding',
    bodyHex: '#E0AF32',
    borderHex: '#8E2020',
    accentHex: '#F7DC7E',
  },
  {
    id: 'blue-cotton',
    keyNum: 3,
    name: 'Azure Daily Wear Cotton',
    colorName: 'Blue',
    fabric: 'Cotton',
    occasion: 'Casual',
    bodyHex: '#3B78B5',
    borderHex: '#EFE6D2',
    accentHex: '#244F7B',
  },
  {
    id: 'green-chiffon',
    keyNum: 4,
    name: 'Emerald Green Chiffon',
    colorName: 'Green',
    fabric: 'Chiffon',
    occasion: 'Party',
    bodyHex: '#2F8A64',
    borderHex: '#F7C843',
    accentHex: '#1D5E43',
  },
  {
    id: 'navy-georgette',
    keyNum: 5,
    name: 'Midnight Blue Georgette',
    colorName: 'Navy',
    fabric: 'Georgette',
    occasion: 'Party',
    bodyHex: '#253A6E',
    borderHex: '#E8B838',
    accentHex: '#18254A',
  },
];

interface CustomerBrief {
  id: string;
  label: string;
  occasion: SareeOccasion;
  request: string;
  skin: string;
  hair: string;
  blouse: string;
}

const CUSTOMERS: CustomerBrief[] = [
  {
    id: 'casual',
    label: 'Customer 1',
    occasion: 'Casual',
    request: 'Looking for a breathable saree for daily casual wear.',
    skin: '#C88D66',
    hair: '#241814',
    blouse: '#1F3A56',
  },
  {
    id: 'party',
    label: 'Customer 2',
    occasion: 'Party',
    request: 'Dressing up for an evening party celebration.',
    skin: '#B97C56',
    hair: '#1D1411',
    blouse: '#23362F',
  },
  {
    id: 'wedding',
    label: 'Customer 3',
    occasion: 'Wedding',
    request: 'Choosing a rich silk saree for a traditional wedding.',
    skin: '#D29B74',
    hair: '#211512',
    blouse: '#5C1B1E',
  },
];

interface DrapedLook {
  customer: CustomerBrief;
  saree: SareeSwatch;
  firstTry: boolean;
}

interface SareeTryOnGameModalProps {
  open: boolean;
  onClose: () => void;
  bestStars: number;
  totalCityStars: number;
  onRecordStars: (stars: number) => void;
  onNextProject: () => void;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function CustomerWithMirror({
  customer,
  drapedSaree,
  drapePhase,
  smiling,
  mirrorGlow,
  dragActive,
  compact = false,
}: {
  customer: CustomerBrief;
  drapedSaree: SareeSwatch | null;
  /** 0 = bare silhouette, 1 = pleats unfolding, 2 = full pleats + pallu draped */
  drapePhase: 0 | 1 | 2;
  smiling: boolean;
  mirrorGlow: boolean;
  dragActive: boolean;
  compact?: boolean;
}) {
  const showPleats = Boolean(drapedSaree) && drapePhase >= 1;
  const showPallu = Boolean(drapedSaree) && drapePhase >= 2;
  const rm = prefersReducedMotion();

  return (
    <svg
      viewBox="0 0 260 280"
      className={compact ? 'w-full h-36 sm:h-40' : 'w-full max-w-[290px] h-[250px] sm:h-[290px]'}
      role="img"
      aria-label={`${customer.label} beside boutique mirror${drapedSaree ? ` wearing ${drapedSaree.name}` : ''}`}
    >
      {/* Subtle drop highlight background */}
      <rect
        x="4"
        y="4"
        width="252"
        height="272"
        rx="8"
        fill="#1E1815"
        stroke={dragActive ? '#F7C843' : mirrorGlow ? '#F7C843' : '#EFE6D2'}
        strokeOpacity={dragActive || mirrorGlow ? 0.9 : 0.16}
        strokeWidth={dragActive ? 3 : 1.5}
      />

      {/* Boutique floor strip */}
      <rect x="12" y="246" width="236" height="22" rx="3" fill="#3A282D" />

      {/* Tall standing boutique mirror on right */}
      <g transform="translate(154, 24)">
        {mirrorGlow && (
          <ellipse
            cx="40"
            cy="112"
            rx="46"
            ry="104"
            fill="#F7C843"
            opacity="0.22"
          />
        )}
        {/* Stand legs */}
        <line x1="12" y1="210" x2="6" y2="226" stroke="#8C6239" strokeWidth="5" strokeLinecap="round" />
        <line x1="68" y1="210" x2="74" y2="226" stroke="#8C6239" strokeWidth="5" strokeLinecap="round" />
        {/* Brass frame */}
        <rect
          x="6"
          y="6"
          width="68"
          height="208"
          rx="34"
          fill={mirrorGlow ? '#3C7E7B' : '#234B4E'}
          stroke={mirrorGlow ? '#FFE68C' : '#E0AF32'}
          strokeWidth={mirrorGlow ? 5 : 4}
        />
        {/* Mirror sheen stripes */}
        <line x1="22" y1="48" x2="54" y2="28" stroke="#EFE6D2" strokeOpacity="0.26" strokeWidth="5" strokeLinecap="round" />
        <line x1="22" y1="86" x2="58" y2="62" stroke="#EFE6D2" strokeOpacity="0.18" strokeWidth="3" strokeLinecap="round" />
        {/* Faint reflection silhouette when draped */}
        {drapedSaree && showPleats && (
          <g opacity={mirrorGlow ? 0.55 : 0.25}>
            <circle cx="40" cy="70" r="10" fill={customer.skin} />
            <polygon points="28,118 52,118 56,198 24,198" fill={drapedSaree.bodyHex} />
          </g>
        )}
      </g>

      {/* Full-height illustrated customer */}
      <g transform="translate(86, 26)">
        {/* Hair back */}
        <ellipse cx="0" cy="36" rx="19" ry="22" fill={customer.hair} />
        {/* Bun */}
        <circle cx="-12" cy="48" r="7" fill={customer.hair} />
        {/* Head */}
        <circle cx="0" cy="36" r="16" fill={customer.skin} />
        {/* Bindi */}
        <circle cx="0" cy="31" r="1.6" fill="#E0452F" />
        {/* Eyes */}
        <circle cx="-5.5" cy="35" r="1.8" fill="#1E1410" />
        <circle cx="5.5" cy="35" r="1.8" fill="#1E1410" />
        {/* Smile / neutral expression */}
        {smiling ? (
          <path d="M -6 41 Q 0 48 6 41" fill="none" stroke="#3D1F18" strokeWidth="2.2" strokeLinecap="round" />
        ) : (
          <line x1="-4" y1="43" x2="4" y2="43" stroke="#3D1F18" strokeWidth="1.8" strokeLinecap="round" />
        )}
        {/* Neck */}
        <rect x="-5" y="50" width="10" height="12" rx="3" fill={customer.skin} />
        {/* Arms */}
        <path d="M -18 66 Q -28 100 -24 132" fill="none" stroke={customer.skin} strokeWidth="7" strokeLinecap="round" />
        <path d="M 18 66 Q 28 100 24 132" fill="none" stroke={customer.skin} strokeWidth="7" strokeLinecap="round" />
        {/* Blouse / base dress silhouette */}
        <path d="M -18 62 L 18 62 L 15 96 L -15 96 Z" fill={drapedSaree ? drapedSaree.accentHex : customer.blouse} />
        {/* Base neutral underskirt */}
        <path d="M -16 96 L 16 96 L 28 214 L -28 214 Z" fill="#3D3430" />
        {/* Feet / sandals */}
        <ellipse cx="-10" cy="218" rx="8" ry="3.5" fill={customer.skin} />
        <ellipse cx="10" cy="218" rx="8" ry="3.5" fill={customer.skin} />

        {/* Step A: Draped saree skirt & pleats unfolding (0s → 0.45s) */}
        {drapedSaree && showPleats && (
          <motion.g
            key={`pleats-${drapedSaree.id}-${customer.id}`}
            initial={rm ? false : { scaleY: 0.08, opacity: 0.25 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{ duration: rm ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '0px 94px' }}
          >
            <path d="M -16 94 L 16 94 L 30 214 L -30 214 Z" fill={drapedSaree.bodyHex} />
            {/* Center pleats */}
            <line x1="-6" y1="98" x2="-10" y2="213" stroke={drapedSaree.accentHex} strokeWidth="2.2" />
            <line x1="0" y1="98" x2="0" y2="213" stroke={drapedSaree.accentHex} strokeWidth="2.2" />
            <line x1="6" y1="98" x2="10" y2="213" stroke={drapedSaree.accentHex} strokeWidth="2.2" />
            {/* Zari bottom border */}
            <path d="M -29 200 L 29 200 L 30 214 L -30 214 Z" fill={drapedSaree.borderHex} />
            {/* Waist tuck border */}
            <rect x="-17" y="92" width="34" height="6" rx="2" fill={drapedSaree.borderHex} />
          </motion.g>
        )}

        {/* Step B: Diagonal pallu draping over the left shoulder (0.40s → 0.80s) */}
        {drapedSaree && showPallu && (
          <motion.g
            key={`pallu-${drapedSaree.id}-${customer.id}`}
            initial={rm ? false : { opacity: 0, x: 18, y: 20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: rm ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            <path
              d="M 16 96 L -18 59 L -28 67 L -4 102 Z"
              fill={drapedSaree.bodyHex}
              stroke={drapedSaree.borderHex}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Hanging pallu tail behind left arm */}
            <path
              d="M -18 62 L -32 68 L -36 142 L -20 138 Z"
              fill={drapedSaree.bodyHex}
            />
            <path
              d="M -36 128 L -20 124 L -20 138 L -36 142 Z"
              fill={drapedSaree.borderHex}
            />
          </motion.g>
        )}
      </g>
    </svg>
  );
}

export function SareeTryOnGameModal({
  open,
  onClose,
  bestStars,
  totalCityStars,
  onRecordStars,
  onNextProject,
}: SareeTryOnGameModalProps) {
  const [screen, setScreen] = useState<'start' | 'play' | 'end'>('start');
  const [customerIdx, setCustomerIdx] = useState(0);
  const [activeSaree, setActiveSaree] = useState<SareeSwatch | null>(null);
  const [drapePhase, setDrapePhase] = useState<0 | 1 | 2>(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [matched, setMatched] = useState(false);
  const [triedWrongOnCurrent, setTriedWrongOnCurrent] = useState(false);
  const [wrongSwatchId, setWrongSwatchId] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [looks, setLooks] = useState<DrapedLook[]>([]);
  const [starsEarned, setStarsEarned] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const timersRef = useRef<number[]>([]);
  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const resetGame = useCallback(() => {
    clearTimers();
    setScreen('start');
    setCustomerIdx(0);
    setActiveSaree(null);
    setDrapePhase(0);
    setIsAnimating(false);
    setMatched(false);
    setTriedWrongOnCurrent(false);
    setWrongSwatchId(null);
    setHint(null);
    setLooks([]);
    setStarsEarned(0);
    setDragActive(false);
  }, [clearTimers]);

  useEffect(() => {
    if (!open) {
      clearTimers();
      return;
    }
    resetGame();
    return clearTimers;
  }, [open, resetGame, clearTimers]);

  const currentCustomer = CUSTOMERS[customerIdx] ?? CUSTOMERS[0];

  const handleTrySaree = useCallback(
    (saree: SareeSwatch) => {
      if (screen !== 'play' || matched || isAnimating) return;
      clearTimers();
      setWrongSwatchId(null);
      setHint(null);
      setActiveSaree(saree);

      const rm = prefersReducedMotion();
      const applyResult = () => {
        setIsAnimating(false);
        if (saree.occasion === currentCustomer.occasion) {
          const firstTry = !triedWrongOnCurrent;
          setMatched(true);
          setHint(null);
          if (firstTry) {
            setStarsEarned((s) => Math.min(MAX_STARS_PER_GAME, s + 1));
          }
          setLooks((prev) => [
            ...prev,
            { customer: currentCustomer, saree, firstTry },
          ]);
        } else {
          setTriedWrongOnCurrent(true);
          setWrongSwatchId(saree.id);
          setHint(
            `${saree.fabric} is seeded for ${saree.occasion} — pick a ${currentCustomer.occasion} saree.`,
          );
          const returnId = window.setTimeout(() => {
            setActiveSaree(null);
            setDrapePhase(0);
            setWrongSwatchId(null);
          }, rm ? 350 : 650);
          timersRef.current.push(returnId);
        }
      };

      if (rm) {
        setDrapePhase(2);
        applyResult();
      } else {
        setIsAnimating(true);
        setDrapePhase(1);
        const t1 = window.setTimeout(() => setDrapePhase(2), 400);
        const t2 = window.setTimeout(applyResult, 820);
        timersRef.current.push(t1, t2);
      }
    },
    [clearTimers, currentCustomer, isAnimating, matched, screen, triedWrongOnCurrent],
  );

  const handleNextCustomer = useCallback(() => {
    if (!matched) return;
    if (customerIdx < CUSTOMERS.length - 1) {
      clearTimers();
      setCustomerIdx((i) => i + 1);
      setActiveSaree(null);
      setDrapePhase(0);
      setIsAnimating(false);
      setMatched(false);
      setTriedWrongOnCurrent(false);
      setWrongSwatchId(null);
      setHint(null);
    } else {
      onRecordStars(starsEarned);
      setScreen('end');
    }
  }, [clearTimers, customerIdx, matched, onRecordStars, starsEarned]);

  // Keyboard controls: 1-5 picks swatch, Enter advances when matched / starts
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return; // Handled globally in App.tsx
      if (screen === 'play') {
        const num = Number(e.key);
        if (num >= 1 && num <= 5) {
          e.preventDefault();
          const swatch = SEEDED_SAREES[num - 1];
          if (swatch) handleTrySaree(swatch);
        } else if (e.key === 'Enter' && matched) {
          e.preventDefault();
          handleNextCustomer();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, screen, matched, handleTrySaree, handleNextCustomer]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="saree-game-title"
          data-saree-game-modal
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#15110F]/92 p-0 sm:p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full sm:h-auto sm:max-w-[1040px] sm:max-h-[94vh] overflow-y-auto bg-[#1B1614] border-0 sm:border sm:border-[#EFE6D2]/28 text-[#EFE6D2] flex flex-col justify-between p-4 sm:p-6 gap-4"
          >
            {/* Header bar */}
            <div className="flex items-start justify-between gap-3 border-b border-[#EFE6D2]/18 pb-3">
              <div>
                <h2
                  id="saree-game-title"
                  className="poster-display text-[32px] sm:text-[42px] leading-none m-0 text-[#EFE6D2]"
                >
                  Drape Studio
                </h2>
                <p className="poster-body text-[14px] text-[#F7C843] m-0 mt-1">
                  Demo illustration, not real camera try-on
                </p>
              </div>
              <button
                type="button"
                data-saree-game-close
                onClick={onClose}
                className="poster-btn-secondary min-h-[60px] px-5 text-[16px] shrink-0"
              >
                Close
              </button>
            </div>

            {/* ======== SCREEN 1: START ======== */}
            {screen === 'start' && (
              <div
                data-saree-screen="start"
                className="flex flex-col items-center justify-center text-center gap-5 py-8 sm:py-12"
              >
                <div className="w-48">
                  <CustomerWithMirror
                    customer={CUSTOMERS[2]}
                    drapedSaree={SEEDED_SAREES[0]}
                    drapePhase={2}
                    smiling
                    mirrorGlow
                    dragActive={false}
                    compact
                  />
                </div>
                <p className="poster-body text-[20px] sm:text-[22px] text-[#EFE6D2] m-0 max-w-md">
                  Dress 3 customers for their occasion.
                </p>
                <p className="poster-body text-[18px] text-[#EFE6D2]/78 m-0 max-w-xl">
                  Drag a saree onto the customer, tap a swatch, or press keys 1–5.
                </p>
                <button
                  type="button"
                  data-saree-start
                  onClick={() => setScreen('play')}
                  className="poster-btn-primary min-h-[60px] px-10 text-[18px]"
                >
                  Start
                </button>
              </div>
            )}

            {/* ======== SCREEN 2: PLAY ======== */}
            {screen === 'play' && (
              <div data-saree-screen="play" className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 items-center">
                  {/* Left: Occasion card + progress + stars */}
                  <div className="border border-[#EFE6D2]/22 bg-[#15110F] p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        data-saree-progress
                        className="poster-eyebrow text-[14px] text-[#F7C843]"
                      >
                        {customerIdx + 1} of {CUSTOMERS.length}
                      </span>
                      <span
                        data-saree-stars
                        aria-label={`${starsEarned} of ${MAX_STARS_PER_GAME} stars`}
                        className="text-[22px] leading-none text-[#F7C843] tracking-wider"
                      >
                        {formatStarRow(starsEarned)}
                      </span>
                    </div>

                    <div className="border-l-2 border-[#E8862E] pl-3">
                      <p className="poster-body text-[14px] uppercase tracking-wider text-[#EFE6D2]/65 m-0">
                        {currentCustomer.label} · Occasion
                      </p>
                      <p
                        data-saree-occasion
                        className="poster-display text-[32px] m-0 text-[#EFE6D2]"
                      >
                        {currentCustomer.occasion}
                      </p>
                    </div>

                    <p className="poster-body text-[18px] text-[#EFE6D2]/88 m-0 leading-snug">
                      {currentCustomer.request}
                    </p>

                    {hint && (
                      <p
                        data-saree-hint
                        role="alert"
                        className="poster-body text-[16px] text-[#FFE082] bg-[#5E241C]/80 border border-[#E0452F] px-3 py-2 m-0 leading-snug"
                      >
                        {hint}
                      </p>
                    )}

                    {matched && activeSaree && (
                      <div className="flex flex-col gap-2.5">
                        <p
                          data-saree-match
                          className="poster-body text-[17px] text-[#8EF0D6] bg-[#1F4A42]/75 border border-[#3E8C84] px-3 py-2 m-0 leading-snug"
                        >
                          Perfect match! {activeSaree.name} ({activeSaree.fabric})
                        </p>
                        <button
                          type="button"
                          data-saree-next
                          onClick={handleNextCustomer}
                          className="poster-btn-primary min-h-[60px] w-full text-[18px]"
                        >
                          {customerIdx < CUSTOMERS.length - 1 ? 'Next' : 'See results'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Center: Full-height illustrated customer beside tall mirror (drop target!) */}
                  <div
                    data-saree-dropzone
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      const id = e.dataTransfer.getData('text/plain');
                      const found = SEEDED_SAREES.find((s) => s.id === id);
                      if (found) handleTrySaree(found);
                    }}
                    className="flex flex-col items-center justify-center"
                  >
                    <CustomerWithMirror
                      customer={currentCustomer}
                      drapedSaree={activeSaree}
                      drapePhase={drapePhase}
                      smiling={matched}
                      mirrorGlow={matched}
                      dragActive={dragActive}
                    />
                  </div>
                </div>

                {/* Bottom: 5 saree swatches (110 × 140px each) */}
                <div
                  aria-label="Saree swatches"
                  className="flex flex-wrap justify-center gap-2.5 sm:gap-3 pt-1"
                >
                  {SEEDED_SAREES.map((saree) => {
                    const isWrong = wrongSwatchId === saree.id;
                    const isSelected = activeSaree?.id === saree.id;
                    return (
                      <motion.button
                        key={saree.id}
                        type="button"
                        draggable={!matched && !isAnimating}
                        onDragStart={(e) => {
                          const de = e as unknown as React.DragEvent<HTMLButtonElement>;
                          if (de.dataTransfer) {
                            de.dataTransfer.setData('text/plain', saree.id);
                          }
                        }}
                        animate={
                          isWrong && !prefersReducedMotion()
                            ? { x: [0, -7, 7, -5, 5, 0] }
                            : { x: 0 }
                        }
                        transition={{ duration: 0.32 }}
                        data-saree-swatch={saree.id}
                        data-saree-key={saree.keyNum}
                        disabled={matched || isAnimating}
                        onClick={() => handleTrySaree(saree)}
                        style={{ width: 110, height: 140 }}
                        className={`flex flex-col items-start justify-between p-2 border text-left cursor-pointer disabled:opacity-65 disabled:cursor-default transition-colors bg-[#15110F] ${
                          isSelected
                            ? 'border-[#F7C843] ring-2 ring-[#F7C843]/60'
                            : isWrong
                              ? 'border-[#E0452F]'
                              : 'border-[#EFE6D2]/28 hover:border-[#F7C843]'
                        }`}
                      >
                        <div className="relative w-full h-[46px] rounded-sm overflow-hidden border border-[#EFE6D2]/20">
                          <div
                            className="w-full h-full"
                            style={{ backgroundColor: saree.bodyHex }}
                          />
                          <div
                            className="absolute bottom-0 inset-x-0 h-[9px]"
                            style={{ backgroundColor: saree.borderHex }}
                          />
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 text-[10px] font-bold bg-[#15110F]/85 text-[#F7C843]">
                            {saree.keyNum}
                          </span>
                        </div>
                        <div className="flex flex-col gap-0.5 w-full">
                          <span className="poster-body text-[10.5px] font-bold leading-[1.18] text-[#EFE6D2]">
                            {saree.name}
                          </span>
                          <span className="poster-body text-[10px] leading-tight text-[#F7C843]">
                            {saree.fabric}
                          </span>
                          <span className="poster-body text-[10px] leading-tight text-[#EFE6D2]/68">
                            {saree.colorName}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ======== SCREEN 3: END ======== */}
            {screen === 'end' && (
              <div
                data-saree-screen="end"
                className="flex flex-col items-center gap-5 py-3"
              >
                <div className="text-center">
                  <p
                    data-saree-final-stars
                    className="text-[44px] leading-none text-[#F7C843] tracking-widest m-0"
                  >
                    {formatStarRow(starsEarned)}
                  </p>
                  <p className="poster-body text-[18px] text-[#EFE6D2]/90 m-0 mt-2">
                    {starsEarned} of {MAX_STARS_PER_GAME} first-try stars · Best: {Math.max(bestStars, starsEarned)}★ · City Score {totalCityStars}/{TOTAL_MAX_CITY_STARS}
                  </p>
                </div>

                {/* Three draped looks side by side */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                  {looks.map((look) => (
                    <div
                      key={look.customer.id}
                      data-saree-end-look={look.customer.id}
                      className="border border-[#EFE6D2]/22 bg-[#15110F] p-2.5 flex flex-col items-center gap-1.5"
                    >
                      <CustomerWithMirror
                        customer={look.customer}
                        drapedSaree={look.saree}
                        drapePhase={2}
                        smiling
                        mirrorGlow
                        dragActive={false}
                        compact
                      />
                      <p className="poster-body text-[14px] font-bold text-[#F7C843] m-0">
                        {look.customer.occasion} · {look.firstTry ? 'First try ★' : 'Matched ☆'}
                      </p>
                      <p className="poster-body text-[13px] text-[#EFE6D2]/85 m-0 text-center leading-tight">
                        {look.saree.name}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    data-saree-replay
                    onClick={() => {
                      resetGame();
                      setScreen('play');
                    }}
                    className="poster-btn-primary min-h-[60px] px-7 text-[18px]"
                  >
                    Play again
                  </button>
                  <button
                    type="button"
                    data-saree-next-project
                    onClick={onNextProject}
                    className="poster-btn-secondary min-h-[60px] px-7 text-[18px]"
                  >
                    Next project
                  </button>
                  <a
                    href={REPO_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="poster-btn-secondary no-underline min-h-[60px] px-7 text-[18px]"
                  >
                    GitHub
                  </a>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
