import { useState } from 'react';
import { type DioramaChapterId } from './chapters';
import {
  MAX_SELECTED_SKILLS,
  TOOLBOXES,
  TOP_20_SKILLS,
  getProjectsMatchingSkills,
} from './skillsData';

interface SkillObservatoryOverlayProps {
  visible: boolean;
  selectedSkills: string[];
  onToggleSkill: (skill: string) => void;
  onClearSkills: () => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
}

/**
 * Part 2 Skill Observatory HUD:
 *   - Left 42%: Heading "What I know", one line "Pick up to 3. See what I built.",
 *     20 strongest verified skills (4 per group), "Show all skills" toggle for the rest,
 *     and live result card with "Go to project" or "Not in a listed project yet".
 *   - Right 58%: COMPLETELY open clear view of the 3D hilltop observatory, rotating telescope,
 *     avatar looking up, lit gold stars with real-HTML names above the dome, and constellation lines.
 *   - Unselected chips: crisp cream (#EFE6D2). Selected chips: bright yellow (#F7C843).
 *   - Phone (375px): observatory & sky on top, groups stacked cleanly below.
 */
export function SkillObservatoryOverlay({
  visible,
  selectedSkills,
  onToggleSkill,
  onClearSkills,
  onJumpToChapter,
}: SkillObservatoryOverlayProps) {
  const [showAll, setShowAll] = useState(false);
  const matches = getProjectsMatchingSkills(selectedSkills);
  const fullMatches = matches.filter((m) => m.matched.length === selectedSkills.length);
  const canClick = visible ? 'pointer-events-auto' : 'pointer-events-none';

  const renderGroup = (groupIndex: number) => {
    const group = TOOLBOXES[groupIndex];
    const items = showAll ? group.tools : group.tools.filter((sk) => TOP_20_SKILLS.has(sk));
    return (
      <section
        key={group.id}
        data-skill-group={group.id}
        aria-label={group.label}
        className="flex flex-col gap-1 min-w-0"
      >
        <h3
          className="poster-eyebrow text-[11px] leading-none tracking-[0.12em] m-0 flex items-center gap-1.5"
          style={{ color: group.accent }}
        >
          <span
            aria-hidden="true"
            className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: group.accent }}
          />
          {group.label}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {items.map((skill) => {
            const active = selectedSkills.includes(skill);
            const atLimit = !active && selectedSkills.length >= MAX_SELECTED_SKILLS;
            return (
              <button
                key={skill}
                type="button"
                data-skill-chip={skill}
                aria-pressed={active}
                disabled={atLimit}
                onClick={() => onToggleSkill(skill)}
                className={`${canClick} inline-flex items-center gap-1 min-h-[38px] md:min-h-[36px] px-2.5 border poster-body text-[14px] sm:text-[15px] leading-none font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#FFD447] bg-[#F7C843] text-[#15110F] shadow-[0_0_14px_rgba(247,200,67,0.5)]'
                    : atLimit
                      ? 'border-[#EFE6D2]/30 bg-[#EFE6D2]/30 text-[#15110F]/60 cursor-not-allowed'
                      : 'border-[#EFE6D2] bg-[#EFE6D2] text-[#15110F] hover:bg-[#FFF5DC] hover:border-[#F7C843]'
                }`}
              >
                <span aria-hidden="true">{active ? '★' : '☆'}</span>
                <span>{skill}</span>
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div
      data-skill-observatory-hud
      className="w-full h-full flex flex-col justify-end md:justify-center pointer-events-none"
    >
      {/* ==================== DESKTOP: LEFT 42% PANEL | RIGHT 58% OPEN OBSERVATORY ==================== */}
      <div
        data-skill-desktop-tray
        className="hidden md:flex flex-col gap-2.5 w-[42%] max-w-[530px] max-h-full overflow-y-auto pointer-events-auto relative pr-2 py-1"
      >
        <div
          aria-hidden="true"
          className="fixed -top-24 -left-16 -bottom-24 w-[580px] -z-10 pointer-events-none bg-gradient-to-r from-[#15110F] via-[#15110F]/94 to-transparent"
        />

        <div>
          <p className="poster-eyebrow text-[12px] leading-none text-[#F7C843] m-0 mb-1">
            07 · Skill Observatory
          </p>
          <h2
            id="heading-skills"
            className="poster-display text-[clamp(48px,5.8vw,78px)] leading-[0.88] text-[#EFE6D2] m-0"
          >
            What I know
          </h2>
          <p className="poster-body text-[16px] leading-[1.28] text-[#EFE6D2]/90 m-0 mt-1">
            Pick up to 3. See what I built.
          </p>
        </div>

        {/* 5 clearly titled groups (20 strongest skills by default, 4 per group!) */}
        <div className="flex flex-col gap-2">
          {renderGroup(0)}
          {renderGroup(1)}
          {renderGroup(2)}
          {renderGroup(3)}
          {renderGroup(4)}
        </div>

        {/* Toggle for remaining skills */}
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            data-skill-show-all
            onClick={() => setShowAll((p) => !p)}
            className={`${canClick} border border-[#3E8C84] bg-[#3E8C84]/20 hover:bg-[#3E8C84] hover:text-[#15110F] text-[#EFE6D2] px-3 py-1.5 poster-body text-[13px] font-bold cursor-pointer transition-colors`}
          >
            {showAll ? 'Show top 20' : 'Show all skills'}
          </button>
          {selectedSkills.length > 0 && (
            <button
              type="button"
              data-skill-clear
              onClick={onClearSkills}
              className={`${canClick} border border-[#EFE6D2]/35 bg-[#1E1815] hover:border-[#E0452F] hover:text-[#FF9586] text-[#EFE6D2] px-3 py-1.5 poster-body text-[13px] font-semibold cursor-pointer`}
            >
              Clear
            </button>
          )}
        </div>

        {/* Live constellation result card */}
        <div
          data-skill-result-card
          className="border border-[#F7C843]/50 bg-[#1B1613]/96 px-3 py-2 flex flex-col gap-1.5 shadow-xl"
        >
          {selectedSkills.length === 0 ? (
            <p className="poster-body text-[14px] text-[#EFE6D2]/75 m-0">
              Tap a skill to turn the telescope and light its star above the dome.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                {selectedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1 border border-[#F7C843] bg-[#F7C843]/18 px-2 py-0.5 poster-body text-[12.5px] font-bold text-[#F7C843]"
                  >
                    ★ {sk}
                  </span>
                ))}
              </div>
              {matches.length === 0 ? (
                <p data-skill-no-match className="poster-body text-[14px] text-[#EFE6D2]/88 m-0">
                  Not in a listed project yet
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedSkills.length > 1 && fullMatches.length === 0 && (
                    <span className="w-full poster-body text-[12px] text-[#EFE6D2]/70 leading-none">
                      No single project uses all {selectedSkills.length} — showing verified matches:
                    </span>
                  )}
                  {matches.slice(0, 4).map((ref) => (
                    <button
                      key={ref.id}
                      type="button"
                      data-skill-goto={ref.id}
                      onClick={() => onJumpToChapter(ref.id)}
                      className={`${canClick} inline-flex items-center gap-1 border border-[#3E8C84] bg-[#3E8C84]/22 hover:bg-[#3E8C84] hover:text-[#15110F] text-[#EFE6D2] px-2.5 py-1 poster-body text-[13px] font-bold cursor-pointer transition-colors whitespace-nowrap`}
                    >
                      <span>
                        {ref.title}
                        {selectedSkills.length > 1 ? ` (${ref.matched.length}/${selectedSkills.length})` : ''}
                      </span>
                      <span aria-hidden="true">→ Go to project</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ==================== PHONE (375px): SKY ON TOP, 5 STACKED GROUPS BELOW ==================== */}
      <div
        data-skill-mobile-tray
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        className="md:hidden mt-auto w-full max-h-[50vh] overflow-y-auto overscroll-contain pointer-events-auto bg-[#15110F]/96 border-t border-[#F7C843]/40 p-3 flex flex-col gap-2.5"
      >
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0">07 · Skill Observatory</p>
            <h2 className="poster-display text-[36px] leading-[0.9] text-[#EFE6D2] m-0">
              What I know
            </h2>
            <p className="poster-body text-[14px] text-[#EFE6D2]/90 m-0 mt-0.5">
              Pick up to 3. See what I built.
            </p>
          </div>
          <button
            type="button"
            data-skill-show-all-mobile
            onClick={() => setShowAll((p) => !p)}
            className="border border-[#3E8C84] bg-[#3E8C84]/20 text-[#EFE6D2] px-2.5 py-1 poster-body text-[12px] font-bold cursor-pointer shrink-0"
          >
            {showAll ? 'Top 20' : 'Show all'}
          </button>
        </div>

        <div
          data-skill-result-card-mobile
          className="border border-[#F7C843]/45 bg-[#1B1613] p-2 flex flex-col gap-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="poster-body text-[12.5px] font-semibold text-[#F7C843]">
              {selectedSkills.length === 0
                ? 'Tap a skill below'
                : `${selectedSkills.length}/3: ${selectedSkills.join(', ')}`}
            </span>
            {selectedSkills.length > 0 && (
              <button
                type="button"
                data-skill-clear-mobile
                onClick={onClearSkills}
                className="border border-[#EFE6D2]/35 bg-[#15110F] text-[#EFE6D2] px-2 py-0.5 poster-body text-[12px] font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          {selectedSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {matches.length === 0 ? (
                <p className="poster-body text-[13px] text-[#EFE6D2]/85 m-0">Not in a listed project yet</p>
              ) : (
                matches.slice(0, 4).map((ref) => (
                  <button
                    key={ref.id}
                    type="button"
                    data-skill-goto-mobile={ref.id}
                    onClick={() => onJumpToChapter(ref.id)}
                    className="border border-[#3E8C84] bg-[#3E8C84]/20 text-[#EFE6D2] px-2 py-1 poster-body text-[12.5px] font-bold cursor-pointer"
                  >
                    {ref.title} → Go to project
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          {renderGroup(0)}
          {renderGroup(1)}
          {renderGroup(2)}
          {renderGroup(3)}
          {renderGroup(4)}
        </div>
      </div>
    </div>
  );
}
