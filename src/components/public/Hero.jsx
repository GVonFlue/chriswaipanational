'use client';

import { useEffect, useRef, useState } from 'react';

import BrushUnderline from '@/components/shared/BrushUnderline';
import DoodleField from '@/components/shared/DoodleField';
import RansomText from '@/components/shared/RansomText';
import RockHorns from '@/components/shared/RockHorns';
import { SongButton } from '@/components/public/SongPlayer';
import TornScrap from '@/components/shared/TornScrap';

/**
 * The hero. Full viewport, black, with three layers moving at different scroll
 * speeds: the doodle field slowest, the torn red paper in the middle, and the
 * cutout portrait fastest and in front.
 *
 * The parallax is a scroll handler writing one CSS variable per layer, gated
 * behind prefers-reduced-motion and behind mount, so with motion off or with no
 * JavaScript every layer simply sits at zero and the hero is fully readable.
 */

/* Higher speed means more lag, which means the layer hangs around longer before
   the next section climbs over it. The portrait is the one people watch, so it
   holds on hardest. */
const LAYERS = [
  { key: 'doodle', speed: 0.14 },
  { key: 'paper', speed: 0.34 },
  { key: 'portrait', speed: 0.72 },
];

function PortraitPlaceholder() {
  // Rendered whenever public/brand/chris-cutout.png is absent. It is meant to
  // look obviously unfinished: a dashed outline and a plain caption, so nobody
  // mistakes a missing asset for a design decision.
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-end"
      style={{
        border: '3px dashed var(--punk-red)',
        minHeight: '46vh',
      }}
    >
      <svg
        viewBox="0 0 200 300"
        className="h-full w-full"
        aria-hidden="true"
        focusable="false"
        preserveAspectRatio="xMidYMax meet"
      >
        {/* A plain bust silhouette. A stand-in, not a likeness. */}
        <path
          d="M100 46c22 0 38 18 38 41 0 16-5 28-13 35 21 7 36 17 44 31 9 15 13 36 14 62 1 16-6 24-22 24H39c-16 0-23-8-22-24 1-26 5-47 14-62 8-14 23-24 44-31-8-7-13-19-13-35 0-23 16-41 38-41z"
          fill="var(--punk-grey)"
          opacity="0.4"
        />
      </svg>
      <span
        className="t-heavy-flat absolute left-1/2 top-1/2 w-full -translate-x-1/2 -translate-y-1/2 px-2 text-center"
        style={{ color: 'var(--punk-paper)', fontSize: '1.0625rem', letterSpacing: '0.1em' }}
      >
        portrait pending
      </span>
    </div>
  );
}

