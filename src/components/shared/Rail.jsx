'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * A horizontal snap rail with its own controls.
 *
 * This replaced page-based Previous/Next on the Wall and the Tapes. Paging had a
 * problem no amount of scroll-correction fixed: the last page holds two cards
 * where the first held six, so the section collapses by thousands of pixels the
 * moment you land on it, and the page moves under you. Even re-anchoring to the
 * top of the section afterwards still reads as being thrown somewhere else,
 * because the thing you were looking at is gone and replaced.
 *
 * A rail has none of that. Every card is rendered once and stays put; only the
 * horizontal scroll position changes, so the page never reflows and nothing above
 * or below moves. It is also the same gesture on every device — swipe on a phone,
 * arrows or a trackpad on a desktop.
 *
 * The arrows scroll by very nearly one visible width rather than exactly one, so
 * a card that was half-visible at the edge comes fully into view instead of being
 * skipped past.
 */
export default function Rail({
  label,
  children,
  className = '',
  /** Change this to send the rail back to the start — e.g. when a filter changes. */
  resetKey = null,
  /** One line of guidance, rendered under the cards and above the controls. */
  hint = null,
}) {
  const ref = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);
  const [overflows, setOverflows] = useState(false);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    // A couple of pixels of slack: sub-pixel layout means scrollLeft rarely
    // lands exactly on 0 or on the maximum.
    setOverflows(max > 8);
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft >= max - 4);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);

    // Card widths are percentages and images land late, so the scrollable
    // width is not final at mount. Watch the rail and its cards instead of
    // guessing when to re-measure.
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
      Array.from(el.children).forEach((c) => ro.observe(c));
    }

    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, [measure, children]);

  // A new filter should not leave the rail scrolled into the middle of a set
  // that no longer exists.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollLeft = 0;
    measure();
  }, [resetKey, measure]);

  const nudge = useCallback((dir) => {
    const el = ref.current;
    if (!el) return;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const step = Math.max(240, el.clientWidth * 0.88);
    el.scrollBy({ left: dir * step, behavior: reduce ? 'auto' : 'smooth' });
  }, []);

  return (
    <>
      {/* Focusable and labelled: a scroll container that only responds to a
          swipe or a mouse is unusable with a keyboard. Focused, this takes the
          arrow keys directly. */}
      <div
        ref={ref}
        className={`rail ${className}`}
        tabIndex={0}
        role="group"
        aria-label={label}
      >
        {children}
      </div>

      {hint ? <p className="rail-hint">{hint}</p> : null}

      {overflows ? (
        <div className="rail-controls">
          <button
            type="button"
            className="btn btn--paper rail-arrow"
            onClick={() => nudge(-1)}
            disabled={atStart}
            aria-label={`${label}: show earlier`}
          >
            <span aria-hidden="true">←</span> Back
          </button>
          <button
            type="button"
            className="btn btn--primary rail-arrow"
            onClick={() => nudge(1)}
            disabled={atEnd}
            aria-label={`${label}: show more`}
          >
            More <span aria-hidden="true">→</span>
          </button>
        </div>
      ) : null}
    </>
  );
}
