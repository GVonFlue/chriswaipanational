/**
 * A red tape label. A rough red brush rectangle with white knocked-out heavy
 * type, the way HOSTED BY sits on his flyers. Used for section eyebrows and
 * metadata.
 */
export default function TapeLabel({
  children,
  as: Tag = 'span',
  size = 'md',
  muted = false,
  className = '',
  ...rest
}) {
  return (
    <Tag
      className={[
        'tape-label',
        size === 'sm' ? 'tape-label--sm' : '',
        muted ? 'tape-label--muted' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </Tag>
  );
}
