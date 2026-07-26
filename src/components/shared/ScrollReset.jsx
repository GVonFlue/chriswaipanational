'use client';

import { useEffect } from 'react';

/**
 * Puts a reload back at the top of the page.
 *
 * Browsers restore your scroll position on refresh, which is usually what you
 * want. On a phone, pull-to-refresh means people reload from wherever they
 * happen to be, and landing back in the middle of the wall reads as broken:
 * there is no hero, no context, just tributes.
 *
 * Anchored links are left alone. If there is a hash in the URL, that is a
 * deliberate destination and jumping to the top would break it.
 */
export default function ScrollReset() {
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, []);

  return null;
}
