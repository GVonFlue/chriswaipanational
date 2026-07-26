'use client';

import BrushUnderline from '@/components/shared/BrushUnderline';
import DoodleField from '@/components/shared/DoodleField';
import RockHorns from '@/components/shared/RockHorns';
import SectionTitle from '@/components/shared/SectionTitle';
import TapeLabel from '@/components/shared/TapeLabel';
import TornScrap, { tiltFor } from '@/components/shared/TornScrap';
import { openTribute } from '@/components/public/TheWall';

/**
 * THE TOP SIX.
 *
 * A top friends list, which is the correct joke for a man turning fifty who
 * spent the mid two thousands in a band. Six ranked slots, chosen and ordered
 * from the admin panel, each one a torn scrap with a rank number, the photo if
 * they sent one, and the name.
 *
 * Clicking a slot opens that story in the wall reader rather than duplicating
 * the text here, so the section stays a shortlist and not a second wall.
 *
 * The section renders nothing at all when no one has been picked. Six empty
 * numbered boxes on a live page reads as broken, not as an invitation.
 */
export default function TopSix({ items = [], ids = [] }) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const picked = ids.map((id) => byId.get(id)).filter(Boolean).slice(0, 6);

  if (!picked.length) return null;

  return (
    <section
      id="the-top-six"
      className="graph-paper relative overflow-hidden py-14 md:py-28"
      aria-labelledby="topsix-heading"
      style={{ background: 'var(--punk-paper)' }}
    >
      <DoodleField />

      <div className="relative z-10 mx-auto max-w-6xl px-5 md:px-8">
        <div className="mb-10">
          <SectionTitle
            id="topsix-heading"
            eyebrow={<TapeLabel>In no particular order, except it is</TapeLabel>}
          >
            The Top Six
          </SectionTitle>
        </div>

        <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 md:grid-cols-3 md:gap-8">
          {picked.map((item, i) => {
            const tone = i % 3 === 1 ? 'red' : 'paper';
            const onRed = tone === 'red';
            const tilt = tiltFor(`top:${item.id}`, 2.4);

            return (
              <li key={item.id}>
                <TornScrap
                  as="button"
                  type="button"
                  seed={`top:${item.id}`}
                  tone={tone}
                  onClick={() => openTribute(item.id)}
                  aria-label={`Number ${i + 1}, ${item.name}. Read their story.`}
                  className="scrap-button crumple px-3 py-4 md:px-4 md:py-5"
                  style={{ transform: `rotate(${tilt}deg)` }}
                >
                  <div className="mb-3 flex items-baseline justify-between gap-2">
                    <span
                      className="t-heavy"
                      style={{
                        fontSize: 'clamp(2rem, 6vw, 3rem)',
                        color: onRed ? 'var(--punk-paper)' : 'var(--punk-red)',
                        lineHeight: 1,
                      }}
                    >
                      {i + 1}
                    </span>
                    <RockHorns
                      size={34}
                      color={onRed ? 'var(--punk-paper)' : 'var(--punk-red)'}
                    />
                  </div>

                  <div
                    style={{
                      background: 'var(--punk-black)',
                      aspectRatio: '1 / 1',
                      overflow: 'hidden',
                    }}
                  >
                    {item.media_url ? (
                      // Square here on purpose, unlike The Tapes: this is a
                      // profile-picture grid and it only works if the tiles line
                      // up. The uncropped original is always one click away.
                      <img
                        src={item.media_url}
                        alt=""
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <RockHorns size={44} color="var(--punk-red)" />
                      </div>
                    )}
                  </div>

                  <p
                    className="t-heavy-flat m-0 mt-3"
                    style={{ fontSize: '1.15rem', letterSpacing: '0.02em' }}
                  >
                    {item.name}
                  </p>
                  <div style={{ maxWidth: '9rem' }}>
                    <BrushUnderline
                      seed={`top:${item.id}`}
                      color={onRed ? 'var(--punk-paper)' : 'var(--punk-red)'}
                      strokeWidth={6}
                    />
                  </div>
                  {item.relationship ? (
                    <p
                      className="m-0 mt-2"
                      style={{ fontSize: '0.95rem', lineHeight: 1.3 }}
                    >
                      {item.relationship}
                    </p>
                  ) : null}
                </TornScrap>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
