'use client';

import DoodleField from '@/components/shared/DoodleField';
import SectionTitle from '@/components/shared/SectionTitle';
import TapeLabel from '@/components/shared/TapeLabel';
import { setThemeFilter, useThemeFilter } from '@/components/public/TheWall';
import { themes } from '@/config/site.config';

/**
 * THE B-SIDES. Legacy and impact, as five red tape labels.
 *
 * Counts come from the moderation model's theme tagging, not from a keyword
 * scan. Clicking a theme filters The Wall above and scrolls back up to it, so the
 * label acts as a lens on the stories rather than a separate page.
 *
 * With every count at zero the five labels go grey and say so, rather than
 * showing five confident zeroes.
 */
export default function TheBSides({ counts = {} }) {
  const active = useThemeFilter();
  const allZero = themes.every((t) => !counts[t.key]);

  const pick = (key) => {
    setThemeFilter(key);
    const el = document.getElementById('the-wall');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="the-b-sides"
      className="graph-paper relative overflow-hidden py-14 md:py-28"
      aria-labelledby="bsides-heading"
      style={{ background: 'var(--punk-paper)' }}
    >
      <DoodleField />

      <div className="relative z-10 mx-auto max-w-5xl px-5 md:px-8">
        <div className="mb-10">
          <SectionTitle
            id="bsides-heading"
            eyebrow={<TapeLabel>What keeps coming up</TapeLabel>}
          >
            The B-Sides
          </SectionTitle>
        </div>

        {allZero ? (
          <>
            <div className="flex flex-wrap gap-4" aria-hidden="true">
              {themes.map((t) => (
                <TapeLabel key={t.key} muted>
                  {t.label}
                </TapeLabel>
              ))}
            </div>
            <p className="mt-6" style={{ fontSize: '1.125rem' }}>
              These fill in as people write.
            </p>
          </>
        ) : (
          <>
            <ul className="m-0 flex list-none flex-wrap gap-4 p-0">
              {themes.map((t) => {
                const n = counts[t.key] || 0;
                const isActive = active === t.key;
                return (
                  <li key={t.key}>
                    <button
                      type="button"
                      onClick={() => pick(t.key)}
                      className="tap-44 border-0 bg-transparent"
                      aria-pressed={isActive}
                      style={{
                        cursor: 'inherit',
                        transform: isActive ? 'rotate(-1.5deg) scale(1.04)' : undefined,
                      }}
                    >
                      <TapeLabel muted={n === 0}>
                        {t.label} <span aria-hidden="true">&#183;</span> {n}
                      </TapeLabel>
                      <span className="sr-only">
                        {n} {n === 1 ? 'story mentions' : 'stories mention'} {t.label}.
                        {isActive ? ' Currently filtering the wall.' : ' Filter the wall.'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-6" style={{ fontSize: '1.05rem' }}>
              Pick one and the wall above narrows to those stories. Pick it again
              to see everything.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
