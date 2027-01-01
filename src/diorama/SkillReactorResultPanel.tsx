import { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  REACTOR_ELEMENTS,
  type ReactionResult,
  type ReactorProjectRef,
} from './skillReactorData';
import type { DioramaChapterId } from './chapters';

function ProjectMiniArt({ id, accent }: { id: DioramaChapterId; accent: string }) {
  // Original stylized miniature diorama SVG badges (zero logos or external assets)
  return (
    <div
      className="w-full h-[96px] border border-[#EFE6D2]/15 bg-[#120F0D] flex items-center justify-center overflow-hidden shrink-0"
      aria-hidden="true"
    >
      <svg viewBox="0 0 240 96" className="w-full h-full">
        <rect x="0" y="0" width="240" height="96" fill="#171311" />
        <ellipse cx="120" cy="84" rx="88" ry="12" fill={accent} opacity="0.18" />
        {id === 'narl' && (
          <>
            <rect x="52" y="54" width="44" height="24" fill="#3A464D" stroke="#EFE6D2" strokeWidth="2" />
            <rect x="60" y="60" width="10" height="10" fill="#6CE5D8" />
            <rect x="76" y="60" width="10" height="10" fill="#F7C843" />
            <line x1="150" y1="78" x2="150" y2="48" stroke="#EFE6D2" strokeWidth="3" />
            <path d="M124 48 Q150 68 176 48" fill="none" stroke={accent} strokeWidth="5" />
            <circle cx="150" cy="36" r="4" fill="#F7C843" />
            <circle cx="150" cy="36" r="14" fill="none" stroke="#6CE5D8" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="150" cy="36" r="24" fill="none" stroke="#6CE5D8" strokeWidth="1" opacity="0.5" />
          </>
        )}
        {id === 'ba' && (
          <>
            <rect x="30" y="64" width="180" height="10" fill="#3A464D" />
            <line x1="42" y1="69" x2="198" y2="69" stroke="#F7C843" strokeWidth="2" strokeDasharray="10 8" />
            <rect x="158" y="34" width="22" height="32" fill="#4A5A60" stroke="#EFE6D2" strokeWidth="2" />
            <rect x="154" y="28" width="30" height="10" fill="#F7C843" />
            <path d="M62 44 L112 44 L126 52 L112 56 L62 56 L50 40 L60 40 Z" fill="#EFE6D2" stroke="#15110F" strokeWidth="1.5" />
            <polygon points="84,44 96,28 104,44" fill={accent} />
          </>
        )}
        {id === 'mine-minds' && (
          <>
            <path d="M38 78 L60 22 L180 22 L202 78 Z" fill="#4A3426" stroke="#EFE6D2" strokeWidth="2" />
            <rect x="64" y="36" width="112" height="12" fill="#1F1814" />
            <rect x="54" y="54" width="132" height="14" fill="#1F1814" />
            <rect x="92" y="56" width="28" height="10" fill={accent} rx="2" />
            <circle cx="98" cy="68" r="3" fill="#F7C843" />
            <circle cx="114" cy="68" r="3" fill="#F7C843" />
            <circle cx="152" cy="61" r="4" fill="#46C93A" opacity="0.7" />
            <line x1="120" y1="22" x2="120" y2="8" stroke="#F7C843" strokeWidth="2" />
            <circle cx="120" cy="8" r="3" fill="#F7C843" />
          </>
        )}
        {id === 'rythuvani' && (
          <>
            <rect x="28" y="56" width="184" height="22" fill="#4E8C46" />
            <line x1="36" y1="64" x2="204" y2="64" stroke="#85C76E" strokeWidth="2" />
            <rect x="136" y="34" width="52" height="28" fill="#EFE6D2" stroke="#15110F" strokeWidth="2" />
            <polygon points="128,36 162,16 196,36" fill="#E8862E" stroke="#15110F" strokeWidth="2" />
            <circle cx="82" cy="46" r="9" fill="#C98E64" />
            <rect x="74" y="55" width="16" height="16" fill="#EFE6D2" />
            <path d="M98 42 Q108 32 118 42" fill="none" stroke="#F7C843" strokeWidth="2" />
            <path d="M102 36 Q116 20 130 36" fill="none" stroke="#6CE5D8" strokeWidth="2" />
          </>
        )}
        {id === 'nomadcare' && (
          <>
            <rect x="64" y="32" width="58" height="44" fill="#EFE6D2" stroke="#15110F" strokeWidth="2" />
            <rect x="88" y="40" width="10" height="24" fill="#E0452F" />
            <rect x="81" y="47" width="24" height="10" fill="#E0452F" />
            <rect x="134" y="40" width="44" height="36" fill="#3E8C84" stroke="#15110F" strokeWidth="2" />
            <rect x="144" y="48" width="10" height="12" fill="#F7C843" />
            <path d="M150 20 L182 14 L188 18 L156 26 Z" fill="#EFE6D2" />
          </>
        )}
        {id === 'education-support' && (
          <>
            <rect x="78" y="34" width="84" height="42" fill="#F5E6C8" stroke="#15110F" strokeWidth="2" />
            <polygon points="68,36 120,14 172,36" fill="#C95434" stroke="#15110F" strokeWidth="2" />
            <rect x="108" y="52" width="24" height="24" fill="#6B3E26" />
            <circle cx="52" cy="48" r="6" fill="#F7C843" />
            <circle cx="188" cy="48" r="6" fill="#F7C843" />
            <line x1="58" y1="48" x2="78" y2="48" stroke="#F7C843" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1="162" y1="48" x2="182" y2="48" stroke="#F7C843" strokeWidth="1.5" strokeDasharray="3 3" />
          </>
        )}
        {id === 'saree-try-on' && (
          <>
            <rect x="48" y="28" width="144" height="48" fill="#5A1F2E" stroke="#F7C843" strokeWidth="2" />
            <rect x="72" y="40" width="18" height="32" fill="#E8862E" />
            <rect x="111" y="38" width="18" height="34" fill="#3E8C84" />
            <rect x="150" y="40" width="18" height="32" fill="#F7C843" />
            <line x1="60" y1="36" x2="180" y2="36" stroke="#EFE6D2" strokeWidth="2" />
          </>
        )}
      </svg>
    </div>
  );
}

