import { seedToInt } from './TornScrap';

/**
 * A hand-drawn red underline stroke that sits beneath a name or a key phrase.
 *
 * Drawn as an SVG path with a rough, varying edge rather than a CSS border,
 * because a border is a perfectly straight line of perfectly even weight and
 * this has to look like it was pulled across the page with a brush.
 *
 * Four stroke shapes, chosen from the seed so repeated names do not all carry an
 * identical mark.
 */

const STROKES = [
  'M2 13 C 46 5, 118 16, 176 8 C 238 1, 292 14, 338 6',
  'M3 9 C 58 17, 104 4, 158 12 C 214 20, 276 5, 337 12',
  'M2 11 C 40 3, 92 18, 148 10 C 206 2, 268 17, 338 9',
  'M4 14 C 52 8, 96 15, 152 6 C 212 -2, 280 12, 336 7',
];

export default function BrushUnderline({
  seed = 'underline',
  color,
  className = '',
  strokeWidth = 7,
}) {
  const d = STROKES[seedToInt(`brush:${seed}`) % STROKES.length];

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 340 20"
      preserveAspectRatio="none"
      className={`block w-full ${className}`}
      style={{ height: '0.42em' }}
    >
      <path
        d={d}
        fill="none"
        stroke={color || 'var(--punk-red)'}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      {/* A second lighter pass, offset, so the ends fray instead of stopping dead. */}
      <path
        d={d}
        fill="none"
        stroke={color || 'var(--punk-red)'}
        strokeWidth={strokeWidth * 0.4}
        strokeLinecap="round"
        transform="translate(3 3)"
        opacity="0.75"
      />
    </svg>
  );
}
