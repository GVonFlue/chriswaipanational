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
        <img
          src="/brand/logo-white.png"
          alt="Chris Waipa"
          style={{ width: 'min(260px, 62vw)', height: 'auto' }}
        />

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
          style={{ fontSize: '11px', color: 'var(--punk-grey)', textDecoration: 'none' }}
        >
          {site.builtBy.label}
        </a>
      </div>
    </footer>
  );
}
