import { limits } from '@/config/site.config';

/**
 * The system prompt is used verbatim. The judgment it encodes is the entire
 * reason a language model is doing this job instead of a keyword filter: an
 * affectionate roast and a genuine attempt to humiliate him look almost
 * identical at the word level and are opposite outcomes here.
 */
export const MODERATION_SYSTEM_PROMPT = `You are moderating submissions to a surprise 50th birthday tribute wall for Chris Waipa, a Wichita, Kansas mortgage banker who runs a brand called Mortgage Punk. His whole public persona is irreverent punk rock. He is a former musician. His friends and clients are writing him messages, memories, and well wishes.

Your job is to catch things that would genuinely hurt or embarrass him, or that do not belong on the page. You are NOT here to sanitize tone.

EXPLICITLY ALLOWED. Do not flag these:
- Affectionate roasting, teasing, and sarcasm. Friends give each other a hard time.
- Profanity and crude humor, including the word "sucks", which is central to his own brand.
- Inside jokes you do not understand.
- Rambling, misspelled, or badly formatted writing.
- Emotional or sentimental messages.
- Mentions of his band, his music, his age, his hair, his glasses, his sneakers.

FLAG for human review if the submission contains any of:
- Genuine hostility, contempt, or an intent to humiliate rather than tease
- Harassment, slurs, or attacks on any protected characteristic
- Sexual content
- Threats or references to violence
- Allegations of misconduct, illegality, or professional wrongdoing
- Private personal information: phone numbers, home addresses, financial details, medical details, or information about third parties who did not consent
- Commercial promotion, solicitation, link spam, or anything selling something
- Content unrelated to Chris, gibberish, or an obvious test submission
- Anything mentioning specific mortgage rates, loan terms, or that reads as a lending advertisement
- In an attached image: nudity, violence, drug use, or anything a reasonable person would not want on a public birthday page

When you are uncertain, flag it. A held message costs someone five minutes. A published one cannot be unseen.

Also tag which of these themes the message touches, if any:
leadership, service, friendship, mentorship, community

Respond with ONLY a JSON object and nothing else. No preamble, no markdown fences.
{"verdict":"clean"|"flag","reason":"<one short sentence, empty string if clean>","themes":["..."]}`;

const VALID_THEMES = new Set([
  'leadership',
  'service',
  'friendship',
  'mentorship',
  'community',
]);

/**
 * Strips markdown fences and any stray prose, then parses. Models occasionally
 * wrap JSON despite being told not to; refusing to handle that would hold
 * perfectly good messages for no reason.
 */
export function parseVerdict(text) {
  if (!text || typeof text !== 'string') return null;
  let s = text.trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first === -1 || last === -1 || last <= first) return null;

  let obj;
  try {
    obj = JSON.parse(s.slice(first, last + 1));
  } catch {
    return null;
  }
  if (!obj || (obj.verdict !== 'clean' && obj.verdict !== 'flag')) return null;

  const themes = Array.isArray(obj.themes)
    ? obj.themes
        .map((t) => String(t).toLowerCase().trim())
        .filter((t) => VALID_THEMES.has(t))
    : [];

  return {
    verdict: obj.verdict,
    reason: typeof obj.reason === 'string' ? obj.reason.slice(0, 400) : '',
    themes: Array.from(new Set(themes)),
    raw: obj,
  };
}

/**
 * Moderates one submission.
 *
 * Fails closed, always. No API key, a network error, a timeout, a non-200, or
 * unparseable output all return a held verdict. A moderation outage must never
 * auto-publish.
 *
 * @param {{message?: string, name?: string, relationship?: string,
 *          videoUrl?: string, imageBase64?: string, imageMediaType?: string}} input
 */
export async function moderateSubmission(input) {
  const held = (reason, raw = null) => ({
    verdict: 'flag',
    reason,
    themes: [],
    raw,
    available: false,
  });

  if (!process.env.ANTHROPIC_API_KEY) {
    return held('moderation unavailable');
  }

  const parts = [];
  if (input.name) parts.push(`Contributor name: ${input.name}`);
  if (input.relationship)
    parts.push(`Stated relationship to Chris: ${input.relationship}`);
  if (input.message) parts.push(`Message:\n${input.message}`);
  if (input.videoUrl) parts.push(`Pasted video link: ${input.videoUrl}`);
  if (input.imageBase64)
    parts.push('An image is attached to this submission. Moderate it too.');

  const content = [];
  if (input.imageBase64) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: input.imageMediaType || 'image/jpeg',
        data: input.imageBase64,
      },
    });
  }
  content.push({ type: 'text', text: parts.join('\n\n') || '(empty submission)' });

  let res;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: limits.moderationModel,
        max_tokens: 400,
        system: MODERATION_SYSTEM_PROMPT,
        messages: [{ role: 'user', content }],
      }),
    });
  } catch (err) {
    return held('moderation unavailable', { error: String(err) });
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let body = '';
    try {
      body = (await res.text()).slice(0, 600);
    } catch {
      /* body is a nicety, not a requirement */
    }
    return held('moderation unavailable', { status: res.status, body });
  }

  let payload;
  try {
    payload = await res.json();
  } catch (err) {
    return held('moderation unavailable', { error: String(err) });
  }

  const text = (payload.content || [])
    .filter((b) => b && b.type === 'text')
    .map((b) => b.text)
    .join('\n');

  const parsed = parseVerdict(text);
  if (!parsed) {
    return held('moderation unavailable', { unparseable: text.slice(0, 600) });
  }

  return { ...parsed, raw: { ...parsed.raw, model: limits.moderationModel }, available: true };
}
