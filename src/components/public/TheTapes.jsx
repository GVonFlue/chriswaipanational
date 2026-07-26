'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import AddYours from '@/components/shared/AddYours';
import DoodleField from '@/components/shared/DoodleField';
import Rail from '@/components/shared/Rail';
import RansomText from '@/components/shared/RansomText';
import RockHorns from '@/components/shared/RockHorns';
import SectionTitle from '@/components/shared/SectionTitle';
import TapeLabel from '@/components/shared/TapeLabel';
import TornScrap, { tiltFor } from '@/components/shared/TornScrap';

/**
 * THE TAPES. Photos and videos.
 *
 * Photos render as instant-camera prints on the doodle field and open in a
 * lightbox. Videos are pasted links only in v1, no uploads: YouTube and Vimeo
 * become thumbnail cards with a red play triangle, and anything else becomes a
 * labelled torn-paper card that opens in a new tab.
 */

function videoKind(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = u.searchParams.get('v');
      if (id) return { kind: 'youtube', id };
    }
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1);
      if (id) return { kind: 'youtube', id };
    }
    if (host === 'vimeo.com') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return { kind: 'vimeo', id };
    }
    return { kind: 'link', host };
  } catch {
    return { kind: 'link', host: 'link' };
  }
}

function Print({ item, onOpen }) {
  const tilt = tiltFor(`print:${item.id}`, 3.4);

  return (
    <button
      type="button"
      className="print block w-full text-left"
      style={{ transform: `rotate(${tilt}deg)` }}
      onClick={() => onOpen(item)}
      aria-label={`Open photo from ${item.name}`}
    >
      <span className="print__frame print__frame--auto block">
        {item.placeholder || !item.url ? (
          // No file behind this one. It renders as a branded card rather than a
          // broken image, and says so.
          <span className="flex w-full flex-col items-center justify-center gap-3 px-3 py-14 text-center">
            <RockHorns size={46} color="var(--punk-red)" />
            <span
              className="t-heavy-flat"
              style={{
                color: 'var(--punk-paper)',
                fontSize: '1.0625rem',
                letterSpacing: '0.08em',
              }}
            >
              photo pending
            </span>
          </span>
        ) : (
          // No fixed ratio, no cropping. A real pile of prints is not all one
          // shape either.
          <img
            className="print__img"
            src={item.url}
            alt={`Photo from ${item.name}`}
            loading="lazy"
          />
        )}
      </span>

      {/* Nothing under a print but the signature. The words belong on the
          person's scrap over on the wall, not repeated here as a truncated
          fragment ending mid-sentence. */}
      <span className="print__sig">{item.name}</span>
    </button>
  );
}

function VideoCard({ item }) {
  const info = videoKind(item.video_url || '');
  const tilt = tiltFor(`vid:${item.id}`, 2.6);
  const [thumbBroken, setThumbBroken] = useState(false);

  if (info.kind === 'youtube' || info.kind === 'vimeo') {
    const thumb =
      info.kind === 'youtube'
        ? `https://i.ytimg.com/vi/${info.id}/hqdefault.jpg`
        : null;

    return (
      <a
        href={item.video_url}
        target="_blank"
        rel="noopener noreferrer"
        className="print block no-underline"
        style={{ transform: `rotate(${tilt}deg)`, color: 'var(--punk-ink)' }}
      >
        <span className="print__frame block">
          {/* If the thumbnail host is unreachable the card falls back to plain
              black rather than showing a broken-image glyph. */}
          {thumb && !thumbBroken ? (
            <img
              className="print__img"
              src={thumb}
              alt=""
              onError={() => setThumbBroken(true)}
            />
          ) : (
            <span className="block h-full w-full" style={{ background: 'var(--punk-black)' }} />
          )}
          <span className="play-triangle" aria-hidden="true" />
        </span>
        <span className="mt-3 block px-1">
          <TapeLabel size="sm">
            {info.kind === 'youtube' ? 'YouTube' : 'Vimeo'}
          </TapeLabel>
        </span>
        <span className="print__sig">{item.name}</span>
      </a>
    );
  }

  return (
    <TornScrap
      as="a"
      seed={`link:${item.id}`}
      tone="paper"
      href={item.video_url}
      target="_blank"
      rel="noopener noreferrer"
      className="block px-5 py-6 no-underline"
      style={{ transform: `rotate(${tilt}deg)`, color: 'var(--punk-ink)' }}
    >
      <TapeLabel size="sm">Link</TapeLabel>
      <span className="print__sig">{item.name}</span>
      <span className="mt-2 block" style={{ fontSize: '0.95rem', wordBreak: 'break-all' }}>
        {info.host}
      </span>
    </TornScrap>
  );
}

