'use client';

import { useEffect, useRef } from 'react';

import BrushUnderline from '@/components/shared/BrushUnderline';
import DoodleField from '@/components/shared/DoodleField';
import RansomText from '@/components/shared/RansomText';
import RockHorns from '@/components/shared/RockHorns';
import TornScrap from '@/components/shared/TornScrap';

/**
 * The hero. Full viewport, black, with layers moving at different scroll speeds:
 * the doodle field slowest, the torn red paper in the middle, and the cutout
 * portrait in front.
 *
 * Two things about how the portrait moves, because they are not the same on a
 * phone as on a desktop.
 *
 * DESKTOP keeps the parallax: the portrait sits in its own column beside the
 * headline and lags behind the scroll, so it drifts as you move down.
 *
 * MOBILE pins him instead. In a single column the portrait has to fall below the
 * headline and the buttons, which puts it deep into a hero that is already taller
 * than the screen — so by the time you have scrolled far enough to see him, the
 * hero is nearly over and the countdown is already climbing over his chest.
 * Lagging him harder cannot fix that; the geometry is against it. So on mobile he
 * is *held*: once he reaches his mark near the top of the screen he stops moving
 * while the page keeps going underneath him, and he is released at the exact
 * moment the countdown card would touch him.
 *
 * The hold is done by writing the same `--par-y` transform the parallax uses,
 * not by `position: sticky`. Sticky would be the idiomatic answer and needs no
 * JavaScript, but it is fragile in a way that bites silently: any ancestor with a
 * non-visible overflow turns it off with no warning and no error. This page
 * already had exactly that — `overflow-x: hidden` on `body`, which makes body its
 * own scrollport — and a broken sticky looks identical to no feature at all. The
 * transform is explicit, it is the mechanism already proven on these layers, and
 * it can be measured in a test.
 *
 * The parallax handler writes CSS custom properties straight to the layer nodes.
 * It deliberately does NOT go through React state: setState on every scroll frame
 * re-rendered this whole subtree — the ransom headline alone is dozens of spans,
 * plus the flare SVG and the mark — which is what made the scroll choppy on a
 * phone. Direct style writes inside one rAF cost nothing.
 *
 * All of it is gated behind prefers-reduced-motion and behind mount, so with
 * motion off, or with no JavaScript, every layer sits at zero and the hero is
 * fully readable.
 */

/* Higher speed means more lag, which means the layer hangs around longer before
   the next section climbs over it. */
const LAYER_SPEED = {
  doodle: 0.14,
  paper: 0.34,
  portrait: 0.72,
};

/* Matches the breakpoint the mobile sizing uses in globals.css. Above it the
   portrait parallaxes; at or below it, it is held. */
const MOBILE_QUERY = '(max-width: 699px)';

/**
 * Where the pinned portrait sits on a phone, as fractions of the viewport.
 *
 * PIN_BOTTOM is the whole point of the exercise: his lowest edge is held at 44%
 * of the screen, above the middle. The countdown card rises from the bottom, so
 * it necessarily passes the halfway mark before its top edge reaches him — which
 * is the behaviour that was asked for, and it falls out of the geometry rather
 * than out of a guessed delay.
 *
 * These are applied by measuring, not by assuming. A cutout PNG usually carries a
 * good deal of transparent margin around the subject, so capping the element at a
 * flat `38vh` can leave the actual man occupying a fraction of that and looking
 * smaller than he did before. The cap is only ever the space available, and the
 * pin is derived from the height that actually rendered.
 */
const PIN_BOTTOM = 0.44;
const PIN_MIN_TOP = 0.05;

/** Document offset of an element, unaffected by any transform on it. */
function documentTop(node) {
  let el = node;
  let top = 0;
  while (el) {
    top += el.offsetTop;
    el = el.offsetParent;
  }
  return top;
}

