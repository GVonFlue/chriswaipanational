'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import AddYours from '@/components/shared/AddYours';
import DoodleField from '@/components/shared/DoodleField';
import SectionTitle from '@/components/shared/SectionTitle';
import TapeLabel from '@/components/shared/TapeLabel';
import TributeScrap from '@/components/public/TributeScrap';
import useIsMobile from '@/components/shared/useIsMobile';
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
  const [page, setPage] = useState(0);
  const [reading, setReading] = useState(null);
  const sectionRef = useRef(null);
  const isMobile = useIsMobile();

  /* Re-anchor to the top of the section whenever the page changes.
     This has to happen *after* React has re-rendered, not in the click handler.
     Scrolling first and letting the layout collapse afterwards is what produced
     the original jump: the last page holds two scraps where the first held six,
     the section shrinks by thousands of pixels, and the viewport goes with it. */
  const wantScroll = useRef(false);

  const goToPage = useCallback((next) => {
    wantScroll.current = true;
    setPage(next);
  }, []);

  useEffect(() => {
    if (!wantScroll.current) return;
    wantScroll.current = false;
    const el = sectionRef.current;
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [page]);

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
    setPage(0);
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

  /* Six at a time, paged rather than accumulated. A hundred stories on one page
     is a mile of scrolling nobody finishes; six is a section you can take in.
     The reader still walks all of them, so nothing is buried. */
  const pageSize = limits.wallPageSize;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);

  /* On a phone the whole set lives in one horizontal rail and there is nothing to
     page — swiping is the navigation. Paging only exists on the grid, where six
     rows of scraps is the difference between a section and a mile of page. */
  const visible = isMobile
    ? filtered
    : filtered.slice(current * pageSize, current * pageSize + pageSize);
  const indexOffset = isMobile ? 0 : current * pageSize;
  const showPager = !isMobile && pages > 1;

  return (
    <section
      id="the-wall"
      ref={sectionRef}
      className="graph-paper relative overflow-hidden py-20 md:py-28"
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
              className="t-heavy m-0 whitespace-nowrap"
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
          <div className={`wall-masonry mobile-rail ${showPager ? 'paged-min' : ''}`}>
            {visible.map((item, i) => (
              <div className="wall-item" key={item.id}>
                <TributeScrap
                  item={item}
                  index={i}
                  animate={current > 0}
                  onOpen={() => setReading(indexOffset + i)}
                />
              </div>
            ))}
          </div>
        )}

        {filtered.length > 1 ? (
          <p className="mt-8 text-center" style={{ fontSize: '1.05rem' }}>
            {isMobile
              ? 'Swipe sideways through them. Tap any one to read the whole thing.'
              : 'Tap any story to read the whole thing, then use the arrows to go through the rest.'}
          </p>
        ) : null}

        {showPager ? (
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              className="btn btn--paper"
              onClick={() => goToPage(Math.max(0, current - 1))}
              disabled={current === 0}
            >
              Previous
            </button>
            <p className="t-heavy-flat m-0" style={{ fontSize: '1.0625rem' }} aria-live="polite">
              {current + 1} of {pages}
            </p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => goToPage(Math.min(pages - 1, current + 1))}
              disabled={current === pages - 1}
            >
              Next
            </button>
          </div>
        ) : null}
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
