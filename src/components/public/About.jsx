import BrushUnderline from '@/components/shared/BrushUnderline';
import DoodleField from '@/components/shared/DoodleField';
import RansomText from '@/components/shared/RansomText';
import RockHorns from '@/components/shared/RockHorns';
import TapeLabel from '@/components/shared/TapeLabel';
import TornScrap from '@/components/shared/TornScrap';
import { copy } from '@/config/site.config';

/**
 * About Chris. Short on purpose: the page is not about explaining him, it is
 * about the wall underneath it. Torn white scrap on black.
 */
export default function About({ body }) {
  return (
    <section className="on-black relative overflow-hidden py-14 md:py-28" aria-labelledby="about-heading">
      <DoodleField />

      <div className="relative z-10 mx-auto max-w-3xl px-5 md:px-8">
        <TornScrap
          seed="about-scrap"
          tone="paper"
          className="px-6 py-10 md:px-12 md:py-14"
        >
          <TapeLabel className="mb-5">The short version</TapeLabel>

          <h2 id="about-heading" className="m-0 mb-1" style={{ fontSize: 'clamp(1.6rem, 5vw, 2.6rem)' }}>
            <RansomText text="About Chris" />
          </h2>
          <div style={{ maxWidth: '14rem' }}>
            <BrushUnderline seed="about-heading" />
          </div>

          <p className="mt-6" style={{ fontSize: '1.125rem' }}>
            {body}
          </p>

          <p className="mt-6 mb-0" style={{ fontSize: '1.125rem', fontWeight: 600 }}>
            {copy.aboutInvitation}
          </p>

          <a
            href="#the-wall"
            className="tap-44 mt-8 inline-flex items-center gap-3 no-underline"
            style={{ color: 'var(--punk-ink)' }}
          >
            <RockHorns size={34} color="var(--punk-red)" />
            <span
              className="t-heavy-flat"
              style={{ fontSize: '1.25rem', letterSpacing: '0.05em' }}
            >
              Read the wall
            </span>
            <span aria-hidden="true" style={{ color: 'var(--punk-red)', fontSize: '1.4rem' }}>
              &#8595;
            </span>
          </a>
        </TornScrap>
      </div>
    </section>
  );
}
