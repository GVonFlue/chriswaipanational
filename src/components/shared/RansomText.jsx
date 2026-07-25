import { seedToInt } from './TornScrap';

/**
 * Ransom-note lettering, borrowed from mortgagepunklive.com: every character in
 * its own block, knocked out white on red or red on white, each one rotated and
 * nudged off the baseline so the word reads as cut out and pasted down rather
 * than typeset.
 *
 * Words are the unit. Each word is a nowrap group so a phrase breaks between
 * words and never mid-word, which is what keeps the stacked-block layout on the
 * reference site from falling apart at narrow widths.
 *
 * All jitter is derived from the character and its position, never Math.random,
 * so the server and the browser produce identical markup and the letters do not
 * reshuffle on every render.
 */

function jitter(seed, spread) {
  const n = seedToInt(seed) % 1000;
  return ((n / 999) * 2 - 1) * spread;
}

export default function RansomText({
  text = '',
  className = '',
  invertEvery = 3,
  rotate = 4,
  shift = 0.05,
  as: Tag = 'span',
}) {
  const words = String(text).split(/\s+/).filter(Boolean);
  let index = 0;

  return (
    <Tag className={`ransom ${className}`}>
      {/* The real string, for assistive technology and for anything that
          computes an accessible name. Without this a screen reader walks the
          per-character spans and reads a heading out letter by letter, and
          document search stops finding the words. The blocks below are purely
          visual and hidden from the tree. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{words.map((word, w) => (
        <span className="ransom-word" key={`${word}-${w}`}>
          {Array.from(word).map((ch, c) => {
            const seed = `${ch}-${w}-${c}`;
            const i = index++;
            return (
              <span
                key={`${seed}-${i}`}
                className={`ransom-ch${i % invertEvery === 1 ? ' is-invert' : ''}`}
                style={{
                  '--r': `${jitter(`r${seed}`, rotate).toFixed(2)}deg`,
                  '--y': `${jitter(`y${seed}`, shift).toFixed(3)}em`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </span>
      ))}</span>
    </Tag>
  );
}
