import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE_CONTENT } from '../content';
import {
  EarthFromOrbitSvg,
  GroundDishSvg,
  SentSatelliteSvg,
} from './GroundStationArtwork';

interface GroundStationSectionProps {
  prefersReducedMotion: boolean;
  onJumpToChapter: (chapterId: string) => void;
}

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

type SubmitStatus = 'idle' | 'submitting' | 'sent' | 'error';

function isTodo(value: string): boolean {
  return value.trim().toUpperCase().startsWith('TODO');
}

function encodeFormData(data: Record<string, string>): string {
  return new URLSearchParams(data).toString();
}

export function GroundStationSection({
  prefersReducedMotion,
  onJumpToChapter,
}: GroundStationSectionProps) {
  const { groundStation, contact, links } = SITE_CONTENT;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [botField, setBotField] = useState('');

  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [errorNote, setErrorNote] = useState('');

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = 'Please share your name (at least 2 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (message.trim().length < 10) {
      next.message = 'Please write at least 10 characters.';
    }
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (botField.trim().length > 0) return;

    const foundErrors = validate();
    setErrors(foundErrors);
    setErrorNote('');
    if (Object.keys(foundErrors).length > 0) {
      setStatus('idle');
      return;
    }

    setStatus('submitting');

    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData({
          'form-name': groundStation.formName,
          'bot-field': botField,
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });

      if (import.meta.env.DEV) {
        setStatus('error');
        setErrorNote(groundStation.localDevErrorMessage);
        return;
      }

      if (!response.ok) {
        setStatus('error');
        setErrorNote(groundStation.networkErrorMessage);
        return;
      }

      setStatus('sent');
      setName('');
      setEmail('');
      setMessage('');
      setErrors({});
    } catch {
      setStatus('error');
      setErrorNote(
        import.meta.env.DEV
          ? groundStation.localDevErrorMessage
          : groundStation.networkErrorMessage,
      );
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setErrorNote('');
    setErrors({});
  };

  return (
    <section
      id="chapter-ground-station"
      data-chapter-id="ground-station"
      data-chapter-index={6}
      aria-labelledby="heading-ground-station"
      className="band-ground-station relative w-full pt-24 sm:pt-32 overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-10 md:px-16">
        <header className="max-w-2xl mb-12">
          <span className="inline-block border border-[#E0452F] bg-[#E0452F]/18 text-[#F7C843] px-3 py-1 poster-body text-[14px] font-semibold tracking-[0.14em] uppercase mb-4">
            400 km · Contact
          </span>
          <h2
            id="heading-ground-station"
            className="poster-display text-5xl sm:text-6xl md:text-7xl leading-[0.98] text-[#EFE6D2] m-0"
          >
            {groundStation.heading}
          </h2>
          <p className="mt-3 poster-body text-[17px] sm:text-lg text-[#EFE6D2]/88 m-0">
            {groundStation.subtitle}
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Postcard contact form */}
          <div className="lg:col-span-7 poster-plate plate-hatch p-6 sm:p-8 relative overflow-hidden">
            <AnimatePresence mode="wait">
              {status === 'sent' ? (
                <motion.div
                  key="sent-state"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="py-8 flex flex-col items-center text-center gap-4"
                  aria-live="polite"
                >
                  <motion.div
                    initial={prefersReducedMotion ? false : { x: -24, y: 14, opacity: 0 }}
                    animate={prefersReducedMotion ? { x: 0, y: 0, opacity: 1 } : { x: 18, y: -12, opacity: 1 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SentSatelliteSvg className="w-24 h-14" />
                  </motion.div>

                  <p className="poster-eyebrow text-[#3E8C84] m-0">transmission confirmed</p>
                  <h3 className="poster-display text-3xl text-[#EFE6D2] m-0">
                    {groundStation.successTitle}
                  </h3>
                  <p className="poster-body text-sm sm:text-base text-[#EFE6D2]/82 max-w-md m-0">
                    {groundStation.successMessage}
                  </p>
                  <button
                    type="button"
                    data-cursor="write"
                    onClick={handleReset}
                    className="mt-2 poster-btn-primary"
                  >
                    {groundStation.sendAnotherLabel}
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="contact-form"
                  name={groundStation.formName}
                  method="POST"
                  data-netlify="true"
                  data-netlify-honeypot="bot-field"
                  noValidate
                  onSubmit={handleSubmit}
                  initial={false}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-5"
                >
                  <input type="hidden" name="form-name" value={groundStation.formName} />
                  <p className="hidden" aria-hidden="true">
                    <label>
                      Leave empty:
                      <input
                        type="text"
                        name="bot-field"
                        tabIndex={-1}
                        autoComplete="off"
                        value={botField}
                        onChange={(e) => setBotField(e.target.value)}
                      />
                    </label>
                  </p>

                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block poster-body text-[14px] font-semibold tracking-[0.12em] uppercase text-[#F7C843] mb-2"
                    >
                      {groundStation.nameLabel}
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder={groundStation.namePlaceholder}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      className="w-full bg-[#15110F] border border-[#EFE6D2]/30 px-3.5 py-2.5 poster-body text-[17px] text-[#EFE6D2] placeholder:text-[#EFE6D2]/40 focus:border-[#F7C843]"
                    />
                    {errors.name && (
                      <p id="contact-name-error" role="alert" className="mt-1.5 mb-0 poster-note text-base text-[#E8862E]">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block poster-body text-[14px] font-semibold tracking-[0.12em] uppercase text-[#F7C843] mb-2"
                    >
                      {groundStation.emailLabel}
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder={groundStation.emailPlaceholder}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      className="w-full bg-[#15110F] border border-[#EFE6D2]/30 px-3.5 py-2.5 poster-body text-[17px] text-[#EFE6D2] placeholder:text-[#EFE6D2]/40 focus:border-[#F7C843]"
                    />
                    {errors.email && (
                      <p id="contact-email-error" role="alert" className="mt-1.5 mb-0 poster-note text-base text-[#E8862E]">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block poster-body text-[14px] font-semibold tracking-[0.12em] uppercase text-[#F7C843] mb-2"
                    >
                      {groundStation.messageLabel}
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                      }}
                      placeholder={groundStation.messagePlaceholder}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      className="w-full bg-[#15110F] border border-[#EFE6D2]/30 px-3.5 py-2.5 poster-body text-[17px] text-[#EFE6D2] placeholder:text-[#EFE6D2]/40 resize-y focus:border-[#F7C843]"
                    />
                    {errors.message && (
                      <p id="contact-message-error" role="alert" className="mt-1.5 mb-0 poster-note text-base text-[#E8862E]">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {status === 'error' && errorNote && (
                    <div role="alert" className="border border-[#E8862E]/65 bg-[#15110F] p-3.5">
                      <p className="poster-eyebrow text-[#E8862E] m-0">
                        {groundStation.errorTitle}
                      </p>
                      <p className="poster-body text-xs sm:text-sm text-[#EFE6D2]/82 mt-1 mb-0">
                        {errorNote}
                      </p>
                    </div>
                  )}

                  <button
                    type="submit"
                    data-cursor="send"
                    disabled={status === 'submitting'}
                    className="w-full sm:w-auto poster-btn-primary"
                  >
                    {status === 'submitting' ? groundStation.sendingLabel : groundStation.submitLabel}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Direct frequencies */}
          <aside className="lg:col-span-5 poster-plate p-6">
            <div className="flex items-center justify-between gap-3 mb-5">
              <h3 className="poster-display text-2xl text-[#EFE6D2] m-0">
                {groundStation.linksHeading}
              </h3>
              <GroundDishSvg className="w-11 h-11 shrink-0" />
            </div>

            {!isTodo(contact.prompt) && (
              <p className="poster-body text-sm text-[#EFE6D2]/80 mt-0 mb-4">
                {contact.prompt}
              </p>
            )}

            <ul className="list-none m-0 p-0 divide-y divide-[#EFE6D2]/16">
              {!isTodo(contact.email) && (
                <li className="py-3 first:pt-0">
                  <a
                    href={`mailto:${contact.email}`}
                    data-cursor="email"
                    className="flex flex-wrap items-center justify-between gap-2 poster-body text-[17px] text-[#EFE6D2] hover:text-[#F7C843] no-underline break-all"
                  >
                    <span>Email</span>
                    <span className="text-[#F7C843]">{contact.email}</span>
                  </a>
                </li>
              )}

              {links
                .filter((link) => !isTodo(link.url))
                .map((link) => (
                  <li key={link.id} className="py-3 last:pb-0">
                    <a
                      href={link.url}
                      target={link.url.startsWith('http') ? '_blank' : undefined}
                      rel={link.url.startsWith('http') ? 'noreferrer' : undefined}
                      download={link.url.endsWith('.pdf') ? true : undefined}
                      data-cursor="open"
                      className="flex items-center justify-between gap-2 poster-body text-[17px] text-[#EFE6D2] hover:text-[#F7C843] no-underline"
                    >
                      <span>{link.label}</span>
                      <span className="truncate text-[#E8862E]">
                        {isTodo(link.handle) ? 'Open' : link.handle}
                      </span>
                    </a>
                  </li>
                ))}
            </ul>

            {!isTodo(contact.responseNote) && (
              <p className="mt-4 mb-0 poster-note text-lg text-[#E8862E]">
                {contact.responseNote}
              </p>
            )}
          </aside>
        </div>
      </div>

      {/* Finale: Earth from orbit + Back to the hills */}
      <div className="relative mt-20 w-full">
        <div className="relative z-20 flex flex-col items-center text-center px-4 mb-3 sm:-mb-6">
          <p className="poster-note text-xl text-[#EFE6D2]/75 mb-3 m-0">
            {groundStation.earthCaption}
          </p>
          <button
            type="button"
            data-cursor="ascend"
            onClick={() => onJumpToChapter('launchpad')}
            className="poster-btn-secondary"
          >
            {groundStation.backToLaunchpadLabel}
          </button>
        </div>

        <EarthFromOrbitSvg className="w-full h-[240px] sm:h-[300px] md:h-[340px] block" />
      </div>
    </section>
  );
}
