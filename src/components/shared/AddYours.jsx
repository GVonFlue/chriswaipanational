'use client';

/**
 * A jump-to-the-form button, sat next to a section heading.
 *
 * The client's scope says the site should make contributing easier than
 * consuming. One set of buttons in the hero does not achieve that: by the time
 * somebody has read three stories and thought "I have one of those", the hero is
 * a thousand pixels behind them and the form is a thousand ahead. This puts the
 * way in at the exact moment the urge arrives.
 *
 * Label is per-section on purpose. In The Tapes the honest ask is a photo, and
 * "Add to the wall" next to a grid of prints would be telling someone to do
 * something other than what they are looking at.
 */
export default function AddYours({
  label = 'Add to the wall',
  tone = 'primary',
  targetId = 'leave-a-message',
  className = '',
}) {
  const go = (e) => {
    e.preventDefault();
    const el = document.getElementById(targetId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Move focus to the first field as well, so a keyboard or screen reader user
    // actually lands in the form rather than just watching the page move.
    const first = el.querySelector('input, textarea');
    if (first) {
      window.setTimeout(() => first.focus({ preventScroll: true }), 620);
    }
  };

  return (
    <a
      href={`#${targetId}`}
      onClick={go}
      className={`btn btn--${tone} whitespace-nowrap ${className}`}
    >
      {label}
    </a>
  );
}
