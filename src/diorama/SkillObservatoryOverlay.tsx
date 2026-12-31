import { type DioramaChapterId } from './chapters';
import {
  MAX_SELECTED_SKILLS,
  TOOLBOXES,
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
 * Full-visibility "Skill Observatory" HUD (replaces Workshop):
 *   - Heading "What I know" (100px desktop) + one line "Pick up to 3. See what I built."
 *   - Top-right stays completely clear to frame the 3D hilltop observatory, rotating telescope,
 *     avatar looking up, lit gold stars, and glowing constellation lines.
 *   - ALL 46 technical skills visible at once as 18px-text, 48px-tall star chips in 5 titled groups:
 *     Languages, AI and ML, Data, Web and Backend, Hardware and Tools.
 *   - Zero skill bars, zero percentages, nothing hidden behind a click.
 *   - Phone (375px): starry sky + observatory on top, all 5 groups stacked below.
 */
export function SkillObservatoryOverlay({
  visible,
  selectedSkills,
  onToggleSkill,
  onClearSkills,
  onJumpToChapter,
}: SkillObservatoryOverlayProps) {
  const matches = getProjectsMatchingSkills(selectedSkills);
  const fullMatches = matches.filter((m) => m.matched.length === selectedSkills.length);
  const canClick = visible ? 'pointer-events-auto' : 'pointer-events-none';

  const renderGroup = (groupIndex: number) => {
    const group = TOOLBOXES[groupIndex];
    return (
      <section
        key={group.id}
        data-skill-group={group.id}
        aria-label={group.label}
        className="border border-[#EFE6D2]/22 bg-[#161210]/94 px-2 py-1.5 flex flex-col gap-1 min-w-0"
      >
        <h3
          className="poster-eyebrow text-[11px] leading-none tracking-[0.1em] m-0 flex items-center gap-1.5"
          style={{ color: group.accent }}
        >
          <span
            aria-hidden="true"
            className="inline-block w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: group.accent }}
          />
          {group.label}
        </h3>
        <div className="flex flex-wrap gap-1">
          {group.tools.map((skill) => {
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
                className={`${canClick} inline-flex items-center gap-1 min-h-[48px] px-2 border poster-body text-[18px] leading-none font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#F7C843] bg-[#F7C843] text-[#15110F] shadow-[0_0_16px_rgba(247,200,67,0.45)]'
                    : atLimit
                      ? 'border-[#EFE6D2]/16 bg-[#1B1613]/60 text-[#EFE6D2]/42 cursor-not-allowed'
                      : 'border-[#EFE6D2]/30 bg-[#1D1815]/95 text-[#EFE6D2] hover:border-[#F7C843] hover:text-[#F7C843]'
                }`}
              >
                <span aria-hidden="true" className={active ? 'text-[#15110F]' : 'text-[#F7C843]'}>
                  {active ? '★' : '☆'}
                </span>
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
      className="w-full h-full flex flex-col justify-between gap-2 md:gap-2.5 pointer-events-none"
    >
      {/* ==================== TOP BAND: Heading + Result Card (left) | Open 3D Observatory Sky (right) ==================== */}
      <div className="hidden md:flex items-start justify-between gap-4 min-h-0">
        <div className="flex flex-col gap-1.5 max-w-[610px] pointer-events-auto relative">
          <div
            aria-hidden="true"
            className="fixed -top-20 -left-16 h-[380px] w-[700px] -z-10 pointer-events-none bg-gradient-to-r from-[#15110F] via-[#15110F]/92 to-transparent"
          />
          <p className="poster-eyebrow text-[12px] leading-none text-[#F7C843] m-0 drop-shadow-[0_2px_6px_rgba(21,17,15,0.92)]">
            07 · Skill Observatory
          </p>
          <h2
            id="heading-skills"
            className="poster-display text-[clamp(56px,7.8vw,100px)] leading-[0.86] text-[#EFE6D2] m-0 drop-shadow-[0_4px_18px_rgba(21,17,15,0.95)] whitespace-nowrap"
          >
            What I know
          </h2>
          <p className="poster-body text-[18px] leading-[1.2] text-[#EFE6D2]/92 m-0 drop-shadow-[0_2px_10px_rgba(21,17,15,0.95)]">
            Pick up to 3. See what I built.
          </p>

          {/* Live constellation result card (compact so it never touches Row 1 even with 4 matches!) */}
          <div
            data-skill-result-card
            className="mt-0.5 border border-[#F7C843]/45 bg-[#15110F]/95 px-2.5 py-2 flex flex-col gap-1.5 shadow-xl max-w-[600px]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedSkills.length === 0 ? (
                  <span className="poster-body text-[14px] text-[#EFE6D2]/72">
                    Tap any star chip below to turn the telescope and light a star.
                  </span>
                ) : (
                  selectedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 border border-[#F7C843] bg-[#F7C843]/18 px-2 py-0.5 poster-body text-[13px] font-bold text-[#F7C843]"
                    >
                      ★ {sk}
                    </span>
                  ))
                )}
              </div>
              {selectedSkills.length > 0 && (
                <button
                  type="button"
                  data-skill-clear
                  onClick={onClearSkills}
                  className={`${canClick} border border-[#EFE6D2]/35 bg-[#1E1815] hover:border-[#E0452F] hover:text-[#FF9586] text-[#EFE6D2] px-2.5 py-0.5 poster-body text-[13px] font-semibold cursor-pointer`}
                >
                  Clear
                </button>
              )}
            </div>

            {selectedSkills.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {matches.length === 0 ? (
                  <p
                    data-skill-no-match
                    className="poster-body text-[15px] text-[#EFE6D2]/85 m-0"
                  >
                    Not in a listed project yet
                  </p>
                ) : (
                  <>
                    {selectedSkills.length > 1 && fullMatches.length === 0 && (
                      <span className="w-full poster-body text-[12px] text-[#EFE6D2]/70 leading-none">
                        No single project uses all {selectedSkills.length} together — showing verified matches:
                      </span>
                    )}
                    {matches.slice(0, 4).map((ref) => (
                      <button
                        key={ref.id}
                        type="button"
                        data-skill-goto={ref.id}
                        onClick={() => onJumpToChapter(ref.id)}
                        className={`${canClick} inline-flex items-center gap-1 border border-[#3E8C84] bg-[#3E8C84]/20 hover:bg-[#3E8C84] hover:text-[#15110F] text-[#EFE6D2] px-2 py-1 poster-body text-[12.5px] leading-none font-bold cursor-pointer transition-colors whitespace-nowrap`}
                      >
                        <span>
                          {ref.title}
                          {selectedSkills.length > 1 ? ` (${ref.matched.length}/${selectedSkills.length})` : ''}
                        </span>
                        <span aria-hidden="true">→ Go to project</span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== DESKTOP BOTTOM: ALL 5 GROUPS VISIBLE AT ONCE (ZERO CLIPPING) ==================== */}
      <div
        data-skill-desktop-tray
        className="hidden md:flex flex-col gap-1.5 pointer-events-auto w-full mt-auto"
      >
        <div className="grid grid-cols-[190px_485px_1fr] gap-1.5 items-stretch">
          {renderGroup(0)} {/* Languages */}
          {renderGroup(2)} {/* Data */}
          {renderGroup(4)} {/* Hardware and Tools */}
        </div>
        <div className="grid grid-cols-[1.15fr_0.85fr] gap-1.5 items-stretch">
          {renderGroup(1)} {/* AI and ML */}
          {renderGroup(3)} {/* Web and Backend */}
        </div>
      </div>

      {/* ==================== PHONE (375px): SKY ON TOP, STACKED GROUPS BELOW ==================== */}
      <div
        data-skill-mobile-tray
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        className="md:hidden mt-auto w-full max-h-[54vh] overflow-y-auto overscroll-contain pointer-events-auto bg-[#15110F]/96 border-t border-[#F7C843]/40 p-3 flex flex-col gap-2.5"
      >
        <div>
          <p className="poster-eyebrow text-[11px] text-[#F7C843] m-0">07 · Skill Observatory</p>
          <h2 className="poster-display text-[38px] leading-[0.9] text-[#EFE6D2] m-0">
            What I know
          </h2>
          <p className="poster-body text-[15px] text-[#EFE6D2]/90 m-0 mt-1">
            Pick up to 3. See what I built.
          </p>
        </div>

        {/* Mobile live result card */}
        <div
          data-skill-result-card-mobile
          className="border border-[#F7C843]/45 bg-[#1B1613] p-2.5 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="poster-body text-[13px] font-semibold text-[#F7C843]">
              {selectedSkills.length === 0
                ? 'Tap a star chip below'
                : `${selectedSkills.length}/3 picked: ${selectedSkills.join(', ')}`}
            </span>
            {selectedSkills.length > 0 && (
              <button
                type="button"
                data-skill-clear-mobile
                onClick={onClearSkills}
                className="border border-[#EFE6D2]/35 bg-[#15110F] text-[#EFE6D2] px-2.5 py-1 poster-body text-[12px] font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          {selectedSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {matches.length === 0 ? (
                <p className="poster-body text-[14px] text-[#EFE6D2]/85 m-0">
                  Not in a listed project yet
                </p>
              ) : (
                matches.slice(0, 4).map((ref) => (
                  <button
                    key={ref.id}
                    type="button"
                    data-skill-goto-mobile={ref.id}
                    onClick={() => onJumpToChapter(ref.id)}
                    className="border border-[#3E8C84] bg-[#3E8C84]/20 text-[#EFE6D2] px-2.5 py-1.5 poster-body text-[13px] font-bold cursor-pointer"
                  >
                    {ref.title} → Go to project
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* All 5 groups stacked cleanly */}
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
