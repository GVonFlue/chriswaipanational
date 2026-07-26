import { seedToInt } from './TornScrap';

/**
 * Ransom-note lettering, after the AMERICAN DREAM! artwork on
 * mortgagepunklive.com: letters knocked white out of overlapping red blocks,
 * each block a different size with a chewed edge, the whole line sitting at a
 * slight angle as though it were stamped rather than typeset.
 *
 * What makes it read as stamped rather than as a tidy grid of squares:
 *
 *   - blocks are mostly red with only the occasional knocked-back one, not
 *     alternating every other letter, which is what made the first pass look
 *     like a checkerboard
 *   - every block gets its own width, height and edge, so no two are the same
 *     rectangle
 *   - blocks overlap slightly, so the word reads as one torn strip
 *   - the whole line is rotated, on top of each letter's own rotation
 *
 * All jitter is derived from the character and its position, never Math.random,
 * so the server and the browser produce identical markup and the letters do not
 * reshuffle on every render.
 */

const EDGES = 6;

function rand(seed, min, max) {
  const n = (seedToInt(seed) % 1000) / 999;
  return min + n * (max - min);
}

export default function RansomText({
  text = '',
  className = '',
  rotate = 5,
  shift = 0.07,
  lineTilt = -2.2,
  as: Tag = 'span',
}) {
  const words = String(text).split(/\s+/).filter(Boolean);
  let index = 0;

  return (
    <Tag className={`ransom ${className}`} style={{ '--line-tilt': `${lineTilt}deg` }}>
      {/* The real string, for assistive technology and for anything that
          computes an accessible name. Without this a screen reader walks the
          per-character spans and reads a heading out letter by letter, and
          document search stops finding the words. The blocks below are purely
          visual and hidden from the tree. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="ransom-line">
        {words.map((word, w) => (
          <span className="ransom-word" key={`${word}-${w}`}>
            {Array.from(word).map((ch, c) => {
              const seed = `${ch}-${w}-${c}`;
              const i = index++;
              // Roughly one in five is knocked back, chosen from the seed rather
              // than a fixed interval so the rhythm is uneven.
              const invert = seedToInt(`v${seed}`) % 5 === 0;
              const edge = (seedToInt(`e${seed}`) % EDGES) + 1;

              return (
                <span
                  key={`${seed}-${i}`}
                  className={`ransom-ch ransom-edge-${edge}${invert ? ' is-invert' : ''}`}
                  style={{
                    '--r': `${rand(`r${seed}`, -rotate, rotate).toFixed(2)}deg`,
                    '--y': `${rand(`y${seed}`, -shift, shift).toFixed(3)}em`,
                    // Floors, not zeroes. The chewed edges need margin to bite
                    // into or they clip the letter itself.
                    '--px': `${rand(`px${seed}`, 0.13, 0.22).toFixed(3)}em`,
                    '--pt': `${rand(`pt${seed}`, 0.12, 0.22).toFixed(3)}em`,
                    '--pb': `${rand(`pb${seed}`, 0.12, 0.22).toFixed(3)}em`,
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </Tag>
  );
}
