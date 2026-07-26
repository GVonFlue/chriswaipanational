'use client';

import { useMemo, useRef, useState } from 'react';

import AddYours from '@/components/shared/AddYours';
import DoodleField from '@/components/shared/DoodleField';
import SectionTitle from '@/components/shared/SectionTitle';
import TapeLabel from '@/components/shared/TapeLabel';
import { openTribute } from '@/components/public/TheWall';
import { postTypes } from '@/config/site.config';

/**
 * THE SET LIST.
 *
 * The client's scope asks for five kinds of contribution: birthday wishes,
 * stories, favourite memories, notes of gratitude, and lessons he taught. The
 * wall shows everything at once; this shows one kind at a time, as a horizontal
 * strip you swipe or arrow through.
 *
 * Deliberately a different shape from the wall rather than a second copy of it.
 * The wall is a pile you browse; this is a shelf you pick from. Cards here are
 * short by design — tapping one opens the same reader the wall uses, so there is
 * exactly one place on the site where a story is read in full.
 *
 * Empty categories are dropped rather than shown as empty tabs, so the section
 * grows into itself as people write.
 */
export default function TheSetList({ items = [] }) {
  const byType = useMemo(() => {
    const map = {};
    for (const t of postTypes) map[t.key] = [];
    for (const i of items) {
      if (!(i.message || '').trim()) continue;
      if (map[i.post_type]) map[i.post_type].push(i);
    }
    return map;
  }, [items]);

  const available = postTypes.filter((t) => byType[t.key]?.length);
  const [active, setActive] = useState(available[0]?.key || null);
  const trackRef = useRef(null);

  if (!available.length) return null;

  const current = available.some((t) => t.key === active)
    ? active
    : available[0].key;
  const cards = byType[current] || [];

  const nudge = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.round(el.clientWidth * 0.8), behavior: 'smooth' });
  };

  return (
    <section
      id="the-set-list"
      className="on-black relative overflow-hidden py-14 md:py-28"
      aria-labelledby="setlist-heading"
    >
      <DoodleField />

      <div className="relative z-10 mx-auto max-w-7xl px-5 md:px-8">
        <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionTitle
            id="setlist-heading"
            tone="paper"
            eyebrow={<TapeLabel>Pick a track</TapeLabel>}
          >
            The Set List
          </SectionTitle>
          <AddYours label="Add to the wall" />
        </div>

        {/* One row that scrolls sideways on a phone rather than wrapping onto
            three lines, which cost 100px of vertical space before any tribute
            was visible. The buttons carry their own padding so each is a 44px
            tap target — the labels themselves are only 32px tall. */}
        <div className="setlist-tabs mb-8" role="tablist" aria-label="Kinds of tribute">
          {available.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={current === t.key}
              onClick={() => setActive(t.key)}
              className="setlist-tab border-0 bg-transparent"
              style={{ cursor: 'inherit' }}
            >
              <TapeLabel muted={current !== t.key}>
                {t.short} <span aria-hidden="true">&#183;</span> {byType[t.key].length}
              </TapeLabel>
            </button>
          ))}
        </div>

        <div className="setlist-rail">
          <div className="setlist-track" ref={trackRef}>
            {cards.map((item) => (
              <button
                key={item.id}
                type="button"
                className="setlist-card"
                onClick={() => openTribute(item.id)}
                aria-label={`Read the whole thing from ${item.name}`}
              >
                <span className="setlist-card__body">{item.message}</span>
                <span className="setlist-card__name t-heavy-flat">{item.name}</span>
                {item.relationship ? (
                  <span className="setlist-card__rel">{item.relationship}</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        {cards.length > 1 ? (
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button type="button" className="btn btn--ghost" onClick={() => nudge(-1)}>
              Back
            </button>
            <button type="button" className="btn btn--primary" onClick={() => nudge(1)}>
              More
            </button>
            <p className="m-0" style={{ color: 'var(--punk-paper)', fontSize: '1rem' }}>
              {cards.length} {cards.length === 1 ? 'here' : 'in this one'}. Tap any card to read it.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
