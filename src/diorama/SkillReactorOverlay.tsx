import { useState } from 'react';
import {
  MAX_REACTOR_SLOTS,
  REACTOR_ELEMENTS,
  REACTOR_PRESETS,
  SKILL_FAMILIES,
  computeReaction,
  countProjectsForSkill,
  type ReactorElement,
} from './skillReactorData';
import type { DioramaChapterId } from './chapters';
import { TOOLBOXES } from './skillsData';

interface SkillReactorOverlayProps {
  visible: boolean;
  selectedSkills: string[];
  onToggleSkill: (skill: string) => void;
  onApplyPreset: (skills: string[]) => void;
  onClearSkills: () => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
}

export function SkillReactorOverlay({
  visible,
  selectedSkills,
  onToggleSkill,
  onApplyPreset,
  onClearSkills,
  onJumpToChapter,
}: SkillReactorOverlayProps) {
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);
  const [showAllModal, setShowAllModal] = useState(false);
  const [dragOverReactor, setDragOverReactor] = useState(false);
  const [flyingTile, setFlyingTile] = useState<{ symbol: string; color: string; x: number; y: number; key: number } | null>(null);

  const ptr = visible ? 'pointer-events-auto' : 'pointer-events-none';
  const result = computeReaction(selectedSkills);

  const triggerFly = (el: ReactorElement, e?: React.MouseEvent<HTMLElement>) => {
    if (!e || typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    setFlyingTile({ symbol: el.symbol, color: el.color, x: r.left, y: r.top, key: Date.now() });
    window.setTimeout(() => setFlyingTile(null), 420);
  };

  const handlePick = (el: ReactorElement, e?: React.MouseEvent<HTMLElement>) => {
    const isRemoving = selectedSkills.includes(el.id);
    if (!isRemoving && selectedSkills.length < MAX_REACTOR_SLOTS) {
      triggerFly(el, e);
    }
    onToggleSkill(el.id);
  };

  const handleDropOnReactor = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverReactor(false);
    const skillId = e.dataTransfer.getData('text/plain');
    if (skillId && !selectedSkills.includes(skillId) && selectedSkills.length < MAX_REACTOR_SLOTS) {
      onToggleSkill(skillId);
    }
  };

  const hoveredEl = hoveredSkill ? REACTOR_ELEMENTS.find((x) => x.id === hoveredSkill) : null;
  const hoveredCount = hoveredEl ? countProjectsForSkill(hoveredEl.id) : 0;

  return (
    <div
      className="relative w-full h-full flex flex-col md:flex-row justify-end md:justify-between overflow-x-hidden"
      data-skill-reactor-overlay
      aria-live="polite"
    >
      {/* Flying element arc animation (desktop 0.4s) */}
      {flyingTile && (
        <div
          key={flyingTile.key}
          aria-hidden="true"
          style={{
            left: flyingTile.x,
            top: flyingTile.y,
            borderColor: flyingTile.color,
            transition: 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1), opacity 400ms ease',
            transform: 'translate3d(420px, -110px, 0) scale(0.55)',
          }}
          className="fixed z-[60] pointer-events-none w-16 h-16 bg-[#15110F] border-2 flex items-center justify-center poster-display text-[24px] text-[#EFE6D2] shadow-xl opacity-90"
        >
          {flyingTile.symbol}
        </div>
      )}

      {/* LEFT 55% (DESKTOP) / BOTTOM 60% (MOBILE): heading, presets, slots, element table & result */}
      <div className="w-full md:w-[56%] max-w-[600px] flex flex-col justify-start gap-1.5 sm:gap-2 pt-1 pb-1 px-1 sm:px-0 overflow-y-auto overflow-x-hidden max-h-[58vh] md:max-h-full bg-[#15110F]/82 md:bg-transparent border-t border-[#EFE6D2]/15 md:border-t-0">
        {/* Heading + Presets */}
        <div className="flex flex-wrap items-center md:items-end justify-between gap-1.5 sm:gap-2">
          <div className="min-w-0">
            <h2
              id="heading-skills"
              className="poster-display text-[24px] sm:text-[clamp(44px,5.2vw,72px)] leading-[0.88] text-[#EFE6D2] m-0 drop-shadow-[0_4px_16px_rgba(21,17,15,0.95)]"
            >
              My skill lab
            </h2>
            <p className="poster-body text-[11px] sm:text-[15.5px] text-[#EFE6D2]/90 m-0 mt-0.5">
              Mix up to 3. See what I built.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {REACTOR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-reactor-preset={preset.id}
                onClick={() => onApplyPreset(preset.skills)}
                className={`${ptr} border border-[#F7C843]/55 bg-[#1B1613]/94 hover:bg-[#F7C843] hover:text-[#15110F] text-[#F7C843] px-2 sm:px-2.5 py-1 poster-body text-[10.5px] sm:text-[12px] font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3 Mix Slots + Clear + Show all skills */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {[0, 1, 2].map((slotIdx) => {
            const skillId = selectedSkills[slotIdx];
            const el = skillId ? REACTOR_ELEMENTS.find((x) => x.id === skillId) : null;
            return (
              <button
                key={slotIdx}
                type="button"
                data-reactor-slot={slotIdx}
                aria-label={el ? `Remove ${el.name}` : `Empty slot ${slotIdx + 1}`}
                disabled={!el}
                onClick={() => el && onToggleSkill(el.id)}
                style={{ borderColor: el ? el.color : 'rgba(239,230,210,0.32)' }}
                className={`${ptr} min-w-[68px] sm:min-w-[92px] h-[34px] sm:h-[42px] px-1.5 sm:px-2 border-2 bg-[#171311]/95 flex items-center justify-center gap-1 poster-body text-[11px] sm:text-[13px] font-bold text-[#EFE6D2] cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
              >
                {el ? (
                  <>
                    <span className="poster-display text-[14px] sm:text-[17px] leading-none" style={{ color: el.color }}>
                      {el.symbol}
                    </span>
                    <span className="truncate max-w-[48px] sm:max-w-[66px]">{el.shortName}</span>
                    <span className="text-[#EFE6D2]/60 text-[11px]" aria-hidden="true">×</span>
                  </>
                ) : (
                  <span className="text-[#EFE6D2]/45">Slot {slotIdx + 1}</span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            data-reactor-clear
            onClick={onClearSkills}
            className={`${ptr} border border-[#EFE6D2]/35 bg-[#15110F]/92 hover:border-[#F7C843] text-[#EFE6D2] h-[34px] sm:h-[42px] px-2.5 sm:px-3 poster-body text-[11px] sm:text-[12px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
          >
            Clear
          </button>
          <button
            type="button"
            data-reactor-show-all
            onClick={() => setShowAllModal(true)}
            className={`${ptr} border border-[#3E8C84] bg-[#3E8C84]/22 hover:bg-[#3E8C84] hover:text-[#15110F] text-[#EFE6D2] h-[34px] sm:h-[42px] px-2.5 sm:px-3 poster-body text-[11px] sm:text-[12px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
          >
            Show all skills
          </button>
        </div>

        {/* Legend + Hover usage count */}
        <div className="hidden sm:flex items-center justify-between gap-2 text-[11px] poster-body leading-none py-0.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {SKILL_FAMILIES.map((fam) => (
              <span key={fam.id} className="inline-flex items-center gap-1.5 text-[#EFE6D2]/92 whitespace-nowrap">
                <span className="w-2.5 h-2.5 shrink-0 inline-block rounded-[2px]" style={{ backgroundColor: fam.color }} />
                <span>{fam.label}</span>
              </span>
            ))}
          </div>
          {hoveredEl && (
            <span data-reactor-hover-tip className="text-[#F7C843] font-bold shrink-0">
              {hoveredEl.name}: {hoveredCount === 0 ? 'resume skill' : `used in ${hoveredCount} project${hoveredCount === 1 ? '' : 's'}`}
            </span>
          )}
        </div>

        {/* 24 Element Table (88x88px on desktop, 4 per row on 375px phone, ZERO faded tiles!) */}
        <div
          role="group"
          aria-label="24 skill elements"
          className="grid grid-cols-4 sm:grid-cols-6 gap-1 sm:gap-2"
        >
          {REACTOR_ELEMENTS.map((el) => {
            const active = selectedSkills.includes(el.id);
            const usage = countProjectsForSkill(el.id);
            return (
              <button
                key={el.id}
                type="button"
                draggable
                data-reactor-tile={el.id}
                aria-pressed={active}
                aria-label={`${el.name}, ${usage === 0 ? 'resume skill' : `used in ${usage} project${usage === 1 ? '' : 's'}`}`}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', el.id)}
                onMouseEnter={() => setHoveredSkill(el.id)}
                onMouseLeave={() => setHoveredSkill((cur) => (cur === el.id ? null : cur))}
                onFocus={() => setHoveredSkill(el.id)}
                onBlur={() => setHoveredSkill((cur) => (cur === el.id ? null : cur))}
                onClick={(e) => handlePick(el, e)}
                style={{
                  borderColor: el.color,
                  backgroundColor: active ? el.color : 'rgba(21,17,15,0.94)',
                  color: active ? '#15110F' : '#EFE6D2',
                }}
                className={`${ptr} relative w-full sm:w-[88px] h-[44px] sm:h-[88px] border-2 px-0.5 sm:px-1 py-0.5 sm:py-1 flex flex-col items-center justify-center text-center cursor-pointer transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7C843]`}
              >
                <span className="poster-display text-[16px] sm:text-[30px] leading-none font-bold">
                  {el.symbol}
                </span>
                <span className="poster-body text-[9.5px] sm:text-[14px] leading-[1.06] font-semibold mt-0.5 line-clamp-2">
                  {el.shortName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Result Card: exact matches (2-col on desktop so all fit!) or honest closest partial matches */}
        {selectedSkills.length > 0 && (
          <div
            data-reactor-result
            className="border border-[#EFE6D2]/30 bg-[#171311]/96 px-2.5 sm:px-3 py-1.5 sm:py-2 flex flex-col gap-1 shadow-xl"
          >
            {result.exact.length > 0 ? (
              <>
                <p className="poster-eyebrow text-[10px] sm:text-[11px] text-[#6CE5D8] m-0">
                  {result.exact.length} match{result.exact.length === 1 ? '' : 'es'} using all {selectedSkills.length} selected
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {result.exact.map((proj) => (
                    <div key={proj.id} className="flex items-center justify-between gap-1.5 border-l-2 pl-2" style={{ borderColor: proj.crystalColor }}>
                      <div className="min-w-0">
                        <p className="poster-body text-[12px] sm:text-[12.5px] font-bold text-[#EFE6D2] m-0 leading-tight truncate">{proj.title}</p>
                        <p className="poster-body text-[10.5px] sm:text-[11px] text-[#EFE6D2]/82 m-0 leading-tight truncate">{proj.oneLiner}</p>
                      </div>
                      <button
                        type="button"
                        data-reactor-jump={proj.id}
                        onClick={() => onJumpToChapter(proj.id)}
                        className={`${ptr} shrink-0 border border-[#F7C843] bg-[#F7C843] text-[#15110F] px-2 py-1 poster-body text-[10.5px] font-extrabold cursor-pointer`}
                      >
                        Go
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p data-reactor-no-match className="poster-eyebrow text-[10px] sm:text-[11px] text-[#F7C843] m-0">
                  No project uses all of these. Closest:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {result.closest.length > 0 ? (
                    result.closest.map((proj) => (
                      <div key={proj.id} className="flex items-center justify-between gap-1.5 border-l-2 pl-2 border-[#EFE6D2]/45">
                        <div className="min-w-0">
                          <p className="poster-body text-[11.5px] sm:text-[12px] font-bold text-[#EFE6D2] m-0 leading-tight truncate">
                            {proj.title} <span className="text-[#F7C843]">({proj.matchedSkills.join(', ')})</span>
                          </p>
                          <p className="poster-body text-[10px] sm:text-[10.5px] text-[#EFE6D2]/75 m-0 leading-tight truncate">{proj.oneLiner}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onJumpToChapter(proj.id)}
                          className={`${ptr} shrink-0 border border-[#EFE6D2]/40 text-[#EFE6D2] hover:border-[#F7C843] hover:text-[#F7C843] bg-transparent px-1.5 py-0.5 poster-body text-[10.5px] font-semibold cursor-pointer`}
                        >
                          Open
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="poster-body text-[12px] text-[#EFE6D2]/80 m-0">
                      Core resume skill — not linked to a listed diorama project yet.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* RIGHT 45% (DESKTOP): invisible drag-and-drop reactor target — NEVER covers the glass reactor! */}
      <div
        data-reactor-dropzone
        onDragOver={(e) => { e.preventDefault(); setDragOverReactor(true); }}
        onDragLeave={() => setDragOverReactor(false)}
        onDrop={handleDropOnReactor}
        className={`hidden md:flex w-[42%] h-full items-end justify-center pb-6 transition-all ${ptr} ${
          dragOverReactor ? 'border-2 border-dashed border-[#6CE5D8] bg-[#3E8C84]/10' : 'pointer-events-none'
        }`}
      >
        {dragOverReactor && (
          <span className="bg-[#15110F]/92 border border-[#6CE5D8] text-[#6CE5D8] px-3 py-1 poster-body text-[13px] font-bold">
            Drop element into reactor
          </span>
        )}
      </div>

      {/* PLAIN READABLE "Show all skills" MODAL */}
      {showAllModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All technical skills"
          data-reactor-all-modal
          className="fixed inset-0 z-[95] bg-[#0B0908]/92 flex items-center justify-center p-4 pointer-events-auto"
          onClick={() => setShowAllModal(false)}
        >
          <div
            className="w-full max-w-[680px] max-h-[82vh] overflow-y-auto bg-[#181412] border-2 border-[#3E8C84] p-5 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="poster-display text-[32px] text-[#EFE6D2] m-0">All skills</h3>
              <button
                type="button"
                data-reactor-close-all
                onClick={() => setShowAllModal(false)}
                className="border border-[#EFE6D2]/40 bg-[#15110F] hover:border-[#F7C843] text-[#EFE6D2] px-3.5 py-2 poster-body text-[14px] font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
            {TOOLBOXES.map((grp) => (
              <section key={grp.id} className="border-t border-[#EFE6D2]/15 pt-3">
                <h4 className="poster-eyebrow text-[12px] m-0 mb-2" style={{ color: grp.accent }}>
                  {grp.label}
                </h4>
                <p className="poster-body text-[15px] text-[#EFE6D2]/92 m-0 leading-relaxed">
                  {grp.tools.join(' · ')}
                </p>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
