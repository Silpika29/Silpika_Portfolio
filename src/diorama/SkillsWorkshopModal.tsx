import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { DioramaChapterId } from './chapters';
import {
  TOOLBOXES,
  type ToolboxId,
  getProjectsUsingSkill,
} from './skillsData';

interface SkillsWorkshopModalProps {
  open: boolean;
  initialToolboxId: ToolboxId | null;
  initialShowAll?: boolean;
  onClose: () => void;
  onSelectToolbox: (id: ToolboxId) => void;
  onJumpToChapter: (id: DioramaChapterId) => void;
}

export function SkillsWorkshopModal({
  open,
  initialToolboxId,
  initialShowAll = false,
  onClose,
  onSelectToolbox,
  onJumpToChapter,
}: SkillsWorkshopModalProps) {
  const [showAll, setShowAll] = useState(initialShowAll);
  const [activeBoxId, setActiveBoxId] = useState<ToolboxId>(initialToolboxId ?? 'languages');
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setShowAll(initialShowAll);
    if (initialToolboxId) {
      setActiveBoxId(initialToolboxId);
    }
    setSelectedSkill(null);
  }, [open, initialToolboxId, initialShowAll]);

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

  const activeBox = TOOLBOXES.find((b) => b.id === activeBoxId) ?? TOOLBOXES[0];
  const usageList = selectedSkill ? getProjectsUsingSkill(selectedSkill) : [];

  const handleOpenBox = (id: ToolboxId) => {
    setShowAll(false);
    setActiveBoxId(id);
    setSelectedSkill(null);
    onSelectToolbox(id);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="skills-modal-title"
          data-skills-modal
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#15110F]/84 p-0 sm:p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-[1000px] border-0 sm:border-2 border-[#EFE6D2]/30 bg-[#1B1613] text-[#EFE6D2] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <header className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#EFE6D2]/15 bg-[#15110F]">
              <div className="min-w-0">
                <p className="poster-eyebrow text-[11px] sm:text-[12px] text-[#F7C843] m-0 mb-1">
                  04 · Skills · Workshop
                </p>
                <h2
                  id="skills-modal-title"
                  className="poster-display text-[26px] sm:text-[36px] leading-none m-0 text-[#EFE6D2]"
                >
                  {showAll ? 'All tools at a glance' : 'Open a toolbox'}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-skills-show-all-toggle
                  onClick={() => setShowAll((prev) => !prev)}
                  className="min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-4 border border-[#F7C843]/70 bg-[#26201C] text-[#F7C843] hover:bg-[#F7C843] hover:text-[#15110F] poster-body text-[13px] sm:text-[14px] font-bold cursor-pointer transition-colors"
                >
                  {showAll ? 'Toolboxes' : 'Show all'}
                </button>
                <button
                  type="button"
                  data-skills-close
                  onClick={onClose}
                  className="min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-4 border border-[#EFE6D2]/35 bg-[#1B1613] text-[#EFE6D2] hover:border-[#F7C843] poster-body text-[14px] font-semibold cursor-pointer"
                >
                  Close (Esc)
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
              {/* 5 Toolbox selector buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5" data-toolbox-tabs>
                {TOOLBOXES.map((box) => {
                  const isOpen = !showAll && activeBoxId === box.id;
                  return (
                    <button
                      key={box.id}
                      type="button"
                      data-toolbox-tab={box.id}
                      onClick={() => handleOpenBox(box.id)}
                      style={{
                        borderTopColor: box.color,
                        backgroundColor: isOpen ? box.color : '#15110F',
                      }}
                      className={`border border-[#EFE6D2]/25 border-t-[5px] px-3 py-3 text-left transition-all cursor-pointer flex flex-col gap-0.5 ${
                        isOpen ? 'text-[#15110F] font-bold' : 'text-[#EFE6D2] hover:border-[#F7C843]'
                      }`}
                    >
                      <span className="poster-display text-[17px] sm:text-[18px] leading-tight">
                        {box.label}
                      </span>
                      <span
                        className={`poster-body text-[12px] ${
                          isOpen ? 'text-[#15110F]/80 font-semibold' : 'text-[#EFE6D2]/60'
                        }`}
                      >
                        {box.tools.length} tools
                      </span>
                    </button>
                  );
                })}
              </div>

              {showAll ? (
                /* Readable full list of all 5 toolboxes */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-skills-all-list>
                  {TOOLBOXES.map((box) => (
                    <div
                      key={box.id}
                      style={{ borderTopColor: box.color }}
                      className="border border-[#EFE6D2]/20 border-t-4 bg-[#15110F] p-4 flex flex-col gap-2.5"
                    >
                      <h3 className="poster-display text-[22px] m-0 text-[#EFE6D2]">{box.label}</h3>
                      <div className="flex flex-wrap gap-2">
                        {box.tools.map((tool) => (
                          <button
                            key={tool}
                            type="button"
                            onClick={() => {
                              handleOpenBox(box.id);
                              setSelectedSkill(tool);
                            }}
                            className="px-3 py-1.5 border border-[#EFE6D2]/25 bg-[#231D19] text-[#EFE6D2] hover:border-[#F7C843] poster-body text-[14px] cursor-pointer"
                          >
                            {tool}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Open single toolbox: lid animation banner + rising big tool tags + project jump links */
                <div className="flex flex-col gap-4">
                  <div
                    style={{ borderColor: activeBox.accent }}
                    className="border-2 bg-[#15110F] p-4 sm:p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <span
                          className="poster-eyebrow text-[11px] uppercase tracking-wider"
                          style={{ color: activeBox.accent }}
                        >
                          Lid open · Pick any tool
                        </span>
                        <h3 className="poster-display text-[26px] sm:text-[30px] leading-tight m-0 text-[#EFE6D2]">
                          {activeBox.label}
                        </h3>
                      </div>
                      <span className="poster-body text-[13px] text-[#EFE6D2]/65">
                        Tap a tag to inspect real projects using it
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2.5" data-toolbox-tags>
                      {activeBox.tools.map((tool, i) => {
                        const active = selectedSkill === tool;
                        return (
                          <motion.button
                            key={`${activeBox.id}-${tool}`}
                            type="button"
                            data-skill-tag={tool}
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, delay: i * 0.025 }}
                            onClick={() => setSelectedSkill(tool)}
                            className={`min-h-[46px] px-4 border-2 poster-body text-[16px] font-semibold cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#F7C843] border-[#F7C843] text-[#15110F]'
                                : 'bg-[#231D19] border-[#EFE6D2]/28 text-[#EFE6D2] hover:border-[#F7C843]'
                            }`}
                          >
                            {tool}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected skill usage panel */}
                  <div
                    data-skill-usage-panel
                    className="border border-[#EFE6D2]/20 bg-[#15110F] p-4 flex flex-col gap-3 min-h-[112px]"
                  >
                    {!selectedSkill ? (
                      <p className="m-0 poster-body text-[16px] text-[#EFE6D2]/72">
                        Pick a tool tag above to see which projects, internships, or programs used it.
                      </p>
                    ) : usageList.length > 0 ? (
                      <>
                        <p className="m-0 poster-body text-[16px] text-[#EFE6D2]">
                          Used <strong className="text-[#F7C843]">{selectedSkill}</strong> in:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {usageList.map((u) => (
                            <button
                              key={`${u.id}-${selectedSkill}`}
                              type="button"
                              data-skill-jump={u.id}
                              onClick={() => {
                                onClose();
                                window.setTimeout(() => onJumpToChapter(u.id), 60);
                              }}
                              className="flex items-center justify-between gap-2 border border-[#3E8C84]/70 bg-[#1A2625] hover:bg-[#3E8C84]/25 px-4 py-3 text-left cursor-pointer transition-colors"
                            >
                              <div>
                                <span className="block poster-eyebrow text-[10px] text-[#85E2D7]">
                                  {u.kind}
                                </span>
                                <span className="block poster-display text-[19px] text-[#EFE6D2]">
                                  {u.title}
                                </span>
                              </div>
                              <span className="text-[#F7C843] poster-body text-[14px] font-bold shrink-0">
                                Jump →
                              </span>
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="m-0 poster-body text-[16px] text-[#EFE6D2]/82">
                        <strong className="text-[#F7C843]">{selectedSkill}</strong> is listed on my resume as a core skill across coursework and practice.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
