import { existsSync } from 'node:fs';
import path from 'node:path';

import About from '@/components/public/About';
import Countdown from '@/components/public/Countdown';
import Footer from '@/components/public/Footer';
import Hero from '@/components/public/Hero';
import SongPlayer from '@/components/public/SongPlayer';
import SubmitForm from '@/components/public/SubmitForm';
import TheBSides from '@/components/public/TheBSides';
import TheTapes from '@/components/public/TheTapes';
import TheSetList from '@/components/public/TheSetList';
import TheWall from '@/components/public/TheWall';
import TopSix from '@/components/public/TopSix';
import { copy, site, song } from '@/config/site.config';
import { loadPublished, loadSettings } from '@/lib/supabase';

// The wall changes whenever Ashley publishes something, so this page is never
// cached. Demo mode has nothing to fetch and pays nothing for it.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

function DemoBadge() {
  return (
    <div className="demo-badge" role="status">
      Demo data
    </div>
  );
}

/**
 * The admin link.
 *
 * Deliberately small and set in the corner. It gives away that the page has a
 * back end, which the original build hid on purpose — but it is password
 * protected either way, and Ashley needing to remember to type /admin on a phone
 * is a worse problem than a stranger knowing an admin panel exists.
 */
function AdminLink() {
  return (
    <a href="/admin" className="admin-link">
      Admin
    </a>
  );
}

export default async function Page() {
  const [{ settings, demo }, { tributes, gallery, themeCounts }] = await Promise.all([
    loadSettings(),
    loadPublished(),
  ]);

  // The portrait is a placeholder slot. If the file has not been dropped in yet
  // the hero renders a labelled silhouette rather than a broken image.
  const hasPortrait = existsSync(
    path.join(process.cwd(), 'public', 'brand', 'chris-cutout.png')
  );

  return (
    <>
      {demo ? <DemoBadge /> : null}
      <AdminLink />

      {/* Fixed, so it is already in the hero when the page opens and stays
          reachable for the whole scroll. Only on the public page — the admin
          panel does not play music at anybody. */}
      <SongPlayer
        src={song.src}
        title={song.title}
        credit={song.credit}
        volume={song.volume}
      />

      <main>
        <Hero
          headline={settings?.hero_headline || copy.heroHeadline}
          subline={settings?.hero_subline || copy.heroSubline}
          hasPortrait={hasPortrait}
        />

        <Countdown targetIso={settings?.birthday_at || site.birthdayAt} />

        <About body={settings?.about_body || copy.aboutBody} />

        <TopSix items={tributes} ids={settings?.top_six || []} />

        <TheWall items={tributes} />

        <TheSetList items={tributes} />

        {/* The Tapes' empty state scrolls to the form. A server component cannot
            hand a client component a function, so it gets the target id. */}
        <TheTapes items={gallery} scrollToId="leave-a-message" />

        <TheBSides counts={themeCounts} />

        <SubmitForm demo={demo} />
      </main>

      <Footer />
    </>
  );
}
