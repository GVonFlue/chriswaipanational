/**
 * The rock horns hand, his other recurring icon. Also the shape of the custom
 * cursor. Inline SVG so it inherits colour from wherever it is used.
 */
export default function RockHorns({
  size = 24,
  color = 'currentColor',
  className = '',
  title,
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 30 30"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title || undefined}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M6.6 17.2V5.4a2.7 2.7 0 0 1 5.4 0v9.4h1.9c0-2.1 3.1-2.1 3.1 0v.9h2.3V8.1a2.7 2.7 0 0 1 5.4 0v10.1c0 5.6-4.1 9.6-9.6 9.6s-9.6-4-9.6-9.6z"
        fill={color}
      />
    </svg>
  );
}
