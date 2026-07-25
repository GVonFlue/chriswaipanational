'use client';

import { useEffect, useMemo, useState } from 'react';

import DoodleField from '@/components/shared/DoodleField';
import SectionTitle from '@/components/shared/SectionTitle';
import TapeLabel from '@/components/shared/TapeLabel';
import TributeScrap from '@/components/public/TributeScrap';
import { limits } from '@/config/site.config';

/**
 * THE WALL. The most important section: this is where tributes live.
 *
 * The theme filter is shared with The B-Sides, which sits further down the page,
 * so the two cannot simply pass props to each other. Rather than wrap half the
 * page in a provider, both subscribe to this tiny module-level store.
 */

let activeTheme = null;
const listeners = new Set();

export function setThemeFilter(theme) {
  activeTheme = activeTheme === theme ? null : theme;
  for (const fn of listeners) fn(activeTheme);
}

export function useThemeFilter() {
  const [theme, setTheme] = useState(activeTheme);
  useEffect(() => {
    const fn = (t) => setTheme(t);
    listeners.add(fn);
    setTheme(activeTheme);
    return () => listeners.delete(fn);
  }, []);
  return theme;
}

function sortForWall(a, b) {
  // Pinned first, then newest.
  if (Boolean(b.pinned) !== Boolean(a.pinned)) return a.pinned ? -1 : 1;
  const at = new Date(a.published_at || a.created_at).getTime();
  const bt = new Date(b.published_at || b.created_at).getTime();
  return bt - at;
}

export default function TheWall({ items = [] }) {
  const theme = useThemeFilter();
  const [shown, setShown] = useState(limits.wallPageSize);
  const [everLoaded, setEverLoaded] = useState(false);

  const filtered = useMemo(() => {
    const base = items.filter((i) => (i.message || '').trim().length > 0);
    const withTheme = theme
      ? base.filter((i) => (i.ai_themes || []).includes(theme))
      : base;
    return withTheme.slice().sort(sortForWall);
  }, [items, theme]);

  // A new filter resets the page size, otherwise a narrow filter would appear
  // to have loaded pages that do not exist.
  useEffect(() => {
    setShown(limits.wallPageSize);
  }, [theme]);

  const visible = filtered.slice(0, shown);
  const more = filtered.length - visible.length;

  return (
    <section
      id="the-wall"
      className="relative overflow-hidden py-20 md:py-28"
      aria-labelledby="wall-heading"
      style={{ background: 'var(--punk-paper)' }}
    >
      <DoodleField />

      <div className="relative z-10 mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionTitle id="wall-heading" eyebrow={<TapeLabel>Every story so far</TapeLabel>}>
            The Wall
          </SectionTitle>

          <p
            className="t-heavy m-0 whitespace-nowrap"
            style={{ fontSize: 'clamp(1.4rem, 4vw, 2.2rem)' }}
            aria-live="polite"
          >
            <span style={{ color: 'var(--punk-red)' }}>{filtered.length}</span>{' '}
            {filtered.length === 1 ? 'story' : 'stories'} and counting
          </p>
        </div>

        {theme ? (
          <div className="mb-8 flex flex-wrap items-center gap-4">
            <p className="m-0" style={{ fontWeight: 600 }}>
              Showing only the ones about {theme}.
            </p>
            <button type="button" className="btn btn--paper" onClick={() => setThemeFilter(theme)}>
              Show everything
            </button>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <div className="max-w-xl">
            <p style={{ fontSize: '1.125rem' }}>
              Nothing here yet under that heading. Try another one, or write the
              first.
            </p>
          </div>
        ) : (
          <div className="wall-masonry">
            {visible.map((item, i) => (
              <div className="wall-item" key={item.id}>
                <TributeScrap item={item} index={i} animate={everLoaded && i >= limits.wallPageSize} />
              </div>
            ))}
          </div>
        )}

        {more > 0 ? (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setEverLoaded(true);
                setShown((s) => s + limits.wallPageSize);
              }}
            >
              Load more ({more} left)
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
