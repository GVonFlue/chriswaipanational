'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Background music, self hosted, started by the visitor's first scroll.
 *
 * The track is a file in the repo (public/audio/…) and its path arrives as a
 * prop from site.config.js, so swapping the song is a one line config edit and a
 * file drop. Nothing about the audio is hardcoded in here.
 *
 * ---------------------------------------------------------------------------
 * Why this is not four lines of code
 * ---------------------------------------------------------------------------
 *
 * The brief is "start on the first interaction, and make that interaction a
 * scroll". Three things get in the way, and skipping any one of them produces a
 * player that works on the machine it was written on and fails in the wild.
 *
 * 1. A scroll is not a click.
 *
 *    Browsers only allow unmuted playback after what the HTML spec calls user
 *    activation, and the list of events that grant it is short: mousedown,
 *    pointerdown, pointerup, touchend, keydown, click. `scroll`, `wheel` and
 *    `touchmove` are NOT on it. So a scroll can ask for playback, and on desktop
 *    Chrome it usually gets it — a wheel tick is treated as activation there and
 *    a profile that has played media before is trusted anyway — but iOS Safari
 *    will refuse, every time, no matter how far you scroll.
 *
 *    So the scroll is the trigger, as asked. If the browser refuses it, the
 *    component does not give up and does not lie: it stays armed and starts on
 *    the next real activation instead, which on a phone is the first tap on
 *    anything. Either way the button below is visible from the first paint and
 *    starts it on demand.
 *
 * 2. `scroll` fires when nothing has been scrolled.
 *
 *    ScrollReset calls window.scrollTo three times on mount to force every load
 *    back to the hero. Those are programmatic, but they emit ordinary untrusted
 *    `scroll` events, so a plain scroll listener would fire during page setup and
 *    the music would start before the visitor has done a thing — the exact
 *    behaviour this was meant to replace.
 *
 *    Hence the trigger is built on `wheel`, `touchmove` and the scrolling keys:
 *    real input events that scrollTo cannot manufacture. `scroll` itself is
 *    listened for too, because scrollbar dragging and mobile momentum can move
 *    the page without any of those, but it only counts once the reset window has
 *    closed and only if the page has actually travelled past a threshold.
 *
 * 3. Someone who muted it does not want it back.
 *
 *    The choice is remembered for the tab, so muting and then reloading — or
 *    coming back from /admin — stays silent, and the file is never fetched.
 *
 * WCAG 1.4.2 wants a way to stop audio that runs longer than three seconds. The
 * fixed button is it, and it is reachable for the whole scroll.
 */

const STORE_KEY = 'cwn:muted';

// Long enough to cover ScrollReset's three passes (immediate, next frame,
// +120ms) and any late layout shift from images landing.
const RESET_WINDOW_MS = 900;

// A real scroll, not a one pixel twitch from a focus ring or an address bar
// collapsing on a phone.
const SCROLL_THRESHOLD_PX = 20;

// Keys that scroll the page. Anything else is left to the activation pass.
const SCROLL_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'PageDown',
  'PageUp',
  'Home',
  'End',
  ' ',
  'Spacebar',
]);

// Events that actually grant user activation, per the HTML spec. Used only as
// the fallback for when a scroll asked for playback and was refused.
const ACTIVATION_EVENTS = ['pointerdown', 'touchend', 'keydown', 'click'];

function readStoredMute() {
  try {
    return window.sessionStorage.getItem(STORE_KEY) === '1';
  } catch {
    // Private mode, or storage disabled. Not worth failing over.
    return false;
  }
}

