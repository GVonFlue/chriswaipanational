'use client';

import { useState } from 'react';

import RockHorns from '@/components/shared/RockHorns';
import TornScrap from '@/components/shared/TornScrap';
import { song } from '@/config/site.config';

/**
 * The song.
 *
 * It does not autoplay, and it cannot. Chrome, Safari and Firefox all block
 * audio that starts without a user gesture unless the visitor has already
 * interacted with this specific domain, and on iOS it effectively never fires on
 * first load. Passing autoplay=1 on its own would simply do nothing for almost
 * everybody.
 *
 * So it is a button. Which is the better answer here regardless: a good share of
 * people will open this at work, and some will be part way through writing
 * something they mean. Music ambushing them is a reason to close the tab, and
 * the entire point of the page is that they finish and submit.
 *
 * The iframe is only created on the click, which is what makes autoplay legal
 * from the browser's point of view — the play is a direct result of a gesture.
 *
 * Sized at 320x240 rather than a tidy 16:9 strip because YouTube's embedded
 * player policy requires the player be at least 200px on both sides and not
 * obscured. Letterboxing is the price of not breaking their terms.
 */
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

export default function SongPlayer() {
  const [playing, setPlaying] = useState(false);
  const id = youTubeId(song.url);

  // No usable link configured: render nothing rather than a broken frame.
  if (!id) return null;

  if (!playing) {
    return (
      <button
        type="button"
        className="song-toggle"
        onClick={() => setPlaying(true)}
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
        title={`${song.title} by ${song.artist}`}
        width="320"
        height="240"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        style={{ display: 'block', border: 0, maxWidth: '100%' }}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="m-0" style={{ fontSize: '0.9rem', lineHeight: 1.25 }}>
          <strong>{song.title}</strong>
          <br />
          {song.artist}
        </p>
        <button type="button" className="btn btn--paper" onClick={() => setPlaying(false)}>
          Stop
        </button>
      </div>
    </TornScrap>
  );
}
