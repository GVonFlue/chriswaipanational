import { loadSettings } from '@/lib/supabase';
import { site } from '@/config/site.config';

export const dynamic = 'force-dynamic';

/**
 * Empty until reveal. Listing the page in a sitemap while it is meant to be
 * invisible would defeat the point of the noindex.
 */
export default async function sitemap() {
  const { settings } = await loadSettings();
  if (!settings?.revealed) return [];

  return [
    {
      url: site.url,
      lastModified: settings.updated_at ? new Date(settings.updated_at) : new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
  ];
}
