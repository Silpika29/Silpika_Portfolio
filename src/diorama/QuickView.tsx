import { SITE_CONTENT } from '../content';
import { BIKE_MODEL_CREDIT } from './offDutyData';
import {
  APPROVED_NARL_BULLETS,
  BA_BULLETS,
  RECRUITER_SKILLS_GROUPS,
  VERIFIED_PROJECTS,
} from './chapters';

interface QuickViewProps {
  reasonMessage?: string | null;
  canReturnToDiorama: boolean;
  onReturnToDiorama?: () => void;
}

export function QuickView({
  reasonMessage,
  canReturnToDiorama,
  onReturnToDiorama,
}: QuickViewProps) {
  return (
    <main
      id="quick-view"
      data-quick-view
      className="min-h-screen bg-[#15110F] text-[#EFE6D2] pt-22 pb-20 px-5 sm:px-10"
    >
      <div className="mx-auto max-w-[980px] flex flex-col gap-12">
        {reasonMessage && (
          <div className="border border-[#3E8C84] bg-[#3E8C84]/14 px-4 py-3 poster-body text-[14px] text-[#EFE6D2]">
            {reasonMessage}
          </div>
        )}

        {/* Header */}
        <section className="flex flex-col gap-4 border-b border-[#EFE6D2]/20 pb-8">
          <p className="poster-eyebrow text-[#F7C843] m-0">
            Quick View · Recruiter Summary
          </p>
          <h1 className="poster-display text-[clamp(44px,10vw,78px)] leading-[0.95] text-[#EFE6D2] m-0">
            {SITE_CONTENT.profile.name}
          </h1>
          <p className="poster-body text-[19px] sm:text-[22px] text-[#F7C843] font-semibold m-0">
            {SITE_CONTENT.profile.role} · {SITE_CONTENT.profile.location}
          </p>
          <p className="poster-body text-[17px] leading-[1.58] text-[#EFE6D2]/90 max-w-2xl m-0">
            {SITE_CONTENT.profile.shortBio}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            {__HAS_RESUME_PDF__ && (
              <a
                href={SITE_CONTENT.profile.resumeUrl}
                download
                className="poster-btn-primary no-underline"
              >
                Download Resume
              </a>
            )}
            <a
              href={`mailto:${SITE_CONTENT.contact.email}`}
              className="poster-btn-secondary no-underline"
            >
              Email: {SITE_CONTENT.contact.email}
            </a>
            {canReturnToDiorama && onReturnToDiorama && (
              <button
                type="button"
                onClick={onReturnToDiorama}
                className="poster-btn-secondary"
              >
                Explore 3D Diorama
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-4 pt-1 poster-body text-[15px]">
            {SITE_CONTENT.links
              .filter((link) => link.id !== 'resume')
              .map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#3E8C84] hover:text-[#F7C843] font-semibold underline underline-offset-4"
                >
                  {link.label} ({link.handle})
                </a>
              ))}
          </div>
        </section>

        {/* Internships */}
        <section aria-labelledby="qv-internships" className="flex flex-col gap-5">
          <h2 id="qv-internships" className="poster-display text-[38px] text-[#EFE6D2] m-0">
            Internships &amp; Experience
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <article className="border border-[#EFE6D2]/26 bg-[#1E1815] p-5 flex flex-col gap-3">
              <div>
                <h3 className="poster-display text-[28px] text-[#F7C843] m-0">NARL, ISRO</h3>
                <p className="poster-body text-[15px] font-semibold text-[#EFE6D2]/88 m-0 mt-0.5">
                  AI/ML Research Intern · Jun 2025 – Jul 2025
                </p>
              </div>
              <ul className="list-none m-0 p-0 flex flex-col gap-2 poster-body text-[15px] leading-[1.45] text-[#EFE6D2]/90">
                {APPROVED_NARL_BULLETS.map((item) => (
                  <li key={item} className="pl-3 border-l-2 border-[#E8862E]">
                    {item}
                  </li>
                ))}
              </ul>
            </article>

            <article className="border border-[#EFE6D2]/26 bg-[#1E1815] p-5 flex flex-col gap-3">
              <div>
                <h3 className="poster-display text-[28px] text-[#F7C843] m-0">British Airways</h3>
                <p className="poster-body text-[15px] font-semibold text-[#EFE6D2]/88 m-0 mt-0.5">
                  Virtual experience program (Forage) · Dec 2024
                </p>
              </div>
              <ul className="list-none m-0 p-0 flex flex-col gap-2 poster-body text-[15px] leading-[1.45] text-[#EFE6D2]/90">
                {BA_BULLETS.map((item) => (
                  <li key={item} className="pl-3 border-l-2 border-[#3E8C84]">
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* Projects */}
        <section aria-labelledby="qv-projects" className="flex flex-col gap-5">
          <h2 id="qv-projects" className="poster-display text-[38px] text-[#EFE6D2] m-0">
            Projects
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {VERIFIED_PROJECTS.map((project) => (
              <article
                key={project.id}
                className="border border-[#EFE6D2]/26 bg-[#1E1815] p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="poster-display text-[26px] text-[#F7C843] m-0">
                      {project.title}
                    </h3>
                    <p className="poster-body text-[14px] text-[#EFE6D2]/80 m-0 mt-0.5">
                      {project.tagline}
                    </p>
                  </div>
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="poster-body text-[13px] font-semibold text-[#3E8C84] hover:text-[#F7C843] underline shrink-0"
                  >
                    Repo
                  </a>
                </div>
                <p className="poster-body text-[15px] leading-[1.48] text-[#EFE6D2]/90 m-0">
                  {project.summary}
                </p>
                {project.impact && (
                  <p className="poster-body text-[14px] font-semibold text-[#E8862E] m-0">
                    {project.impact}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                  {project.stack.map((tag) => (
                    <span
                      key={tag}
                      className="border border-[#EFE6D2]/24 bg-[#15110F] px-2 py-0.5 poster-body text-[12px] text-[#EFE6D2]/88"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Skills */}
        <section aria-labelledby="qv-skills" className="flex flex-col gap-5">
          <h2 id="qv-skills" className="poster-display text-[38px] text-[#EFE6D2] m-0">
            Skills
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {RECRUITER_SKILLS_GROUPS.map((group) => (
              <div key={group.title} className="border border-[#EFE6D2]/24 bg-[#1E1815] p-4">
                <h3 className="poster-body text-[14px] font-bold uppercase tracking-[0.12em] text-[#F7C843] m-0 mb-2">
                  {group.title}
                </h3>
                <p className="poster-body text-[14px] leading-[1.55] text-[#EFE6D2]/88 m-0">
                  {group.items.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Education, Certifications & Awards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[#EFE6D2]/20 pt-8">
          <div className="flex flex-col gap-3">
            <h2 className="poster-display text-[32px] text-[#EFE6D2] m-0">Education</h2>
            {SITE_CONTENT.journey
              .filter((item) => item.kind === 'education')
              .map((edu) => (
                <div key={edu.id} className="border-l-2 border-[#E8862E] pl-3.5">
                  <p className="poster-body text-[15px] font-bold text-[#EFE6D2] m-0">
                    {edu.title} ({edu.period})
                  </p>
                  <p className="poster-body text-[14px] text-[#EFE6D2]/82 m-0">
                    {edu.organization} · {edu.summary}
                  </p>
                </div>
              ))}
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <h2 className="poster-display text-[32px] text-[#EFE6D2] m-0 mb-2">
                Certifications
              </h2>
              <ul className="list-none m-0 p-0 flex flex-col gap-1.5 poster-body text-[14px] text-[#EFE6D2]/88">
                {SITE_CONTENT.certifications.map((cert) => (
                  <li key={cert}>· {cert}</li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="poster-display text-[28px] text-[#EFE6D2] m-0 mb-2">
                Leadership &amp; Awards
              </h2>
              <ul className="list-none m-0 p-0 flex flex-col gap-1.5 poster-body text-[14px] text-[#F7C843]">
                {SITE_CONTENT.leadershipAndAwards.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <footer className="pt-4 border-t border-[#EFE6D2]/12 poster-body text-[12px] text-[#EFE6D2]/60">
          3D asset credits: {BIKE_MODEL_CREDIT}
        </footer>
      </div>
    </main>
  );
}
