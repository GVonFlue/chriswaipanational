import { loadSettings } from '@/lib/supabase';
import { site } from '@/config/site.config';

export const dynamic = 'force-dynamic';

/**
 * Disallow everything until site_settings.revealed is true. This is the outer
 * layer of the search engine suppression; the noindex meta tag in layout.js is
 * the inner one, because robots.txt alone does not stop a page that has already
 * been linked from appearing in results.
 */
export default async function robots() {
  const { settings } = await loadSettings();
  const revealed = Boolean(settings?.revealed);

  if (!revealed) {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }

  return {
    rules: [{ userAgent: '*', allow: '/', disallow: '/admin' }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
