'use client';

import { useEffect, useRef, useState } from 'react';

import RockHorns from '@/components/shared/RockHorns';
import TornScrap from '@/components/shared/TornScrap';
import { song } from '@/config/site.config';

/**
 * The song.
 *
 * IT DOES NOT AUTOPLAY, AND IT CANNOT. Chrome, Safari and Firefox all refuse to
 * start audio without a user gesture unless the visitor has already built up
 * interaction history with this exact domain, and on iOS it never fires on a
 * first visit. This is browser policy, not a gap in this component: passing
 * autoplay=1 without a click is simply ignored. Any version of this that claims
 * to autoplay is silently doing nothing for almost everyone who opens the page.
 *
 * So the first tap starts it, and after that the control follows you down the
 * page as a mute toggle.
 *
 * The player stays visible while it is playing. That is deliberate. YouTube's
 * embedded player terms require the player to be at least 200px on each side and
 * not obscured, and hiding it to use YouTube as an invisible audio source breaks
 * those terms — which is the whole reason this route needs no music licence in
 * the first place. If the video genuinely has to be invisible, the answer is an
 * audio file we are allowed to host, not a concealed iframe.
 *
 * State lives in a module store rather than in the component, so the hero button
 * and the floating control are the same switch rather than two that disagree.
 */

let state = { on: false, muted: false };
const subs = new Set();

function commit(next) {
  state = { ...state, ...next };
  for (const fn of subs) fn(state);
}

export function playSong() {
  commit({ on: true, muted: false });
}

export function toggleMute() {
  commit(state.on ? { muted: !state.muted } : { on: true, muted: false });
}

export function stopSong() {
  commit({ on: false, muted: false });
}

export function useSong() {
  const [local, setLocal] = useState(state);
  useEffect(() => {
    const fn = (s) => setLocal(s);
    subs.add(fn);
    setLocal(state);
    return () => subs.delete(fn);
  }, []);
  return local;
}

function youTubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1) || null;
    if (host.endsWith('youtube.com')) return u.searchParams.get('v');
    return null;
  } catch {
    return null;
  }
}

/**
 * The button. Drop it anywhere — the hero has one, and the floating control below
 * reuses it. Before the song is playing it offers to start it; after that it is a
 * mute toggle, so somebody who does not want music can kill it on the first tap
 * without hunting for a player.
 */
export function SongButton({ className = '', tone = 'ghost' }) {
  const { on, muted } = useSong();
  const label = !on ? 'Play the song' : muted ? 'Unmute' : 'Mute';

  return (
    <button
      type="button"
      className={`btn btn--${tone} ${className}`}
      onClick={() => (on ? toggleMute() : playSong())}
      aria-pressed={on ? muted : undefined}
    >
      {label}
    </button>
  );
}

export default function SongPlayer() {
  const { on, muted } = useSong();
  const frameRef = useRef(null);
  const id = youTubeId(song.url);

  /* Muting goes through the iframe API by postMessage rather than by rebuilding
     the iframe, because tearing it down and recreating it would restart the track
     from the beginning every time somebody toggled the sound. */
  useEffect(() => {
    if (!on) return;
    const el = frameRef.current;
    if (!el?.contentWindow) return;
    const func = muted ? 'mute' : 'unMute';
    el.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: [] }),
      '*'
    );
  }, [muted, on]);

  if (!id) return null;

  if (!on) {
    return (
      <button
        type="button"
        className="song-toggle"
        onClick={playSong}
        aria-label={`Play ${song.title} by ${song.artist}`}
      >
        <RockHorns size={30} color="var(--punk-paper)" variant="solid" />
        <span className="song-toggle__label">Play the song</span>
      </button>
    );
  }

  return (
    <TornScrap seed="song-player" tone="paper" className="song-card">
      <iframe
        ref={frameRef}
        title={`${song.title} by ${song.artist}`}
        width="320"
        height="240"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        style={{ display: 'block', border: 0, maxWidth: '100%' }}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0" style={{ fontSize: '0.85rem', lineHeight: 1.2 }}>
          <strong>{song.title}</strong>
          <br />
          {song.artist}
        </p>
        <div className="flex gap-2">
          <button type="button" className="btn btn--paper" onClick={toggleMute}>
            {muted ? 'Unmute' : 'Mute'}
          </button>
          <button type="button" className="btn btn--paper" onClick={stopSong}>
            Close
          </button>
        </div>
      </div>
    </TornScrap>
  );
}
