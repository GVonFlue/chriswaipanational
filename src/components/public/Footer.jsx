import RansomText from '@/components/shared/RansomText';
import RockHorns from '@/components/shared/RockHorns';
import { site } from '@/config/site.config';

/**
 * Footer. Black, white logo, small type.
 *
 * The compliance line is rendered verbatim from site.config.js and must not be
 * altered or abbreviated: he is a licensed mortgage banker and this page has to
 * be unmistakably personal rather than promotional.
 */
export default function Footer() {
  return (
    <footer
      className="on-black relative px-5 py-14 md:px-8"
      style={{ background: 'var(--punk-black)' }}
    >
      <div className="mx-auto flex max-w-4xl flex-col items-start gap-7">
        {/* Set live rather than pulled in as the placeholder wordmark PNG, so
            his name carries the same lettering as the rest of the page and the
            mark is the real one. */}
        <div className="flex flex-wrap items-center gap-4">
          <RockHorns size={56} color="var(--punk-red)" />
          <p className="m-0" style={{ fontSize: 'clamp(1.4rem, 4vw, 2rem)' }}>
            <RansomText text="Chris Waipa" lineTilt={-1.6} />
          </p>
        </div>

        <p
          className="m-0"
          style={{ fontSize: '0.8125rem', lineHeight: 1.7, color: 'var(--punk-grey)', maxWidth: '46rem' }}
        >
          {site.complianceLine}
        </p>

        <a
          href={site.builtBy.href}
          target="_blank"
          rel="noopener noreferrer"
          className="tap-44"
          style={{ fontSize: '12px', color: 'var(--punk-grey)', textDecoration: 'none' }}
        >
          {site.builtBy.label}
        </a>
      </div>
    </footer>
  );
}