function writeStoredMute(muted) {
  try {
    window.sessionStorage.setItem(STORE_KEY, muted ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export default function SongPlayer({ src, title, credit, volume = 0.55 }) {
  const audioRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  // True once a scroll has asked for playback and the browser has said no. Only
  // then does the button start drawing attention to itself.
  const [refused, setRefused] = useState(false);

  /** Ask the element to play, and report honestly whether it worked. */
  const attempt = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return false;
    try {
      await el.play();
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !src) return undefined;

    const startMuted = readStoredMute();
    el.volume = volume;
    el.muted = startMuted;
    setMuted(startMuted);

    // Muted earlier in this tab: no listeners, no playback, no download.
    if (startMuted) return undefined;

    const mountedAt =
      typeof performance !== 'undefined' && performance.now
        ? performance.now()
        : 0;
    const startY = window.scrollY || 0;

    let done = false;
    let scrollDetached = false;
    let activationDetached = false;

    const now = () =>
      typeof performance !== 'undefined' && performance.now
        ? performance.now()
        : mountedAt + RESET_WINDOW_MS + 1;

    // -- pass two: a real activation, for browsers that refused the scroll ----

    const onActivation = async (e) => {
      if (done) return;

      // Ignore the button's own click. It bubbles to window, and pointerdown
      // arrives before click, so without this guard the listener would start
      // playback first and the button's handler would then see a playing
      // element and mute it — the one control that must start the music would
      // instead start it silently.
      if (e && e.target && typeof e.target.closest === 'function'
          && e.target.closest('.song-toggle')) {
        return;
      }

      if (await attempt()) {
        done = true;
        detachActivation();
      }
    };

    const detachActivation = () => {
      if (activationDetached) return;
      activationDetached = true;
      ACTIVATION_EVENTS.forEach((e) =>
        window.removeEventListener(e, onActivation)
      );
    };

    const armActivation = () => {
      if (activationDetached || done) return;
      ACTIVATION_EVENTS.forEach((e) =>
        window.addEventListener(e, onActivation, { passive: true })
      );
    };

    // -- pass one: the scroll ------------------------------------------------

    const onScrolled = async () => {
      if (done) return;
      done = true;
      detachScroll();

      if (await attempt()) return;

      // The scroll was not enough for this browser. Say so on the button and
      // wait for a tap or a key instead of pretending it played.
      done = false;
      setRefused(true);
      armActivation();
    };

    const detachScroll = () => {
      if (scrollDetached) return;
      scrollDetached = true;
      window.removeEventListener('wheel', onWheelOrTouch);
      window.removeEventListener('touchmove', onWheelOrTouch);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScrollEvent);
    };

    // wheel and touchmove cannot be synthesised by scrollTo, so these need no
    // guard beyond "has it happened".
    const onWheelOrTouch = () => onScrolled();

    const onKey = (e) => {
      if (SCROLL_KEYS.has(e.key)) onScrolled();
    };

    // The catch-all: scrollbar drags and momentum, which produce neither a
    // wheel nor a touchmove. Gated so ScrollReset's own scrollTo calls, and any
    // image-driven layout shift, cannot count as a person scrolling.
    const onScrollEvent = () => {
      if (now() - mountedAt < RESET_WINDOW_MS) return;
      if (Math.abs((window.scrollY || 0) - startY) < SCROLL_THRESHOLD_PX) return;
      onScrolled();
    };

    window.addEventListener('wheel', onWheelOrTouch, { passive: true });
    window.addEventListener('touchmove', onWheelOrTouch, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScrollEvent, { passive: true });

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);

    return () => {
      done = true;
      detachScroll();
      detachActivation();
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
    };
  }, [attempt, src, volume]);

  const toggle = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return;

    // Not started yet, so this click is both the activation and the request.
    if (el.paused) {
      el.muted = false;
      setMuted(false);
      writeStoredMute(false);
      setRefused(false);
      await attempt();
      return;
    }

    const next = !el.muted;
    el.muted = next;
    setMuted(next);
    writeStoredMute(next);
  }, [attempt]);

  if (!src) return null;

  const isOff = muted || !playing;
  const label = !playing
    ? `Play the music${title ? `: ${title}` : ''}`
    : muted
      ? 'Turn the music on'
      : 'Mute the music';

  return (
    <>
      {/* preload="none" on purpose. The track is ~1.8MB and play() starts the
          fetch on its own, so nothing is downloaded for a visitor who muted it
          earlier in the tab or who never scrolls. The cost is a fraction of a
          second before the first note, which is a better trade on a phone than
          1.8MB of someone's data plan.

          eslint-disable-next-line jsx-a11y/media-has-caption -- instrumental
          background music; there is nothing spoken to caption. */}
      <audio ref={audioRef} src={src} loop preload="none" playsInline />

      <button
        type="button"
        onClick={toggle}
        className={`song-toggle${isOff ? ' is-off' : ''}${refused && !playing ? ' is-nudge' : ''}`}
        aria-pressed={playing && !muted}
        aria-label={label}
        title={label}
      >
        <span className="song-toggle__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" focusable="false">
            <path
              d="M4 9h3l5-4v14l-5-4H4z"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {isOff ? (
              <path
                d="M16 9l5 6M21 9l-5 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              <>
                <path
                  d="M16.5 9.2a4 4 0 0 1 0 5.6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M19 7a7.5 7.5 0 0 1 0 10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            )}
          </svg>
        </span>
        <span className="song-toggle__text">
          {!playing ? 'Play' : muted ? 'Sound off' : 'Sound on'}
        </span>
      </button>

      {/* Attribution for the licence, kept out of the way but present. */}
      {credit ? <span className="sr-only">Music: {credit}</span> : null}
    </>
  );
}
