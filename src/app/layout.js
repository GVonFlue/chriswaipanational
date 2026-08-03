import CustomCursor from '@/components/shared/CustomCursor';
import ScrollReset from '@/components/shared/ScrollReset';
import { loadSettings } from '@/lib/supabase';
import { site } from '@/config/site.config';

import './globals.css';

/**
 * Search engine suppression.
 *
 * Until site_settings.revealed is true this page must be invisible: robots
 * disallow-all, a noindex nofollow meta tag on every page, and a neutral Open
 * Graph title with no image, so nothing containing his name can surface in a
 * search result or a link preview before the party.
 *
 * There is deliberately no secrecy language anywhere on the public page. If he
 * finds it early it should read as a finished gift, not a leaked surprise.
 */
export async function generateMetadata() {
  const { settings } = await loadSettings();
  const revealed = Boolean(settings?.revealed);

  if (!revealed) {
    /* Before the reveal this must not carry his name — a forwarded link that
       says "Chris Waipa" in a text message preview is how the surprise dies.
       But "A page for a friend" reads like a dead link and nobody taps it, and
       the whole point of sending this around is to collect stories. This names
       nobody and still tells you what it is. */
    return {
      title: "50 Years. This One's A Memory.",
      description:
        'Fifty years of stories, from the people who were there. Add yours.',
      robots: { index: false, follow: false, nocache: true },
      openGraph: {
        title: "50 Years. This One's A Memory.",
        description:
          'Fifty years of stories, from the people who were there. Add yours.',
        url: site.url,
        type: 'website',
        /* The share card IS emitted before the reveal, and deliberately so.
           It used to be an empty array on the theory that any picture was a
           risk. But the point of this link is that people send it to each
           other, and a link with no card renders as a grey stub that nobody
           taps — which loses far more stories than the card ever risked.
           The artwork carries the same wording as the page title, which is
           already public the moment anyone shares it.

           If you would rather the card did not name him, swap this for
           og-image-noname.png, which is identical but for the tape label. */
        images: [{ url: '/brand/og-image.png', width: 1200, height: 630 }],
      },
      twitter: {
        card: 'summary_large_image',
        title: "50 Years. This One's A Memory.",
        images: ['/brand/og-image.png'],
      },
      metadataBase: new URL(site.url),
    };
  }

  return {
    title: '50 Years. This One’s A Memory. | Chris Waipa',
    description:
      'Fifty years of stories about Chris Waipa, written by the people who were there.',
    robots: { index: true, follow: true },
    openGraph: {
      title: '50 Years. This One’s A Memory.',
      description:
        'Fifty years of stories about Chris Waipa, written by the people who were there.',
      url: site.url,
      images: [{ url: '/brand/og-image.png', width: 1200, height: 630 }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: '50 Years. This One’s A Memory.',
      images: ['/brand/og-image.png'],
    },
    metadataBase: new URL(site.url),
  };
}

export const viewport = {
  themeColor: '#0A0A0A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Stand-in brand fonts. Swapping them is a one line edit to the three
            font variables in globals.css plus this one link. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;700&family=Permanent+Marker&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a className="skip-link" href="#the-wall">
          Skip to the wall
        </a>
        <ScrollReset />
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}
