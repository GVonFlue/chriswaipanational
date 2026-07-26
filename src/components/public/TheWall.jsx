'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import AddYours from '@/components/shared/AddYours';
import DoodleField from '@/components/shared/DoodleField';
import Rail from '@/components/shared/Rail';
import SectionTitle from '@/components/shared/SectionTitle';
import TapeLabel from '@/components/shared/TapeLabel';
import TributeScrap from '@/components/public/TributeScrap';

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

/* The Top Six sits above the wall and needs to open the reader on a specific
   tribute. Same problem as the theme filter, same answer: a tiny store rather
   than wrapping half the page in a provider. */
const openListeners = new Set();

export function openTribute(id) {
  for (const fn of openListeners) fn(id);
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

/**
 * The reader. Opens one tribute at a time, full text and full photo, with the
 * arrow keys and Previous / Next moving through the whole filtered wall.
 *
 * The wall itself is for browsing, and it stays a wall — but once there are a
 * hundred stories on it, reading them all means clicking one, then hunting for
 * where you were. This is the fix for that: open the first one and keep pressing
 * right.
 */
function Reader({ items, index, onClose, onMove }) {
  const item = items[index];

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onMove(1);
      if (e.key === 'ArrowLeft') onMove(-1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, onMove]);

  if (!item) return null;

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`Story from ${item.name}`}
      onClick={onClose}
    >
      <div
        className="reader-panel"
        onClick={(e) => e.stopPropagation()}
        role="presentation"
      >
        <div className="reader-scroll">
          <TributeScrap item={item} index={0} clamp={false} />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => onMove(-1)}
            disabled={index === 0}
          >
            Previous
          </button>
          <p
            className="t-heavy-flat m-0"
            style={{ color: 'var(--punk-paper)', fontSize: '1.0625rem' }}
            aria-live="polite"
          >
            {index + 1} of {items.length}
          </p>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => onMove(1)}
            disabled={index === items.length - 1}
          >
            Next
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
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
  const [reading, setReading] = useState(null);
  const sectionRef = useRef(null);

  /* There is deliberately no paging here any more, on any width.
     The last page held two scraps where the first held six, so arriving at it
     collapsed the section by thousands of pixels and took the viewport with it.
     Re-anchoring to the top of the section after the re-render made that
     survivable but never right — every scrap you had been reading was gone.
     Rail renders the whole set once and only scrolls sideways, so the page never
     reflows and nothing above or below moves. */

  const filtered = useMemo(() => {
    const base = items.filter((i) => (i.message || '').trim().length > 0);
    const withTheme = theme
      ? base.filter((i) => (i.ai_themes || []).includes(theme))
      : base;
    return withTheme.slice().sort(sortForWall);
  }, [items, theme]);

  // A new filter closes the reader. Rail sends itself back to the start via its
  // resetKey, so a wall narrowed to one theme never opens mid-set.
  useEffect(() => {
    setReading(null);
  }, [theme]);

  // Opening a specific tribute from the Top Six. Clearing the theme filter first
  // matters: if the wall is narrowed to "mentorship" and the requested story is
  // not in it, the reader would open on the wrong person.
  useEffect(() => {
    const fn = (id) => {
      if (activeTheme) setThemeFilter(activeTheme);
      const all = items
        .filter((i) => (i.message || '').trim().length > 0)
        .slice()
        .sort(sortForWall);
      const idx = all.findIndex((i) => i.id === id);
      if (idx >= 0) setReading(idx);
    };
    openListeners.add(fn);
    return () => openListeners.delete(fn);
  }, [items]);

  // The reader walks the whole filtered set, not just what is currently loaded,
  // so pressing Next past the twelfth story keeps going instead of stopping at
  // the Load More button.
  const move = useCallback(
    (delta) => {
      setReading((i) => {
        if (i === null) return i;
        const next = i + delta;
        if (next < 0 || next >= filtered.length) return i;
        return next;
      });
    },
    [filtered.length]
  );


  return (
    <section
      id="the-wall"
      ref={sectionRef}
      className="graph-paper relative overflow-hidden py-14 md:py-28"
      aria-labelledby="wall-heading"
      style={{ background: 'var(--punk-paper)' }}
    >
      <DoodleField />

      <div className="relative z-10 mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionTitle id="wall-heading" eyebrow={<TapeLabel>Every story so far</TapeLabel>}>
            The Wall
          </SectionTitle>

          <div className="flex flex-wrap items-center gap-5">
            <p
              className="section-count t-heavy m-0 whitespace-nowrap"
              style={{ fontSize: 'clamp(1.4rem, 4vw, 2.2rem)' }}
              aria-live="polite"
            >
              <span style={{ color: 'var(--punk-red)' }}>{filtered.length}</span>{' '}
              {filtered.length === 1 ? 'story' : 'stories'} and counting
            </p>
            <AddYours label="Add to the wall" />
          </div>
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
          <Rail
            label="The Wall"
            resetKey={theme || 'all'}
            hint={
              filtered.length > 1
                ? 'Slide sideways through them. Tap any one to read the whole thing, then use the arrows to go through the rest.'
                : null
            }
          >
            {filtered.map((item, i) => (
              <div className="wall-item" key={item.id}>
                <TributeScrap
                  item={item}
                  index={i}
                  animate={false}
                  onOpen={() => setReading(i)}
                />
              </div>
            ))}
          </Rail>
        )}

      </div>

      {reading !== null ? (
        <Reader
          items={filtered}
          index={reading}
          onClose={() => setReading(null)}
          onMove={move}
        />
      ) : null}
    </section>
  );
}
