/**
 * Every content block on this site sits on a torn paper scrap.
 *
 * There are four ripped edge variants in globals.css. Which one a scrap gets is
 * derived from its seed rather than from Math.random, so the server and the
 * browser agree on the markup and no two neighbouring scraps match.
 */

const VARIANTS = 4;

/** Small deterministic string hash. Same seed always lands on the same edge. */
export function seedToInt(seed) {
  const s = String(seed ?? '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function edgeFor(seed) {
  return (seedToInt(seed) % VARIANTS) + 1;
}

/** Rotation between -3 and +3 degrees, also derived from the seed. */
export function tiltFor(seed, spread = 3) {
  const n = seedToInt(`tilt:${seed}`) % 1000;
  return Number(((n / 999) * 2 * spread - spread).toFixed(2));
}

export default function TornScrap({
  seed = 'scrap',
  tone = 'paper',
  tilt = 0,
  as: Tag = 'div',
  className = '',
  style,
  children,
  ...rest
}) {
  const edge = edgeFor(seed);
  const toneClass = tone === 'red' ? 'scrap-red' : 'scrap-paper';

  return (
    <Tag
      className={`torn torn-${edge} ${toneClass} ${className}`}
      style={{
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
        ...style,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
