import { seedToInt } from './TornScrap';

/**
 * Red stars, one of his two recurring icons. They cluster in threes at varied
 * sizes and rotations, derived from the seed so a given scrap always carries the
 * same cluster.
 */

const STAR_PATH =
  'M12 1 L14.7 8.6 L22.8 8.9 L16.4 13.9 L18.6 21.7 L12 17.1 L5.4 21.7 L7.6 13.9 L1.2 8.9 L9.3 8.6 Z';

function Star({ size, rotate, color, opacity }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      style={{ transform: `rotate(${rotate}deg)`, opacity }}
    >
      <path d={STAR_PATH} fill={color} />
    </svg>
  );
}

export default function StarCluster({
  seed = 'stars',
  color = 'var(--punk-red)',
  scale = 1,
  className = '',
}) {
  const n = seedToInt(`star:${seed}`);
  const sizes = [22, 13, 9].map((s, i) =>
    Math.round(s * scale * (0.85 + ((n >> (i * 3)) % 4) * 0.1))
  );
  const rots = [0, 1, 2].map((i) => ((n >> (i * 5)) % 60) - 30);

  return (
    <span
      className={`inline-flex items-end gap-[0.15em] ${className}`}
      aria-hidden="true"
    >
      <Star size={sizes[0]} rotate={rots[0]} color={color} opacity={1} />
      <Star size={sizes[1]} rotate={rots[1]} color={color} opacity={0.9} />
      <Star size={sizes[2]} rotate={rots[2]} color={color} opacity={0.8} />
    </span>
  );
}