interface SkillReactorResultPanelProps {
  selectedSkills: string[];
  result: ReactionResult;
  onClose: () => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
}

export function SkillReactorResultPanel({
  selectedSkills,
  result,
  onClose,
  onJumpToChapter,
}: SkillReactorResultPanelProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const hasExact = result.exact.length > 0;
  const cards: Array<{ proj: ReactorProjectRef; matchedSkills: string[] }> = hasExact
    ? result.exact.map((proj) => ({ proj, matchedSkills: selectedSkills }))
    : result.closest.map((proj) => ({ proj, matchedSkills: proj.matchedSkills }));

  const titleText = `Where I used ${selectedSkills.join(' + ')}`;

  return (
    <>
      {/* Soft dark scrim keeping selected skill tiles clearly visible on left (desktop) */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[82] bg-[#0B0908]/72 backdrop-blur-[2px] pointer-events-auto"
      />

      {/* Selected skill chips stay visible on the left side on desktop */}
      <div
        aria-hidden="true"
        className="hidden md:flex fixed top-20 left-8 z-[84] w-[34%] max-w-[420px] flex-col gap-3 pointer-events-auto"
      >
        <p className="poster-eyebrow text-[12px] text-[#F7C843] m-0">Selected skills</p>
        <div className="flex flex-wrap gap-2">
          {selectedSkills.map((id) => {
            const el = REACTOR_ELEMENTS.find((x) => x.id === id);
            return (
              <div
                key={id}
                style={{ borderColor: el?.color ?? '#EFE6D2', backgroundColor: el?.color ?? '#EFE6D2' }}
                className="w-[88px] h-[88px] border-2 text-[#15110F] flex flex-col items-center justify-center text-center px-1 shadow-xl"
              >
                <span className="poster-display text-[30px] leading-none font-bold">{el?.symbol ?? id.slice(0, 2)}</span>
                <span className="poster-body text-[13px] font-bold leading-tight mt-0.5">{el?.shortName ?? id}</span>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          data-reactor-change-skills
          onClick={onClose}
          className="self-start border-2 border-[#EFE6D2]/60 bg-[#15110F]/95 hover:border-[#F7C843] hover:text-[#F7C843] text-[#EFE6D2] px-5 min-h-[52px] poster-body text-[15px] font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]"
        >
          ← Change skills
        </button>
      </div>

      {/* LARGE RIGHT-SIDE RESULT PANEL (60% width desktop, full screen on 375px phone!) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titleText}
        data-reactor-result-panel
        className="fixed inset-0 md:inset-y-14 md:left-auto md:right-0 md:w-[60%] z-[85] bg-[#161210]/98 border-l-0 md:border-l-2 border-[#3E8C84] p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto pointer-events-auto shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EFE6D2]/18 pb-3">
          <div className="min-w-0">
            <p className="poster-eyebrow text-[11px] sm:text-[12px] text-[#6CE5D8] m-0">
              {hasExact
                ? `${cards.length} matching project${cards.length === 1 ? '' : 's'}`
                : 'No exact match'}
            </p>
            <h3
              data-reactor-panel-title
              className="poster-display text-[26px] sm:text-[40px] leading-[1.02] text-[#EFE6D2] m-0 mt-1"
            >
              {titleText}
            </h3>
            {!hasExact && (
              <p data-reactor-no-match-msg className="poster-body text-[16px] sm:text-[18px] font-semibold text-[#F7C843] m-0 mt-1.5">
                No project uses all of these. Closest:
              </p>
            )}
          </div>
          <button
            type="button"
            data-reactor-panel-close
            aria-label="Close results"
            onClick={onClose}
            className="shrink-0 border border-[#EFE6D2]/45 bg-[#15110F] hover:border-[#F7C843] hover:text-[#F7C843] text-[#EFE6D2] px-3.5 min-h-[46px] poster-body text-[14px] font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]"
          >
            Close
          </button>
        </div>

        {/* Big cards: >= 300x260px on desktop, 2 per row; stacked full-width on phone! */}
        {cards.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cards.map(({ proj, matchedSkills }, idx) => (
              <motion.article
                key={proj.id}
                data-reactor-big-card={proj.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.15 }}
                style={{ borderColor: proj.crystalColor }}
                className="border-2 bg-[#1D1815] p-4 flex flex-col justify-between gap-3 md:min-w-[300px] md:min-h-[260px] shadow-lg"
              >
                <div className="flex flex-col gap-2.5">
                  <ProjectMiniArt id={proj.id} accent={proj.crystalColor} />
                  <div>
                    <p className="poster-eyebrow text-[10px] text-[#EFE6D2]/65 m-0">{proj.kind}</p>
                    <h4 className="poster-display text-[26px] sm:text-[28px] leading-[1.05] text-[#EFE6D2] m-0 mt-0.5">
                      {proj.title}
                    </h4>
                  </div>
                  <p className="poster-body text-[16px] sm:text-[18px] leading-[1.35] text-[#EFE6D2]/88 m-0">
                    {proj.oneLiner}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {matchedSkills.map((sk) => {
                      const el = REACTOR_ELEMENTS.find((x) => x.id === sk);
                      return (
                        <span
                          key={sk}
                          style={{
                            borderColor: el?.color ?? '#F7C843',
                            backgroundColor: el?.color ?? '#F7C843',
                          }}
                          className="border px-2.5 py-0.5 poster-body text-[12px] font-extrabold text-[#15110F]"
                        >
                          {sk}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  data-reactor-jump={proj.id}
                  onClick={() => {
                    onClose();
                    onJumpToChapter(proj.id);
                  }}
                  className="w-full min-h-[56px] poster-btn-primary text-[15px] sm:text-[16px] font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]"
                >
                  Go to project
                </button>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="border border-[#EFE6D2]/25 bg-[#1D1815] p-5">
            <p className="poster-body text-[18px] text-[#EFE6D2]/88 m-0">
              No listed diorama project uses this skill yet — it is a core skill from my resume.
            </p>
          </div>
        )}

        {/* Footer "Change skills" (always visible on mobile too!) */}
        <div className="pt-1 pb-4 flex items-center gap-3 md:hidden">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[54px] border-2 border-[#EFE6D2]/55 bg-[#15110F] text-[#EFE6D2] poster-body text-[15px] font-bold cursor-pointer"
          >
            ← Change skills
          </button>
        </div>
      </div>
    </>
  );
}