export default function Hero({ headline, subline, hasPortrait = false }) {
  const [offsets, setOffsets] = useState({ doodle: 0, paper: 0, portrait: 0 });
  const rootRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let raf = 0;
    const paint = () => {
      raf = 0;
      const y = window.scrollY || 0;
      /* Capped against the hero's own height, not the viewport. On a phone the
         hero is taller than one screen, so capping at innerHeight froze the lag
         early and the portrait then scrolled away at full speed — which is
         exactly the "goes behind the text too soon" complaint. */
      const limit = rootRef.current?.offsetHeight || window.innerHeight;
      const capped = Math.min(y, limit);
      const next = {};
      for (const l of LAYERS) next[l.key] = Math.round(capped * l.speed);
      setOffsets(next);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(paint);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    paint();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const scrollTo = (id) => (e) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      ref={rootRef}
      className="on-black relative flex min-h-[100svh] items-center overflow-hidden"
      aria-labelledby="hero-headline"
    >
      {/* Back layer: the doodle field, slowest. The parallax offset goes on a
          wrapper so DoodleField stays a plain presentational component. */}
      <div
        aria-hidden="true"
        className="parallax pointer-events-none absolute inset-0"
        style={{ '--par-y': `${offsets.doodle}px` }}
      >
        <DoodleField />
      </div>

      {/* Mid layer: torn red paper. */}
      <div
        aria-hidden="true"
        className="parallax pointer-events-none absolute inset-0"
        style={{ '--par-y': `${offsets.paper}px` }}
      >
        {/* Geometry lives in globals.css under .hero-slab and .hero-strip, not
            in Tailwind utilities: .torn sets position: relative and would win
            the cascade against a utility class. */}
        <TornScrap seed="hero-red-slab" tone="red" className="hero-slab" />
        <TornScrap seed="hero-red-strip" tone="red" className="hero-strip" />

        {/* Flare: spatter, dashes and streaks thrown off the slab, the way the
            stamped artwork on his live site throws marks off its edges. Fixed
            coordinates, not random, so it never reshuffles between renders. */}
        <svg
          className="hero-flare"
          viewBox="0 0 1200 800"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <g fill="var(--punk-red)">
            <rect x="812" y="118" width="96" height="7" transform="rotate(-3 812 118)" />
            <rect x="840" y="140" width="52" height="5" transform="rotate(-3 840 140)" />
            <rect x="60" y="474" width="150" height="8" transform="rotate(-2 60 474)" />
            <rect x="96" y="492" width="72" height="5" transform="rotate(-2 96 492)" />
            <rect x="300" y="560" width="110" height="7" transform="rotate(-1.5 300 560)" />
            <circle cx="932" cy="96" r="6" />
            <circle cx="960" cy="126" r="3.5" />
            <circle cx="906" cy="168" r="4.5" />
            <circle cx="44" cy="452" r="4" />
            <circle cx="24" cy="498" r="6" />
            <circle cx="248" cy="512" r="3.5" />
            <circle cx="430" cy="588" r="4.5" />
            <path d="M918 196l26-7 4 13-26 7z" />
            <path d="M158 508l22-6 3 11-22 6z" />
            <path d="M470 574l20-6 3 10-20 6z" />
          </g>
        </svg>
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-5 py-20 md:grid-cols-[1.25fr_0.75fr] md:px-8">
        <div>
          {/* The full mark, stars included, in paper because this row sits on
              top of the red slab. No separate StarCluster here: the logo brings
              its own three stars and two sets in one corner is just noise. */}
          <div className="mb-6 flex items-center gap-3">
            <RockHorns size={92} color="var(--punk-paper)" withStars />
          </div>

          <h1
            id="hero-headline"
            className="m-0"
            style={{ fontSize: 'clamp(1.9rem, 6.4vw, 4.2rem)' }}
          >
            <RansomText text={headline} />
          </h1>

          <div className="mt-6 max-w-xl">
            <p
              className="m-0"
              style={{ fontSize: 'clamp(1.05rem, 2.4vw, 1.4rem)', color: 'var(--punk-paper)' }}
            >
              {subline}
            </p>
            <BrushUnderline seed="hero-subline" className="mt-1" />
          </div>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              className="btn btn--primary"
              href="#leave-a-message"
              onClick={scrollTo('leave-a-message')}
            >
              Leave a message
            </a>
            <a
              className="btn btn--ghost"
              href="#leave-a-message"
              onClick={scrollTo('leave-a-message')}
            >
              Share a memory
            </a>
            <a
              className="btn btn--ghost"
              href="#leave-a-message"
              onClick={scrollTo('leave-a-message')}
            >
              Add a photo
            </a>
          </div>

          {/* Sound control, right here at the top so nobody has to hunt for a way
              to shut it up. The same switch follows you down the page as the
              floating control. */}
          <div className="mt-6">
            <SongButton />
          </div>
        </div>

        {/* Front layer: the portrait, fastest. */}
        <div
          className="parallax justify-self-center md:justify-self-end"
          style={{ '--par-y': `${offsets.portrait}px`, width: 'min(384px, 86vw)' }}
        >
          {hasPortrait ? (
            <img
              src="/brand/chris-cutout.png"
              alt="Chris Waipa"
              className="block w-full"
              style={{ filter: 'grayscale(1) contrast(1.15)' }}
            />
          ) : (
            <PortraitPlaceholder />
          )}
        </div>
      </div>
    </section>
  );
}