function Lightbox({ item, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo from ${item.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl"
        onClick={(e) => e.stopPropagation()}
        role="presentation"
      >
        <div className="print" style={{ transform: 'none' }}>
          <div className="print__frame print__frame--auto">
            {item.placeholder || !item.url ? (
              <div className="flex w-full flex-col items-center justify-center gap-4 py-20">
                <RockHorns size={70} color="var(--punk-red)" />
                <p
                  className="t-heavy-flat m-0"
                  style={{ color: 'var(--punk-paper)', letterSpacing: '0.08em' }}
                >
                  photo pending
                </p>
              </div>
            ) : (
              <img
                className="print__img"
                src={item.url}
                alt={`Photo from ${item.name}`}
                style={{ maxHeight: '72vh', objectFit: 'contain' }}
              />
            )}
          </div>
          <p className="print__sig">{item.name}</p>
        </div>
        <div className="mt-5 flex justify-center">
          <button type="button" className="btn btn--primary" onClick={onClose} autoFocus>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TheTapes({ items = [], scrollToId = 'leave-a-message' }) {
  const [open, setOpen] = useState(null);

  const goToForm = () => {
    const el = document.getElementById(scrollToId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const sectionRef = useRef(null);

  /* There is deliberately no paging here any more, on any width.
     Paging changed the section's height — page two of seven held one print where
     page one held six — and the collapse dragged the viewport somewhere else
     entirely. Re-anchoring after the re-render made it survivable but never
     right: everything you were looking at had still been swapped out from under
     you. Rail holds every print at once and only ever scrolls sideways, so the
     page cannot reflow and nothing above or below moves. */

  const photos = items.filter((i) => i.type === 'photo');
  const videos = items.filter((i) => i.type === 'video_link' && i.video_url);
  const all = [...photos, ...videos];
  const empty = all.length === 0;

  return (
    <section
      id="the-tapes"
      ref={sectionRef}
      className="on-black relative overflow-hidden py-14 md:py-28"
      aria-labelledby="tapes-heading"
    >
      <DoodleField />

      <div className="relative z-10 mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionTitle
            id="tapes-heading"
            tone="paper"
            eyebrow={<TapeLabel>Pictures and footage</TapeLabel>}
          >
            The Tapes
          </SectionTitle>
          <AddYours label="Add a photo" />
        </div>

        {empty ? (
          <div className="max-w-xl">
            <TornScrap seed="tapes-empty" tone="paper" className="px-6 py-9">
              <p className="m-0" style={{ fontSize: 'clamp(1.2rem, 3.6vw, 1.8rem)' }}>
                <RansomText text="The tapes are blank. Be the first." />
              </p>
              <button
                type="button"
                className="btn btn--primary mt-6"
                onClick={goToForm}
              >
                Add a photo
              </button>
            </TornScrap>
          </div>
        ) : (
          <>
            {/* One rail at every width, holding every print. Back and More
                slide it; the page itself never moves. */}
            <Rail label="The Tapes">
              {all.map((item) =>
                item.type === 'photo' ? (
                  <Print key={item.id} item={item} onOpen={setOpen} />
                ) : (
                  <VideoCard key={item.id} item={item} />
                )
              )}
            </Rail>

          </>
        )}
      </div>

      {open ? <Lightbox item={open} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}
