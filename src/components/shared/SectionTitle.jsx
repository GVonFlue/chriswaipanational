'use client';

import { useEffect, useRef, useState } from 'react';

import RansomText from './RansomText';
import { seedToInt } from './TornScrap';

/**
 * Section titles that write themselves.
 *
 * The heading is real, selectable, screen-reader-readable text. It reveals left
 * to right on scroll into view as though a hand were writing it, and the brush
 * stroke beneath it draws its own line using stroke-dasharray and
 * stroke-dashoffset.
 *
 * Under prefers-reduced-motion both land finished on first paint: globals.css
 * clears the clip-path and zeroes the dash offset, so nothing is ever hidden
 * behind a transition.
 */

const STROKES = [
  'M4 16 C 70 6, 150 20, 226 10 C 300 1, 380 17, 452 8',
  'M6 11 C 84 21, 156 5, 232 14 C 308 23, 384 6, 450 15',
  'M3 14 C 62 4, 138 21, 214 12 C 296 3, 374 19, 452 11',
];

/**
 * Arms the write-on effect only when it is safe to hide the text for a moment,
 * and reveals it when the element scrolls in.
 *
 * `armed` is false unless all of these hold: we are in a browser, motion is not
 * reduced, IntersectionObserver exists, and the element is still below the fold.
 * A heading that is already on screen is never armed, so it is simply readable.
 * A two second failsafe reveals anything that somehow never gets an
 * intersection callback.
 */
export function useWriteOn() {
  const ref = useRef(null);
  const [armed, setArmed] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      // Already visible. Leave it alone rather than clipping words someone is
      // in the middle of reading.
      return undefined;
    }

    setArmed(true);

    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setInView(true);
            obs.disconnect();
          }
        }
      },
      { rootMargin: '-8% 0px -8% 0px' }
    );
    obs.observe(el);

    const failsafe = window.setTimeout(() => setInView(true), 2000);

    return () => {
      obs.disconnect();
      window.clearTimeout(failsafe);
    };
  }, []);

  return [ref, armed, inView];
}

export default function SectionTitle({
  children,
  id,
  as: Tag = 'h2',
  eyebrow = null,
  tone = 'ink',
  className = '',
  strokeColor,
  /* The lower bound used to be 1.9rem, which on a 390px screen wrapped every
     two-word title onto two lines of ransom blocks and put the heading block at
     roughly 250px before any content. Desktop is unchanged. */
  size = 'clamp(1.55rem, 6.6vw, 3.6rem)',
}) {
  const [ref, armed, inView] = useWriteOn();
  const d = STROKES[seedToInt(String(children)) % STROKES.length];

  return (
    <div
      ref={ref}
      className={[
        'section-title',
        armed ? 'is-armed' : '',
        inView ? 'is-in' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {eyebrow ? <div className="mb-3">{eyebrow}</div> : null}
      <Tag id={id} className="m-0" style={{ fontSize: size }}>
        <span className="section-title__text">
          <RansomText text={String(children)} />
        </span>
      </Tag>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 456 26"
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height: '0.3em', marginTop: '0.05em' }}
      >
        <path
          className="brush-stroke"
          style={{ '--stroke-len': 520 }}
          d={d}
          fill="none"
          stroke={strokeColor || 'var(--punk-red)'}
          strokeWidth="9"
          strokeLinecap="round"
          pathLength="520"
        />
      </svg>
    </div>
  );
}
