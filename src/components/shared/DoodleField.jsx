/**
 * The doodle field. His brand's core texture: a tiling grey line-art pattern of
 * punk and rock objects, authored at public/brand/doodle-tile.svg.
 *
 * Sits behind everything and drifts diagonally forever, one full tile per 140
 * seconds. On black sections it drops to a dark treatment automatically, because
 * .on-black overrides the opacity in globals.css.
 */
export default function DoodleField({ dark = false, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`doodle-field ${dark ? 'doodle-field--dark' : ''} ${className}`}
    />
  );
}
