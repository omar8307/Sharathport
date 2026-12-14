import { useEffect, useRef, useState } from 'react';
import {
  AVATAR_URL,
  HUTS,
  HutDefinition,
  PROJECT_IMAGES,
  SKILLS_CERTS,
  SKILLS_CRAFT,
  SKILLS_TOOLS,
} from '../data/huts';

interface HutModalProps {
  hut: HutDefinition | null;
  onClose: () => void;
  onVisitNext: (nextHut: HutDefinition) => void;
}

function ProjectImage({
  src,
  alt,
  fallbackIcon,
  fallbackLabel,
}: {
  src: string;
  alt: string;
  fallbackIcon: string;
  fallbackLabel: string;
}) {
  const [errored, setErrored] = useState(false);

  if (errored) {
    return (
      <div className="w-full h-36 rounded bg-gradient-to-br from-light-surface-container to-light-surface-variant border border-light-outline-variant flex flex-col items-center justify-center gap-1 text-light-on-surface-variant">
        <span className="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">
          {fallbackIcon}
        </span>
        <span className="font-label text-label-sm">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className="w-full h-36 object-cover rounded border border-light-outline-variant/40"
    />
  );
}

export function HutModal({ hut, onClose, onVisitNext }: HutModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (hut) {
      setCopiedEmail(false);
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', 'true');
      }
    } else if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }, [hut]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    dialog.addEventListener('cancel', handleCancel);
    return () => dialog.removeEventListener('cancel', handleCancel);
  }, [onClose]);

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('rsharath842@gmail.com').catch(() => {});
    }
    setCopiedEmail(true);
  };

  const nextHut = hut
    ? HUTS[(HUTS.findIndex((h) => h.id === hut.id) + 1) % HUTS.length]
    : HUTS[0];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="hut-modal-title"
      aria-describedby="hut-modal-subtitle hut-modal-body"
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant p-0 max-w-3xl w-[94vw] max-h-[88vh] shadow-xl overflow-hidden"
    >
      {hut && (
        <div className="flex flex-col max-h-[88vh]">
          <header className="flex items-start justify-between gap-gutter-md px-gutter-lg py-gutter-md bg-light-surface-container-low border-b border-light-outline-variant shrink-0">
            <div className="flex items-center gap-gutter-md">
              <div className="w-11 h-11 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  {hut.icon}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 id="hut-modal-title" className="font-headline text-headline-md text-light-on-surface">
                  {hut.name}
                </h2>
                <p id="hut-modal-subtitle" className="font-body text-body-sm text-light-on-surface-variant">
                  {hut.subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close hut panel"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-high cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          <div id="hut-modal-body" className="p-gutter-lg overflow-y-auto flex-1">
            {hut.id === 'profile' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-start">
                <div className="md:col-span-1 flex flex-col items-center gap-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md text-center">
                  {!avatarError ? (
                    <img
                      src={AVATAR_URL}
                      alt="R Sharath portrait"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="w-28 h-28 rounded-full object-cover border-2 border-light-primary"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-headline-lg border-2 border-light-primary">
                      RS
                    </div>
                  )}
                  <h3 className="font-headline text-title-lg text-light-on-surface">R Sharath</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    B.Com BPM Student · UI/UX &amp; Graphic Design
                  </p>
                  <span className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                      location_on
                    </span>
                    <span>Bengaluru, Karnataka</span>
                  </span>
                </div>

                <div className="md:col-span-2 flex flex-col gap-gutter-md">
                  <div>
                    <h3 className="font-headline text-title-lg text-light-on-surface mb-gutter-xs">
                      Creative Profile
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface text-pretty">
                      Second-year B.Com student and self-taught creative designer exploring UI/UX, typography, visual layouts and digital branding. Experienced in developing independent design concepts using Canva and Figma. Seeking creative internships to build practical design experience.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md">
                      <p className="font-label text-label-sm text-light-on-surface-variant mb-1">
                        CURRENT FOCUS
                      </p>
                      <p className="font-title text-title-md text-light-on-surface">
                        Creative Design Internships
                      </p>
                    </div>
                    <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md">
                      <p className="font-label text-label-sm text-light-on-surface-variant mb-1">
                        PORTFOLIO
                      </p>
                      <a
                        href="https://www.behance.net/rsharath"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-title text-title-md text-light-primary hover:underline"
                      >
                        <span>behance.net/rsharath</span>
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          open_in_new
                        </span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {hut.id === 'education' && (
              <div className="flex flex-col gap-gutter-md">
                <article className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                  <div className="flex flex-col gap-1">
                    <span className="inline-flex w-fit px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                      Pursuing · Second Year
                    </span>
                    <h3 className="font-headline text-title-lg text-light-on-surface">Kristu Jayanti</h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      B.Com – Business Process Management
                    </p>
                  </div>
                  <div className="rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm text-left sm:text-right shrink-0">
                    <p className="font-label text-label-sm text-light-on-surface-variant">LATEST SGPA</p>
                    <p className="font-headline text-headline-md text-light-primary tabular-nums">
                      8.06 / 10
                    </p>
                  </div>
                </article>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <article className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
                    <div>
                      <h3 className="font-headline text-title-lg text-light-on-surface">CMR</h3>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        Pre-University (PUC)
                      </p>
                    </div>
                    <p className="font-headline text-headline-md text-light-secondary tabular-nums">
                      83.3%
                    </p>
                  </article>

                  <article className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
                    <div>
                      <h3 className="font-headline text-title-lg text-light-on-surface">
                        Pristine Public School
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant">Class 10</p>
                    </div>
                    <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
                      68%
                    </p>
                  </article>
                </div>
              </div>
            )}

            {hut.id === 'projects' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
                <article className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm h-full">
                  <ProjectImage
                    src={PROJECT_IMAGES.lamborghini}
                    alt="Lamborghini Website Concept"
                    fallbackIcon="directions_car"
                    fallbackLabel="Automotive UI"
                  />
                  <header className="flex flex-col gap-0.5">
                    <h3 className="font-headline text-title-md text-light-on-surface">
                      Lamborghini Website Concept
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">Automotive UI</p>
                  </header>
                  <p className="font-body text-body-sm text-light-on-surface text-pretty">
                    Automotive UI concept featuring model showcases and performance specifications.
                  </p>
                </article>

                <article className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm h-full">
                  <ProjectImage
                    src={PROJECT_IMAGES.monster}
                    alt="Monster Energy UI/UX Concept"
                    fallbackIcon="bolt"
                    fallbackLabel="Brand Digital Experience"
                  />
                  <header className="flex flex-col gap-0.5">
                    <h3 className="font-headline text-title-md text-light-on-surface">
                      Monster Energy UI/UX Concept
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Brand Digital Experience
                    </p>
                  </header>
                  <p className="font-body text-body-sm text-light-on-surface text-pretty">
                    Independent brand-inspired digital interface design.
                  </p>
                </article>

                <article className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-sm h-full">
                  <ProjectImage
                    src={PROJECT_IMAGES.travel}
                    alt="Travel Poster Series"
                    fallbackIcon="map"
                    fallbackLabel="Editorial & Print"
                  />
                  <header className="flex flex-col gap-0.5">
                    <h3 className="font-headline text-title-md text-light-on-surface">
                      Travel Poster Series
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Editorial &amp; Print
                    </p>
                  </header>
                  <p className="font-body text-body-sm text-light-on-surface text-pretty">
                    Designed destination posters exploring composition, typography and visual storytelling.
                  </p>
                </article>
              </div>
            )}

            {hut.id === 'skills' && (
              <div className="flex flex-col gap-gutter-lg">
                <div>
                  <h3 className="font-headline text-title-md text-light-on-surface mb-gutter-sm">
                    Design &amp; Productivity Tools
                  </h3>
                  <div className="flex flex-wrap gap-gutter-sm">
                    {SKILLS_TOOLS.map((tool) => (
                      <span
                        key={tool}
                        className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-label text-label-lg bg-light-primary text-light-on-primary"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-headline text-title-md text-light-on-surface mb-gutter-sm">
                    Core Design Capabilities
                  </h3>
                  <div className="flex flex-wrap gap-gutter-sm">
                    {SKILLS_CRAFT.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-label text-label-lg bg-light-surface-container-low text-light-on-surface border border-light-outline-variant"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-md bg-light-secondary-container/40 border border-light-outline-variant p-gutter-md">
                  <h3 className="font-headline text-title-md text-light-on-surface mb-gutter-sm">
                    Certifications
                  </h3>
                  <div className="flex flex-wrap gap-gutter-sm">
                    {SKILLS_CERTS.map((cert) => (
                      <span
                        key={cert}
                        className="inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          verified
                        </span>
                        <span>{cert}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {hut.id === 'contact' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">EMAIL</span>
                  <p className="font-title text-title-md text-light-on-surface">
                    rsharath842@gmail.com
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="mt-gutter-sm inline-flex w-fit items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      {copiedEmail ? 'check' : 'content_copy'}
                    </span>
                    <span>{copiedEmail ? 'Copied!' : 'Copy Email'}</span>
                  </button>
                </div>

                <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">PHONE</span>
                  <p className="font-title text-title-md text-light-on-surface tabular-nums">
                    +91 9739328415
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Bengaluru, Karnataka
                  </p>
                </div>

                <div className="sm:col-span-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                  <div>
                    <h3 className="font-headline text-title-lg text-light-on-surface">
                      Behance Portfolio
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      View full UI/UX concepts, typography &amp; poster series
                    </p>
                  </div>
                  <a
                    href="https://www.behance.net/rsharath"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors whitespace-nowrap"
                  >
                    <span>Visit Behance</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      open_in_new
                    </span>
                  </a>
                </div>
              </div>
            )}
          </div>

          <footer className="flex items-center justify-between gap-gutter-sm px-gutter-lg py-gutter-md bg-light-surface-container-low border-t border-light-outline-variant shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-high cursor-pointer whitespace-nowrap"
            >
              <span>Back to Village</span>
            </button>
            <button
              type="button"
              onClick={() => onVisitNext(nextHut)}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
            >
              <span>Visit {nextHut.name}</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </footer>
        </div>
      )}
    </dialog>
  );
}
