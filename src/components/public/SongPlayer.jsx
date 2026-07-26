'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Background music, self hosted.
 *
 * The track is a file in the repo (public/audio/…) and its path arrives as a
 * prop from site.config.js, so swapping the song is a one line config edit and
 * a file drop. Nothing about the audio is hardcoded in here.
 *
 * The hard part is not playing the file, it is that no browser will let a page
 * start making noise on its own any more. Chrome, Safari and Firefox all reject
 * play() on a page the visitor has not interacted with, and Safari on iOS is
 * strictest of all. A component that just calls play() and assumes it worked
 * looks fine on a desktop that has been visited before and is silent for
 * everyone else, which is the worst possible outcome because it is invisible
 * during testing.
 *
 * So this does three things in order:
 *
 *   1. Tries to play unmuted, straight away. On a browser that allows it, which
 *      includes most desktop Chrome profiles that have played media before, the
 *      music starts the moment the page opens, which is what was asked for.
 *   2. If that is refused, it does NOT silently give up. It arms a one shot
 *      listener on the first real gesture anywhere on the page — a tap, a
 *      click, a key, a scroll — and starts the track then. In practice that is
 *      the first flick of a thumb, so it feels like it started on open.
 *   3. Either way the control below is visible from the first paint, so anyone
 *      who does not want it can kill it before it ever reaches step 2.
 *
 * The control is fixed, so it is in the hero on load and stays reachable for
 * the whole scroll. WCAG 1.4.2 wants a way to stop audio that plays for more
 * than three seconds; that button is it.
 *
 * A visitor's choice is remembered for the tab, so muting once and then
 * reloading, or coming back from the admin page, does not start the music again.
 */

const STORE_KEY = 'cwn:muted';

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
  const armedRef = useRef(false);

  // null until we have measured the browser's actual behaviour, so the first
  // paint does not claim the music is playing when it may not be.
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [blocked, setBlocked] = useState(false);

  /** Ask the element to play and report honestly whether it worked. */
  const attempt = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return false;
    try {
      await el.play();
      setBlocked(false);
      return true;
    } catch {
      setBlocked(true);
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

    // Someone who muted earlier in this tab gets silence and no autoplay
    // attempt at all.
    if (startMuted) {
      setBlocked(false);
      return undefined;
    }

    let cancelled = false;

    (async () => {
      const ok = await attempt();
      if (cancelled || ok) return;

      // Autoplay refused. Wait for the first gesture and go then.
      armedRef.current = true;
      const kick = async () => {
        if (!armedRef.current) return;
        armedRef.current = false;
        detach();
        await attempt();
      };
      const events = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'];
      const detach = () => {
        events.forEach((e) => window.removeEventListener(e, kick));
      };
      events.forEach((e) =>
        window.addEventListener(e, kick, { once: true, passive: true })
      );
    })();

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);

    return () => {
      cancelled = true;
      armedRef.current = false;
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
    };
  }, [attempt, src, volume]);

  const toggle = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return;

    // If autoplay never got off the ground, this click is the gesture that
    // starts it. Same button, two jobs, and the label says which one it is.
    if (!playing || el.paused) {
      el.muted = false;
      setMuted(false);
      writeStoredMute(false);
      await attempt();
      return;
    }

    const next = !el.muted;
    el.muted = next;
    setMuted(next);
    writeStoredMute(next);
  }, [attempt, playing]);

  if (!src) return null;

  const isOff = muted || !playing;
  const label = !playing
    ? `Play the music${title ? `: ${title}` : ''}`
    : muted
      ? 'Turn the music on'
      : 'Mute the music';

  return (
    <>
      {/* preload="none" on purpose. The track is ~1.8MB, and calling play()
          starts the fetch on its own, so nothing is downloaded for a visitor
          who muted it earlier in the tab or who never touches the page. The
          cost is a fraction of a second before the first note, which is a
          better trade on a phone than 1.8MB of someone's data plan.

          eslint-disable-next-line jsx-a11y/media-has-caption -- instrumental
          background music; there is nothing spoken to caption. */}
      <audio ref={audioRef} src={src} loop preload="none" playsInline />

      <button
        type="button"
        onClick={toggle}
        className={`song-toggle${isOff ? ' is-off' : ''}${blocked && !playing ? ' is-nudge' : ''}`}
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
