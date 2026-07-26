'use client';

import { useEffect } from 'react';

/**
 * Puts every load and reload back at the top of the page.
 *
 * Two separate things send people to the middle of the wall on refresh, and
 * fixing only one leaves the bug in place:
 *
 * 1. Browsers restore your scroll position. On a phone, pull-to-refresh means
 *    people reload from wherever they are and land mid-wall with no hero and no
 *    context, which reads as broken.
 *
 * 2. Any in-page link that lands a hash in the address bar — the skip link, the
 *    "Read the wall" link in About — leaves `#the-wall` there permanently. Every
 *    reload after that jumps to the wall no matter what scroll restoration does.
 *    The first version of this only handled case 1 and deliberately respected a
 *    hash, which is exactly why the bug survived.
 *
 * This is a one page site. There is nothing here worth deep-linking into, so the
 * hash is cleared with replaceState — no new history entry, no back-button trap
 * — and the page always opens at the hero.
 */
export default function ScrollReset() {
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    if (window.location.hash) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }

    // Two passes. The first beats the browser's own restore; the second catches
    // the case where images finishing loading shift the layout and drag the
    // viewport back down with them.
    window.scrollTo(0, 0);
    const id = window.requestAnimationFrame(() => window.scrollTo(0, 0));
    const late = window.setTimeout(() => window.scrollTo(0, 0), 120);

    return () => {
      window.cancelAnimationFrame(id);
      window.clearTimeout(late);
    };
  }, []);

  return null;
}
