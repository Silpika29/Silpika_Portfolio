import { useState } from 'react';
import { motion } from 'framer-motion';
import { BaBackdropSvg, NarlBackdropSvg } from './InternshipsArtwork';

interface InternshipsSectionProps {
  prefersReducedMotion: boolean;
}

interface SensorPoint {
  id: number;
  time: string;
  label: string;
  yVal: number; // plotted SVG y value (lower = higher reading)
  xPct: number;
  anomaly: boolean;
  rule?: string;
}

const NARL_POINTS: SensorPoint[] = [
  { id: 0, time: '00:00', label: 'Temp 27°C', yVal: 162, xPct: 5, anomaly: false },
  { id: 1, time: '01:30', label: 'RH 68%', yVal: 150, xPct: 11.5, anomaly: false },
  { id: 2, time: '03:00', label: 'RH 118%', yVal: 46, xPct: 18, anomaly: true, rule: 'Humidity above 100%' },
  { id: 3, time: '04:30', label: 'Wind 6 m/s', yVal: 154, xPct: 24.5, anomaly: false },
  { id: 4, time: '06:00', label: 'Temp 29°C', yVal: 146, xPct: 31, anomaly: false },
  { id: 5, time: '07:30', label: 'Temp 58°C', yVal: 38, xPct: 37.5, anomaly: true, rule: 'Temperature above 50°C' },
  { id: 6, time: '09:00', label: 'RH 62%', yVal: 156, xPct: 44, anomaly: false },
  { id: 7, time: '10:30', label: 'Wind 9 m/s', yVal: 148, xPct: 50.5, anomaly: false },
  { id: 8, time: '12:00', label: 'Wind -4 m/s', yVal: 196, xPct: 57, anomaly: true, rule: 'Negative wind speed' },
  { id: 9, time: '13:30', label: 'Temp 31°C', yVal: 142, xPct: 63.5, anomaly: false },
  { id: 10, time: '15:00', label: 'RH 59%', yVal: 152, xPct: 70, anomaly: false },
  { id: 11, time: '16:30', label: 'RH 112%', yVal: 54, xPct: 76.5, anomaly: true, rule: 'Humidity above 100%' },
  { id: 12, time: '18:00', label: 'Wind 7 m/s', yVal: 148, xPct: 83, anomaly: false },
  { id: 13, time: '19:30', label: 'Temp 26°C', yVal: 158, xPct: 89.5, anomaly: false },
  { id: 14, time: '21:00', label: 'Temp -18°C', yVal: 198, xPct: 95.5, anomaly: true, rule: 'Temperature below -10°C' },
];

interface BaRow {
  id: string;
  route: string;
  fare: string;
  rating: string;
  bad: boolean;
  reason?: string;
}

const BA_ROWS: BaRow[] = [
  { id: 'r1', route: 'MAA-LHR', fare: '640', rating: '4/5', bad: false },
  { id: 'r2', route: 'BLR-LHR', fare: '', rating: '5/5', bad: true, reason: 'Empty fare value' },
  { id: 'r3', route: 'MAA-LHR', fare: '640', rating: '4/5', bad: true, reason: 'Duplicate row' },
  { id: 'r4', route: 'HYD-LHR', fare: '590', rating: '4/5', bad: false },
  { id: 'r5', route: 'DEL-LHR', fare: '-120', rating: '3/5', bad: true, reason: 'Impossible negative fare' },
  { id: 'r6', route: 'BOM-LHR', fare: '610', rating: '5/5', bad: false },
  { id: 'r7', route: 'COK-LHR', fare: '660', rating: '9/5', bad: true, reason: 'Impossible rating above 5' },
  { id: 'r8', route: 'MAA-CDG', fare: '540', rating: '4/5', bad: false },
];

const NARL_OUTCOMES = [
  'Built 18 FastAPI endpoints & React 19 dashboard with rule-based anomaly detection (144-row sample surface CSV).',
  'Wrote 25 pytest tests and SHA-256 file integrity checks with 6-sheet Excel export.',
  'Separately processed 10,000+ radar & lidar records on HPC systems using parallel computing (internal NARL work).',
];

const BA_OUTCOMES = [
  'Cleaned and preprocessed 1,000+ records using Python and Pandas.',
  'Performed exploratory data analysis to profile data and patterns.',
  'Applied data cleaning and EDA in a task-based industry simulation.',
];

