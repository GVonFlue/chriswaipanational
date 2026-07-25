import crypto from 'node:crypto';

import { limits } from '@/config/site.config';

/**
 * Hashes the caller's IP with a server-side salt. The raw address is never
 * stored: the column holds a hash, which is enough to count submissions per
 * person per hour without keeping anything identifying.
 */
export function hashIp(request) {
  const fwd = request.headers.get('x-forwarded-for') || '';
  const ip =
    fwd.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const salt = process.env.IP_HASH_SALT || 'no-salt-configured';
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}

/**
 * Counts this hash's submissions in the last rolling hour.
 *
 * If the count query itself fails we allow the submission through. Losing a
 * genuine tribute is worse than letting a sixth one past the limiter.
 */
export async function checkRateLimit(supabase, ipHash) {
  if (!supabase) return { allowed: true, count: 0 };

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from('submissions')
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gte('created_at', since);

  if (error) {
    console.error('[rateLimit] count failed, allowing through', error.message);
    return { allowed: true, count: 0 };
  }

  return {
    allowed: (count || 0) < limits.rateLimitPerHour,
    count: count || 0,
  };
}

export const RATE_LIMIT_MESSAGE =
  'You have sent a few already, give it a minute.';
