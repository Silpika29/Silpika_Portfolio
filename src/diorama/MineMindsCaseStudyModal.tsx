import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface MineMindsCaseStudyModalProps {
  open: boolean;
  onClose: () => void;
}

const LAYER_1_RULES = [
  'CH₄ (Methane) ≥ 1000 ppm',
  'CO (Carbon Monoxide) ≥ 150 ppm',
  'Vibration ≥ 1.0 g',
  'Water probe = True',
  'Temperature ≥ 45°C',
  'Battery ≤ 15%',
];

export function MineMindsCaseStudyModal({ open, onClose }: MineMindsCaseStudyModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mine-cs-title"
          data-mine-case-study
          className="fixed inset-0 z-[115] overflow-y-auto bg-[#15110F] text-[#EFE6D2]"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-[980px] px-5 sm:px-10 py-8 sm:py-12 flex flex-col gap-10"
          >
            {/* Header */}
            <header className="flex items-start justify-between gap-4 border-b border-[#EFE6D2]/20 pb-6">
              <div>
                <p className="poster-eyebrow text-[#F7C843] m-0 mb-1.5">Case Study · Project 01</p>
                <h2
                  id="mine-cs-title"
                  className="poster-display text-[clamp(40px,9vw,76px)] leading-[0.94] m-0"
                >
                  Mine Minds
                </h2>
                <p className="mt-2 poster-body text-[18px] text-[#EFE6D2]/88 m-0">
                  Remote-controlled underground mining safety rover &amp; digital patrol system.
                </p>
              </div>
              <button
                type="button"
                data-mine-cs-close
                onClick={onClose}
                className="border border-[#EFE6D2]/40 hover:border-[#F7C843] bg-[#1E1815] text-[#EFE6D2] hover:text-[#F7C843] px-4 py-2 poster-body text-[15px] font-semibold cursor-pointer shrink-0"
              >
                Close (Esc)
              </button>
            </header>

            {/* Problem & What I Built */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-[#EFE6D2]/24 bg-[#1E1815] p-5">
                <h3 className="poster-display text-[28px] text-[#F7C843] m-0 mb-2">Problem</h3>
                <p className="poster-body text-[16px] leading-[1.58] text-[#EFE6D2]/90 m-0">
                  Underground miners face silent methane/CO gas hazards, flooding, vibration, and
                  delayed rescue awareness without continuous patrol records or real-time tunnel
                  position tracking.
                </p>
              </div>
              <div className="border border-[#EFE6D2]/24 bg-[#1E1815] p-5">
                <h3 className="poster-display text-[28px] text-[#F7C843] m-0 mb-2">What I built</h3>
                <ul className="list-none m-0 p-0 flex flex-col gap-2 poster-body text-[15px] leading-[1.45] text-[#EFE6D2]/90">
                  <li className="pl-3 border-l-2 border-[#E8862E]">
                    FastAPI backend with <strong>45 REST endpoints</strong>, a <strong>13-table database</strong>, and 3 role-based access levels (admin, supervisor, authority).
                  </li>
                  <li className="pl-3 border-l-2 border-[#3E8C84]">
                    React 18 TypeScript dashboard streaming 6 sensor channels via WebSocket (2 s updates), PDF patrol reports, and audible alerts.
                  </li>
                  <li className="pl-3 border-l-2 border-[#F7C843]">
                    ESP32 locomotion + Arduino Uno sensor node firmware with Python USB serial bridge and <strong>11/11 passing pytest tests</strong>.
                  </li>
                </ul>
              </div>
            </section>

            {/* How It Works Diagram */}
            <section className="border border-[#EFE6D2]/24 bg-[#1B1512] p-6">
              <h3 className="poster-display text-[28px] text-[#EFE6D2] m-0 mb-4">How it works</h3>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-3">
                <div className="border-2 border-[#F7C843] bg-[#15110F] p-4">
                  <p className="poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#F7C843] m-0">
                    1 · Rover
                  </p>
                  <p className="poster-body text-[15px] text-[#EFE6D2] font-semibold m-0 mt-1">
                    ESP32 + Arduino Uno
                  </p>
                  <p className="poster-body text-[13px] text-[#EFE6D2]/80 m-0 mt-1">
                    MQ-2 (CH₄), MQ-7 (CO), DHT11/22, SW-420 vibration, water probe, battery divider.
                  </p>
                </div>

                <div className="hidden md:block poster-display text-[32px] text-[#E8862E] text-center">→</div>
                <div className="md:hidden poster-display text-[26px] text-[#E8862E] text-center">↓</div>

                <div className="border-2 border-[#3E8C84] bg-[#15110F] p-4">
                  <p className="poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#3E8C84] m-0">
                    2 · Backend
                  </p>
                  <p className="poster-body text-[15px] text-[#EFE6D2] font-semibold m-0 mt-1">
                    FastAPI + Dual-Layer AI
                  </p>
                  <p className="poster-body text-[13px] text-[#EFE6D2]/80 m-0 mt-1">
                    USB serial bridge → Layer 1 safety rules → Layer 2 Random Forest &amp; XAI → SQLite/Postgres.
                  </p>
                </div>

                <div className="hidden md:block poster-display text-[32px] text-[#E8862E] text-center">→</div>
                <div className="md:hidden poster-display text-[26px] text-[#E8862E] text-center">↓</div>

                <div className="border-2 border-[#E0452F] bg-[#15110F] p-4">
                  <p className="poster-body text-[12px] font-bold uppercase tracking-[0.14em] text-[#E0452F] m-0">
                    3 · Dashboard
                  </p>
                  <p className="poster-body text-[15px] text-[#EFE6D2] font-semibold m-0 mt-1">
                    React 18 Mission Control
                  </p>
                  <p className="poster-body text-[13px] text-[#EFE6D2]/80 m-0 mt-1">
                    WebSocket live telemetry, mine topology map, emergency alarms, and PDF compliance reports.
                  </p>
                </div>
              </div>
            </section>

            {/* Safety Rules & Random Forest */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-[#E0452F]/60 bg-[#1E1815] p-5">
                <h3 className="poster-display text-[26px] text-[#E0452F] m-0 mb-2">
                  Layer 1 · Deterministic Safety Rules
                </h3>
                <p className="poster-body text-[14px] text-[#EFE6D2]/82 m-0 mb-3">
                  Takes absolute precedence for immediate life-safety emergency alarms.
                </p>
                <ul className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 gap-2 poster-body text-[14px] text-[#EFE6D2]">
                  {LAYER_1_RULES.map((rule) => (
                    <li key={rule} className="border border-[#EFE6D2]/22 bg-[#15110F] px-2.5 py-1.5">
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-[#3E8C84]/70 bg-[#1E1815] p-5">
                <h3 className="poster-display text-[26px] text-[#3E8C84] m-0 mb-2">
                  Layer 2 · Random Forest &amp; XAI
                </h3>
                <p className="poster-body text-[15px] leading-[1.52] text-[#EFE6D2]/90 m-0">
                  Uses scikit-learn <code>RandomForestClassifier</code> (120 estimators, 23 engineered
                  features from rolling 5-step windows, 3 risk classes) to produce a 0–100 risk score
                  and threshold/trend-based explanations.
                </p>
                <p className="mt-3 border border-[#F7C843]/60 bg-[#F7C843]/12 px-3 py-2 poster-body text-[14px] font-semibold text-[#F7C843] m-0">
                  Synthetic data disclosure: Trained and evaluated on 6,000 synthetic prototype
                  samples (98% accuracy on that synthetic set) — not validated on real mine data.
                </p>
              </div>
            </section>

            {/* Stack & GitHub */}
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#EFE6D2]/20 pt-6">
              <div className="flex flex-wrap gap-2">
                {['Python', 'FastAPI', 'SQLAlchemy', 'Scikit-learn', 'React 18', 'TypeScript', 'WebSocket', 'ESP32', 'Arduino Uno', 'pytest', 'Docker'].map((tag) => (
                  <span key={tag} className="border border-[#EFE6D2]/28 bg-[#1E1815] px-3 py-1 poster-body text-[13px] font-semibold">
                    {tag}
                  </span>
                ))}
              </div>
              <a
                href="https://github.com/Silpika29/mine-minds-rover"
                target="_blank"
                rel="noreferrer"
                className="poster-btn-primary no-underline min-h-[56px] px-6 text-[15px] shrink-0"
              >
                View on GitHub
              </a>
            </section>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