/**
 * INTERNSHIPS SECTION — right after Hero on redesign branch.
 * Desktop: heading 100px, line 22px, two cards side by side (NARL 660px, BA 500px).
 * Mobile 375px: stacked, task area 300px, zero sideways scroll.
 */
export function InternshipsSection({ prefersReducedMotion }: InternshipsSectionProps) {
  // NARL: "Spot the anomaly"
  const [foundIds, setFoundIds] = useState<number[]>([]);
  const [narlMessage, setNarlMessage] = useState<string>('Tap the 5 odd sensor readings on the line chart.');
  const [narlMessageTone, setNarlMessageTone] = useState<'neutral' | 'ok' | 'bad'>('neutral');
  const [narlShakeId, setNarlShakeId] = useState<number | null>(null);

  // BA: "Clean the data"
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [baMessage, setBaMessage] = useState<string>('Tap the 4 bad rows to clean the bar chart.');
  const [baMessageTone, setBaMessageTone] = useState<'neutral' | 'ok' | 'bad'>('neutral');
  const [baShakeId, setBaShakeId] = useState<string | null>(null);

  const narlWon = foundIds.length === 5;
  const baWon = removedIds.length === 4;

  const polylinePts = NARL_POINTS.map((pt) => `${pt.xPct * 6.2 + 12},${pt.yVal}`).join(' ');

  const handleNarlPick = (pt: SensorPoint) => {
    if (narlWon) return;
    if (foundIds.includes(pt.id)) {
      setNarlMessage(pt.rule ?? 'Already flagged.');
      setNarlMessageTone('ok');
      return;
    }
    if (pt.anomaly) {
      const next = [...foundIds, pt.id];
      setFoundIds(next);
      setNarlMessageTone('ok');
      setNarlMessage(
        next.length === 5
          ? `${pt.rule} — all 5 anomalies spotted.`
          : `${pt.rule} (${pt.time})`,
      );
    } else {
      setNarlShakeId(pt.id);
      window.setTimeout(() => setNarlShakeId(null), 260);
      setNarlMessageTone('bad');
      setNarlMessage('This one is within range');
    }
  };

  const handleResetNarl = () => {
    setFoundIds([]);
    setNarlMessage('Tap the 5 odd sensor readings on the line chart.');
    setNarlMessageTone('neutral');
  };

  const handleBaPick = (row: BaRow) => {
    if (baWon || removedIds.includes(row.id)) return;
    if (row.bad) {
      const next = [...removedIds, row.id];
      setRemovedIds(next);
      setBaMessageTone('ok');
      setBaMessage(
        next.length === 4
          ? `Removed: ${row.reason} — dataset clean!`
          : `Removed: ${row.reason}`,
      );
    } else {
      setBaShakeId(row.id);
      window.setTimeout(() => setBaShakeId(null), 260);
      setBaMessageTone('bad');
      setBaMessage('Valid row — keep this one.');
    }
  };

  const handleResetBa = () => {
    setRemovedIds([]);
    setBaMessage('Tap the 4 bad rows to clean the bar chart.');
    setBaMessageTone('neutral');
  };

  // Compute live bars for BA chart from currently kept rows
  const barData = BA_ROWS.filter((r) => !removedIds.includes(r.id)).map((r) => {
    const rawNum = Number(r.fare);
    const isEmpty = r.fare === '';
    const isNeg = rawNum < 0;
    const isDup = r.id === 'r3';
    const isImpossibleRating = r.id === 'r7';
    let hPct = 58;
    if (isEmpty) hPct = 6;
    else if (isNeg) hPct = 95; // wildly distorted negative spike
    else if (isDup) hPct = 88; // inflated duplicate bar
    else if (isImpossibleRating) hPct = 92; // distorted rating spike
    else hPct = Math.round(((rawNum - 420) / 300) * 52 + 34);
    return { id: r.id, route: r.route.split('-')[0], hPct: Math.max(8, Math.min(96, hPct)), bad: r.bad };
  });

  return (
    <section
      id="chapter-internships"
      data-chapter-id="internships"
      aria-labelledby="heading-internships"
      className="relative w-full py-20 sm:py-28 px-4 sm:px-6 overflow-x-clip bg-[#15110F] text-[#EFE6D2]"
    >
      <div className="mx-auto w-full max-w-[1220px]">
        {/* Section Heading */}
        <header className="mb-10 sm:mb-12 text-left">
          <span className="poster-eyebrow block mb-2.5 text-[#F7C843]">
            Internships
          </span>
          <h2
            id="heading-internships"
            className="poster-display text-[clamp(48px,13vw,100px)] leading-[0.95] text-[#EFE6D2] m-0"
          >
            Where I&apos;ve worked
          </h2>
          <p className="mt-3 poster-body text-[18px] md:text-[22px] leading-[1.35] text-[#EFE6D2]/88 m-0 max-w-2xl">
            Two hands-on stints — try a small piece of what I built in each.
          </p>
        </header>

        {/* Two side-by-side cards: NARL 660px, BA 500px on 1280px desktop; stacked on 375px */}
        <div className="grid grid-cols-1 lg:grid-cols-[660px_500px] justify-center gap-7 lg:gap-8 items-stretch">
          {/* ============ CARD 1: NARL, ISRO (660px) ============ */}
          <article
            data-internship-card="narl"
            className="poster-plate border-2 border-[#EFE6D2]/30 bg-[#1B1512] flex flex-col overflow-hidden"
          >
            {/* TASK AREA: 340px desktop / 300px mobile */}
            <div className="relative w-full h-[300px] md:h-[340px] border-b-2 border-[#EFE6D2]/24 overflow-hidden select-none">
              <div className="absolute inset-0 pointer-events-none">
                <NarlBackdropSvg />
              </div>

              <div className="relative z-10 h-full flex flex-col justify-between p-3.5 sm:p-4">
                {/* Task HUD */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="poster-body text-[14px] font-bold tracking-[0.12em] uppercase text-[#F7C843]">
                      Spot the anomaly
                    </span>
                    <span className="block poster-body text-[13px] text-[#EFE6D2]/72">
                      Sample data, rule-based demo
                    </span>
                  </div>
                  <div
                    data-narl-score
                    className="border border-[#F7C843]/70 bg-[#15110F]/88 px-3 py-1 poster-display text-[24px] leading-none text-[#F7C843]"
                  >
                    {foundIds.length}/5
                  </div>
                </div>

                {/* Self-drawing SVG Line Chart with 15 interactive points */}
                <div className="relative flex-1 min-h-0 my-1">
                  <svg
                    viewBox="0 0 640 220"
                    className="w-full h-full overflow-visible"
                    role="group"
                    aria-label="Atmospheric sensor readings line chart with 5 anomalies to spot"
                  >
                    {/* Safe band */}
                    <rect x="12" y="114" width="612" height="58" fill="#3E8C84" fillOpacity="0.14" />
                    <line x1="12" y1="114" x2="624" y2="114" stroke="#3E8C84" strokeOpacity="0.45" strokeDasharray="4 4" />
                    <line x1="12" y1="172" x2="624" y2="172" stroke="#3E8C84" strokeOpacity="0.45" strokeDasharray="4 4" />

                    {/* Self-drawing line */}
                    <motion.polyline
                      points={polylinePts}
                      fill="none"
                      stroke="#EFE6D2"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      initial={prefersReducedMotion ? false : { pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
                    />

                    {/* Interactive sensor nodes */}
                    {NARL_POINTS.map((pt) => {
                      const cx = pt.xPct * 6.2 + 12;
                      const isFound = foundIds.includes(pt.id);
                      const isShaking = narlShakeId === pt.id;
                      return (
                        <g
                          key={pt.id}
                          role="button"
                          tabIndex={0}
                          data-narl-point={pt.id}
                          data-anomaly={pt.anomaly ? 'true' : 'false'}
                          aria-label={`${pt.time} ${pt.label}${isFound ? ' — flagged anomaly' : ''}`}
                          onClick={() => handleNarlPick(pt)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleNarlPick(pt);
                            }
                          }}
                          className="cursor-pointer focus:outline-none"
                          style={{
                            transform: isShaking ? 'translateX(4px)' : undefined,
                            transition: 'transform 90ms ease',
                          }}
                        >
                          {/* Large invisible touch hit area */}
                          <circle cx={cx} cy={pt.yVal} r="18" fill="transparent" />
                          {isFound && (
                            <circle
                              cx={cx}
                              cy={pt.yVal}
                              r="13"
                              fill="#E0452F"
                              fillOpacity="0.24"
                              stroke="#E0452F"
                              strokeWidth="2.8"
                            />
                          )}
                          <circle
                            cx={cx}
                            cy={pt.yVal}
                            r={isFound ? 5.5 : 5}
                            fill={isFound ? '#E0452F' : '#F7C843'}
                            stroke="#15110F"
                            strokeWidth="2"
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Rule feedback line */}
                <p
                  data-narl-feedback
                  aria-live="polite"
                  className={`poster-body text-[13px] sm:text-[15px] leading-snug font-semibold m-0 px-2.5 py-1 border bg-[#15110F]/90 ${
                    narlMessageTone === 'ok'
                      ? 'border-[#E0452F] text-[#F7C843]'
                      : narlMessageTone === 'bad'
                        ? 'border-[#EFE6D2]/40 text-[#EFE6D2]/85'
                        : 'border-[#EFE6D2]/24 text-[#EFE6D2]/85'
                  }`}
                >
                  {narlMessage}
                </p>
              </div>
            </div>

            {/* Card Content */}
            <div className="p-5 sm:p-6 flex flex-col flex-1 gap-4">
              <div>
                <h3 className="poster-display text-[36px] leading-[1.05] text-[#EFE6D2] m-0">
                  NARL, ISRO
                </h3>
                <p className="mt-1.5 poster-body text-[18px] font-semibold text-[#F7C843] m-0">
                  AI/ML Research Intern · Jun 2025 – Jul 2025
                </p>
              </div>

              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 poster-body text-[18px] leading-[1.42] text-[#EFE6D2]/90">
                {NARL_OUTCOMES.map((line) => (
                  <li key={line} className="pl-4 border-l-2 border-[#E8862E]">
                    {line}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-2 mt-auto pt-1">
                {['FastAPI', 'React', 'pytest', 'Pandas'].map((tag) => (
                  <span
                    key={tag}
                    className="border border-[#EFE6D2]/30 bg-[#15110F] px-3 py-1 poster-body text-[14px] font-semibold text-[#EFE6D2]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <button
                type="button"
                data-narl-btn
                onClick={handleResetNarl}
                className="poster-btn-primary w-full"
                style={{ minHeight: '60px', fontSize: '16px' }}
              >
                {narlWon ? 'Play again' : 'Reset chart'}
              </button>
            </div>
          </article>

          {/* ============ CARD 2: BRITISH AIRWAYS (500px) ============ */}
          <article
            data-internship-card="ba"
            className="poster-plate border-2 border-[#EFE6D2]/30 bg-[#1B1512] flex flex-col overflow-hidden"
          >
            {/* TASK AREA: 340px desktop / 300px mobile */}
            <div className="relative w-full h-[300px] md:h-[340px] border-b-2 border-[#EFE6D2]/24 overflow-hidden select-none">
              <div className="absolute inset-0 pointer-events-none">
                <BaBackdropSvg />
              </div>

              <div className="relative z-10 h-full flex flex-col justify-between p-2.5 sm:p-4">
                {/* Task HUD */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="poster-body text-[14px] font-bold tracking-[0.12em] uppercase text-[#F7C843]">
                      Clean the data
                    </span>
                    <span className="block poster-body text-[13px] text-[#EFE6D2]/72">
                      Illustrative data
                    </span>
                  </div>
                  <div
                    data-ba-score
                    className="border border-[#F7C843]/70 bg-[#15110F]/88 px-3 py-1 poster-display text-[24px] leading-none text-[#F7C843]"
                  >
                    {removedIds.length}/4
                  </div>
                </div>

                {/* 8-row compact table beside live bar chart */}
                <div className="flex-1 min-h-0 my-1.5 grid grid-cols-[1.45fr_1fr] gap-2.5 items-stretch">
                  <div
                    role="group"
                    aria-label="Sample dataset with 4 bad rows to remove"
                    className="flex flex-col gap-[2px] sm:gap-[3px] justify-center overflow-hidden"
                  >
                    {BA_ROWS.map((row) => {
                      const removed = removedIds.includes(row.id);
                      const shaking = baShakeId === row.id;
                      if (removed) {
                        return (
                          <div
                            key={row.id}
                            className="h-[19px] sm:h-[24px] px-1.5 sm:px-2 flex items-center text-[10px] sm:text-[12px] poster-body text-[#3E8C84] border border-dashed border-[#3E8C84]/40 bg-[#15110F]/55 line-through"
                          >
                            removed
                          </div>
                        );
                      }
                      return (
                        <button
                          key={row.id}
                          type="button"
                          data-ba-row={row.id}
                          data-bad={row.bad ? 'true' : 'false'}
                          onClick={() => handleBaPick(row)}
                          className={`h-[19px] sm:h-[24px] px-1.5 sm:px-2 flex items-center justify-between gap-1 text-[10px] sm:text-[12px] font-mono border cursor-pointer transition-colors bg-[#15110F]/92 text-[#EFE6D2] hover:border-[#F7C843] ${
                            shaking ? 'translate-x-1 border-[#E0452F]' : 'border-[#EFE6D2]/28'
                          }`}
                        >
                          <span className="truncate">{row.route}</span>
                          <span className={row.fare === '' || Number(row.fare) < 0 ? 'text-[#E0452F] font-bold' : 'text-[#EFE6D2]/85'}>
                            {row.fare === '' ? '—' : row.fare}
                          </span>
                          <span className={row.rating === '9/5' ? 'text-[#E0452F] font-bold' : 'text-[#F7C843]'}>
                            {row.rating}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live messy -> clean bar chart */}
                  <div className="border border-[#EFE6D2]/24 bg-[#15110F]/82 p-2 flex flex-col justify-end">
                    <div className="flex-1 flex items-end justify-between gap-1 min-h-0">
                      {barData.map((bar) => (
                        <div key={bar.id} className="flex-1 h-full flex flex-col items-center justify-end gap-0.5">
                          <div
                            data-ba-bar={bar.id}
                            className="w-full transition-all duration-300"
                            style={{
                              height: `${bar.hPct}%`,
                              backgroundColor: bar.bad ? '#E0452F' : '#3E8C84',
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    <span className="mt-1.5 text-center poster-body text-[11px] uppercase tracking-[0.08em] text-[#EFE6D2]/65">
                      {baWon ? 'Clean bars' : 'Messy fares'}
                    </span>
                  </div>
                </div>

                {/* Status line */}
                <p
                  data-ba-feedback
                  aria-live="polite"
                  className={`poster-body text-[13px] sm:text-[15px] leading-snug font-semibold m-0 px-2.5 py-1 border bg-[#15110F]/90 ${
                    baMessageTone === 'ok'
                      ? 'border-[#3E8C84] text-[#F7C843]'
                      : baMessageTone === 'bad'
                        ? 'border-[#E0452F]/60 text-[#EFE6D2]/88'
                        : 'border-[#EFE6D2]/24 text-[#EFE6D2]/85'
                  }`}
                >
                  {baMessage}
                </p>
              </div>
            </div>

            {/* Card Content */}
            <div className="p-5 sm:p-6 flex flex-col flex-1 gap-4">
              <div>
                <h3 className="poster-display text-[36px] leading-[1.05] text-[#EFE6D2] m-0">
                  British Airways
                </h3>
                <p className="mt-1.5 poster-body text-[18px] font-semibold text-[#F7C843] m-0">
                  Virtual experience program (Forage) · Dec 2024
                </p>
              </div>

              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 poster-body text-[18px] leading-[1.42] text-[#EFE6D2]/90">
                {BA_OUTCOMES.map((line) => (
                  <li key={line} className="pl-4 border-l-2 border-[#3E8C84]">
                    {line}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-2 mt-auto pt-1">
                {['Python', 'Pandas', 'EDA', 'Data Cleaning'].map((tag) => (
                  <span
                    key={tag}
                    className="border border-[#EFE6D2]/30 bg-[#15110F] px-3 py-1 poster-body text-[14px] font-semibold text-[#EFE6D2]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <button
                type="button"
                data-ba-btn
                onClick={handleResetBa}
                className="poster-btn-primary w-full"
                style={{ minHeight: '60px', fontSize: '16px' }}
              >
                {baWon ? 'Play again' : 'Reset table'}
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
