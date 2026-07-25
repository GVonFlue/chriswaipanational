import { createClient } from '@supabase/supabase-js';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Demo mode is the absence of a Supabase URL. Everything downstream branches on
 * this rather than on try/catch, so a missing credential is a deliberate mode
 * and never a crash.
 */
export function isLive() {
  return Boolean(URL && ANON);
}

/** Anon-key client. Safe in the browser. Reads published rows only, per RLS. */
export function publicClient() {
  if (!isLive()) return null;
  return createClient(URL, ANON, { auth: { persistSession: false } });
}

/** Browser client that keeps a session, for admin auth. */
export function browserClient() {
  if (!isLive()) return null;
  return createClient(URL, ANON, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
}

/**
 * Service-role client. Server only.
 *
 * SUPABASE_SERVICE_ROLE_KEY has no NEXT_PUBLIC_ prefix, so Next.js never
 * inlines it into a client bundle. The window guard is a second line of defence
 * in case this module is ever pulled into a client component by mistake.
 */
export function serviceClient() {
  if (typeof window !== 'undefined') {
    throw new Error('serviceClient() must never be called in the browser');
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!URL || !key) return null;
  return createClient(URL, key, { auth: { persistSession: false } });
}

export const STORAGE_BUCKET = 'tributes';

/* ------------------------------------------------------------------------
   Server-side reads used by the public page. Each falls back to demo data so
   the page renders completely with zero environment variables set.
   ------------------------------------------------------------------------ */

/** Site settings row, or the demo defaults. */
export async function loadSettings() {
  if (!isLive()) {
    const { demoSettings } = await import('./seed');
    return { settings: demoSettings, demo: true };
  }
  const sb = publicClient();
  const { data, error } = await sb
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    console.error('[supabase] settings read failed', error?.message);
    const { demoSettings } = await import('./seed');
    return { settings: demoSettings, demo: false, degraded: true };
  }
  return { settings: data, demo: false };
}

/**
 * Published tributes, plus gallery items with fresh signed URLs.
 *
 * The bucket is private and stays private. Public gallery images are served
 * through signed URLs with a one hour expiry, regenerated on every server
 * render, so a link that leaks stops working on its own.
 */
export async function loadPublished() {
  if (!isLive()) {
    const { demoSubmissions, demoGallery, demoThemeCounts } = await import('./seed');
    return {
      tributes: demoSubmissions,
      gallery: demoGallery,
      themeCounts: demoThemeCounts(),
      demo: true,
    };
  }

  const sb = publicClient();
  const { data, error } = await sb
    .from('submissions')
    .select(
      'id, created_at, published_at, name, relationship, type, message, media_path, video_url, ai_themes, pinned, status'
    )
    // Email is deliberately not selected. It is never needed on the public page,
    // and the surest way not to leak it is not to fetch it.
    .eq('status', 'published')
    .order('pinned', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[supabase] published read failed', error.message);
    return { tributes: [], gallery: [], themeCounts: {}, demo: false, degraded: true };
  }

  const rows = data || [];

  const themeCounts = {};
  for (const r of rows) {
    for (const t of r.ai_themes || []) themeCounts[t] = (themeCounts[t] || 0) + 1;
  }

  const gallery = [];
  const withPhotos = rows.filter((r) => r.media_path);

  if (withPhotos.length) {
    // Signing the whole batch in one call rather than one round trip per photo.
    const service = serviceClient();
    const signer = service || sb;
    const { data: signed, error: signErr } = await signer.storage
      .from(STORAGE_BUCKET)
      .createSignedUrls(
        withPhotos.map((r) => r.media_path),
        3600
      );
    if (signErr) console.error('[supabase] signing failed', signErr.message);

    withPhotos.forEach((r, i) => {
      const url = signed?.[i]?.signedUrl || null;

      // The same photo appears in two places: pinned to its own scrap on the
      // wall, next to the words the person wrote, and again as a print in The
      // Tapes. Attaching the URL to the row is what lets the wall show it.
      r.media_url = url;

      gallery.push({
        id: r.id,
        type: 'photo',
        name: r.name,
        caption: r.message ? r.message.slice(0, 90) : '',
        created_at: r.created_at,
        url,
        placeholder: !url,
      });
    });
  }

  for (const r of rows.filter((x) => x.video_url)) {
    gallery.push({
      id: `v-${r.id}`,
      type: 'video_link',
      name: r.name,
      caption: r.message ? r.message.slice(0, 90) : '',
      created_at: r.created_at,
      video_url: r.video_url,
    });
  }

  return { tributes: rows, gallery, themeCounts, demo: false };
}