function PortraitPlaceholder() {
  // Rendered whenever public/brand/chris-cutout.png is absent. It is meant to
  // look obviously unfinished: a dashed outline and a plain caption, so nobody
  // mistakes a missing asset for a design decision.
  return (
    <div
      className="hero-portrait__placeholder relative flex flex-col items-center justify-end"
      style={{
        border: '3px dashed var(--punk-red)',
        aspectRatio: '3 / 4',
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
  const rootRef = useRef(null);
  const doodleRef = useRef(null);
  const paperRef = useRef(null);
  const portraitRef = useRef(null);

  // Measured once per layout, read every frame. Kept in a ref rather than state
  // so the scroll handler never triggers a render.
  const pinRef = useRef({ active: false, start: 0, travel: 0, top: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const mobile = window.matchMedia(MOBILE_QUERY);

    let raf = 0;
    const paint = () => {
      raf = 0;
      const y = window.scrollY || 0;
      /* Capped against the hero's own height, not the viewport. On a phone the
         hero is taller than one screen, so capping at innerHeight froze the lag
         early and the layer then scrolled away at full speed. */
      const limit = rootRef.current?.offsetHeight || window.innerHeight;
      const capped = Math.min(y, limit);

      const set = (el, px) => {
        if (el) el.style.setProperty('--par-y', `${Math.round(px)}px`);
      };

      set(doodleRef.current, capped * LAYER_SPEED.doodle);
      set(paperRef.current, capped * LAYER_SPEED.paper);

      const pin = pinRef.current;
      if (pin.active) {
        /* The hold, as a transform. Before `start` he moves with the page. From
           `start` he is pushed down by exactly the distance the page has
           travelled, which leaves him stationary on screen. Past `travel` the
           push stops growing, so he resumes moving up and slides behind the
           countdown card. This is what sticky would have done, done explicitly. */
        set(portraitRef.current, Math.min(Math.max(y - pin.start, 0), pin.travel));
      } else {
        set(portraitRef.current, capped * LAYER_SPEED.portrait);
      }
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(paint);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    // Rotating a phone, or dragging a desktop window narrow, swaps which
    // treatment applies. Repaint so a stale offset is not left behind.
    mobile.addEventListener('change', paint);
    paint();

    // The pin geometry depends on laid-out positions, so it is recomputed
    // whenever layout could have changed — never per scroll frame.
    const remeasure = () => {
      const el = portraitRef.current;
      if (!el) return;

      if (!mobile.matches) {
        pinRef.current = { active: false, start: 0, travel: 0, top: 0 };
        el.style.removeProperty('--pin-max-h');
        paint();
        return;
      }

      const vh = window.innerHeight || 0;
      if (!vh) return;

      // Cap first, then measure, so the height read back is the final one.
      el.style.setProperty(
        '--pin-max-h',
        `${Math.round((PIN_BOTTOM - PIN_MIN_TOP) * vh)}px`
      );

      const h = el.offsetHeight;
      const top = h > 0
        ? Math.max(PIN_MIN_TOP * vh, PIN_BOTTOM * vh - h)
        : PIN_MIN_TOP * vh;

      // He starts being held when his own top reaches the mark.
      const start = documentTop(el) - top;

      /* He is held until the countdown has climbed all the way over him, which
         is measured off the card itself rather than guessed at. Releasing him the
         moment the card first touched him held him for only the document gap
         between the two — about 50px, which does not read as a hold at all. This
         holds him for his own height plus that gap instead: the card passes the
         middle of the screen, reaches his lowest edge, and then rises over him
         while he stays put, so he is already behind it by the time he is let go.

         Note what this does NOT need: any extra page height. The hold is
         entirely a transform, so the document is exactly as long as it was. */
      const card = document.querySelector('[aria-label="Countdown"]');
      const cardTop = card ? documentTop(card) : 0;
      const travel = cardTop > 0 ? Math.max(0, cardTop - documentTop(el)) : 0;

      pinRef.current = { active: travel > 0, start, travel, top };
      paint();
    };

    remeasure();

    // A cutout that has not decoded yet measures as zero height.
    const img = portraitRef.current?.querySelector('img');
    if (img && !img.complete) img.addEventListener('load', remeasure);
    window.addEventListener('resize', remeasure);
    mobile.addEventListener('change', remeasure);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', remeasure);
      mobile.removeEventListener('change', remeasure);
      mobile.removeEventListener('change', paint);
      if (img) img.removeEventListener('load', remeasure);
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
      className="on-black relative flex min-h-[100svh] items-center"
      aria-labelledby="hero-headline"
    >
      {/* The clipping lives on the two background layers rather than on the
          section. It used to be `overflow-hidden` up there, which was fine while
          everything moved by transform — but overflow on an ancestor also clips a
          sticky descendant, so the section could not hold the mobile portrait
          past its own bottom edge. These wrappers are `inset-0`, so the clip
          rectangle is identical and nothing about the slab or the flare
          changes. */}

      {/* Back layer: the doodle field, slowest. The parallax offset goes on a
          wrapper so DoodleField stays a plain presentational component. */}
      <div
        ref={doodleRef}
        aria-hidden="true"
        className="parallax pointer-events-none absolute inset-0 overflow-hidden"
      >
        <DoodleField />
      </div>

      {/* Mid layer: torn red paper. */}
      <div
        ref={paperRef}
        aria-hidden="true"
        className="parallax pointer-events-none absolute inset-0 overflow-hidden"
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

      <div className="hero-copy relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-5 py-20 md:grid-cols-[1.25fr_0.75fr] md:px-8">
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
        </div>

        {/* Front layer: the portrait. Parallax on desktop, sticky on mobile —
            see the note at the top of this file. Width and the sticky behaviour
            both live in globals.css so the two treatments sit next to each other
            and neither needs an inline override.

            The slot is not decoration. A sticky grid item is confined to its own
            grid area rather than to the container's padding box, so with the
            portrait as the grid item directly there was nowhere to stick to and
            it simply scrolled away. The slot is the grid item, it carries the
            travel as bottom padding, and the portrait sticks inside it. */}
        <div className="hero-portrait-slot">
          <div ref={portraitRef} className="parallax hero-portrait">
            {hasPortrait ? (
              <img
                src="/brand/chris-cutout.png"
                alt="Chris Waipa"
                className="hero-portrait__img block"
                style={{ filter: 'grayscale(1) contrast(1.15)' }}
              />
            ) : (
              <PortraitPlaceholder />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
