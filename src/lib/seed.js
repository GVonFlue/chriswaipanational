/**
 * Demo data. Used whenever NEXT_PUBLIC_SUPABASE_URL is missing so the whole
 * site is reviewable before any credential exists. Nothing here writes anywhere
 * and nothing here is imported once the site is live.
 *
 * Dates are fixed strings rather than computed offsets so every render of the
 * demo looks identical and the build output is deterministic.
 */

export const DEMO = true;

/**
 * Two demo tributes carry a photo so the wall and The Tapes can be reviewed with
 * pictures attached. These are inline SVG placeholders, not photographs: nothing
 * in this repo pretends to be a real picture of anyone.
 */
function demoPhoto(label, w, h) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<rect width="${w}" height="${h}" fill="#0A0A0A"/>` +
    `<text x="50%" y="50%" fill="#E01F26" font-family="sans-serif" font-size="${Math.round(w / 14)}" ` +
    `font-weight="bold" text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}



export const demoSettings = {
  id: 1,
  hero_headline: "50 YEARS. THIS ONE'S A MEMORY.",
  hero_subline:
    "You spent all of them building a movement. Now it's our turn to talk.",
  about_body:
    'Chris Waipa has spent almost twenty five years telling people the truth about money, and about twenty of those telling them the mortgage industry could do better. Somewhere in there he was in a rock band, and he never really stopped acting like it. This page exists because a lot of people owe him a story, and he is turning fifty, and that seemed like the moment.',
  birthday_at: '2026-08-12T00:00:00-05:00',
  notify_emails: ['ashley@example.com', 'garrett@example.com'],
  notify_mode: 'instant',
  instant_sent: 9,
  instant_cap: 25,
  top_six: ['demo-02', 'demo-01', 'demo-09', 'demo-14', 'demo-04', 'demo-11'],
  revealed: false,
  updated_at: '2026-07-20T14:02:00-05:00',
};

/** 14 published tributes. */
export const demoSubmissions = [
  {
    id: 'demo-01',
    post_type: 'story',
    created_at: '2026-07-01T09:14:00-05:00',
    published_at: '2026-07-01T09:16:00-05:00',
    name: 'Dana Kirkendall',
    email: 'dana@example.com',
    relationship: 'realtor, closed forty something files with him',
    type: 'message',
    message:
      'The first time we worked a file together it was a duplex off Hillside that three other lenders had already walked away from. Chris called me back at nine at night, said give me the ugly version, and then spent two weeks fixing something that was not even his problem. My clients still send me a Christmas card every year and I have never once told them who actually saved that deal.',
    status: 'published',
    pinned: true,
    ai_verdict: 'clean',
    ai_themes: ['service', 'leadership'],
  },
  {
    id: 'demo-02',
    post_type: 'gratitude',
    created_at: '2026-07-01T16:40:00-05:00',
    published_at: '2026-07-01T16:43:00-05:00',
    name: 'Marcus Oyelaran',
    email: 'marcus@example.com',
    relationship: 'played bass behind him for four years',
    type: 'message',
    message:
      'People meet him in a suit now and think that is the whole story. I watched this man break a snare head in a basement on Douglas and keep going with a tambourine, and honestly the energy has not changed at all, he just bills for it. Fifty looks good on you, brother.',
    status: 'published',
    pinned: true,
    ai_verdict: 'clean',
    ai_themes: ['friendship'],
    media_url: demoPhoto('SAMPLE LANDSCAPE', 1200, 800),
  },
  {
    id: 'demo-03',
    post_type: 'memory',
    created_at: '2026-07-02T11:05:00-05:00',
    published_at: '2026-07-02T11:09:00-05:00',
    name: 'Renata Villalobos',
    email: 'renata@example.com',
    relationship: 'he sold my parents their first house',
    type: 'message',
    message:
      'My mother still calls him the loud one, which in her language is the highest compliment available. She did not understand a single page of what she was signing and he sat at our kitchen table until she did. That was 2009. She has not stopped talking about it since.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['service', 'community'],
  },
  {
    id: 'demo-04',
    post_type: 'lesson',
    created_at: '2026-07-03T08:22:00-05:00',
    published_at: '2026-07-03T08:24:00-05:00',
    name: 'Tyler Brantmeyer',
    email: 'tyler@example.com',
    relationship: 'he trained me, badly',
    type: 'message',
    message:
      'Day one he handed me a stack of files and said the phone is not going to ring itself. Day two he told me my haircut was a liability. Day three he sat with me for six hours and taught me more than the last two years had. I have no idea how you hold all three of those at once but it worked.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['mentorship'],
  },
  {
    id: 'demo-05',
    post_type: 'gratitude',
    created_at: '2026-07-04T19:31:00-05:00',
    published_at: '2026-07-04T19:33:00-05:00',
    name: 'Angela Prewitt',
    email: 'angela@example.com',
    relationship: 'client since 2011',
    type: 'message',
    message:
      'Three houses, one divorce, one very stupid decision about a boat. He never once made me feel like any of it was a mess. Thank you for that.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['service', 'friendship'],
  },
  {
    id: 'demo-06',
    post_type: 'story',
    created_at: '2026-07-05T13:12:00-05:00',
    published_at: '2026-07-05T13:15:00-05:00',
    name: 'Desmond Fry',
    email: 'desmond@example.com',
    relationship: 'competitor, allegedly',
    type: 'message',
    message:
      'We have been on opposite sides of this town for eleven years and he has sent me business twice. Nobody does that. I am still annoyed about it.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['leadership', 'community'],
  },
  {
    id: 'demo-07',
    post_type: 'gratitude',
    created_at: '2026-07-06T07:48:00-05:00',
    published_at: '2026-07-06T07:52:00-05:00',
    name: 'Priya Raghunathan',
    email: 'priya@example.com',
    relationship: 'title office, eight years of his files',
    type: 'message',
    message:
      'Everyone on our side of the table knows which files are his before we open them, because they are the only ones where somebody has already found the problem and written down the fix. You have made a lot of people better at their jobs without ever making it a lesson.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['leadership', 'mentorship'],
  },
  {
    id: 'demo-08',
    post_type: 'wish',
    created_at: '2026-07-07T21:03:00-05:00',
    published_at: '2026-07-07T21:05:00-05:00',
    name: 'Kenny Stroud',
    email: 'kenny@example.com',
    relationship: 'known him since the Riverside days',
    type: 'message',
    message:
      'You still owe me a cymbal stand and I am putting it in writing on a public website so there is a record. Happy fifty.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['friendship'],
  },
  {
    id: 'demo-09',
    post_type: 'memory',
    created_at: '2026-07-09T10:27:00-05:00',
    published_at: '2026-07-09T10:31:00-05:00',
    name: 'Loretta Adeyemi',
    email: 'loretta@example.com',
    relationship: 'we coached our kids together',
    type: 'message',
    message:
      'Four seasons of ten year olds who could not catch, in July heat, on a field with no shade, and he showed up to every single practice in those same ridiculous sneakers. My son is nineteen now and still quotes him. Something about how you do not get to be tired until the work is done, which frankly I have also had to live with.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['community', 'mentorship'],
    media_url: demoPhoto('SAMPLE PORTRAIT', 800, 1200),
  },
  {
    id: 'demo-10',
    post_type: 'story',
    created_at: '2026-07-11T15:56:00-05:00',
    published_at: '2026-07-11T15:58:00-05:00',
    name: 'Grant Nishimura',
    email: 'grant@example.com',
    relationship: 'appraiser, sorry about 2019',
    type: 'message',
    message:
      'He is the only person who has ever yelled at me about a comp and then bought me lunch the same afternoon to explain why he was right. He was right.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['friendship'],
  },
  {
    id: 'demo-11',
    post_type: 'memory',
    created_at: '2026-07-14T12:09:00-05:00',
    published_at: '2026-07-14T12:12:00-05:00',
    name: 'Sherri Vandenberg',
    email: 'sherri@example.com',
    relationship: 'his first assistant',
    type: 'message',
    message:
      'I answered his phone for two years and I can tell you the exact moment his voice changed, which was any time somebody on the other end sounded scared. Everything else was noise and volume and that awful ringtone. That part was real.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['service', 'leadership'],
  },
  {
    id: 'demo-12',
    post_type: 'lesson',
    created_at: '2026-07-17T18:44:00-05:00',
    published_at: '2026-07-17T18:47:00-05:00',
    name: 'Omar Haddadi',
    email: 'omar@example.com',
    relationship: 'he cosigned on my worst idea',
    type: 'message',
    message:
      'The idea was a food truck. He told me it was a terrible idea, in detail, with numbers, and then helped me do it anyway because I was going to do it regardless. It failed exactly the way he said it would and he never brought it up again once.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['mentorship', 'friendship'],
  },
  {
    id: 'demo-13',
    post_type: 'gratitude',
    created_at: '2026-07-20T09:02:00-05:00',
    published_at: '2026-07-20T09:04:00-05:00',
    name: 'Beth Kowalczyk',
    email: 'beth@example.com',
    relationship: 'neighbor, two doors down',
    type: 'message',
    message:
      'Our power went out for three days in that ice storm and he ran an extension cord across two yards to my house without asking, because he knew I would have said no. Fifty years and you are still doing things the loud way and the right way at the same time.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['community', 'service'],
  },
  {
    id: 'demo-14',
    post_type: 'lesson',
    created_at: '2026-07-22T20:15:00-05:00',
    published_at: '2026-07-22T20:19:00-05:00',
    name: 'Jared Poffenbarger',
    email: 'jared@example.com',
    relationship: 'nephew',
    type: 'message',
    message:
      'You told me when I was fifteen that nobody was coming to save me and I should probably learn something. I was furious for about four years. It turned out to be the single most useful sentence anybody has ever said to me.',
    status: 'published',
    pinned: false,
    ai_verdict: 'clean',
    ai_themes: ['mentorship'],
  },
];

/**
 * Six gallery placeholders. There are no image files: in demo mode each renders
 * as a branded torn-paper card so The Tapes is fully laid out and clickable
 * without pretending to have photographs it does not have.
 */
export const demoGallery = [
  {
    id: 'demo-p1',
    type: 'photo',
    name: 'Marcus Oyelaran',
    created_at: '2026-07-01T16:40:00-05:00',
    placeholder: true,
  },
  {
    id: 'demo-p2',
    type: 'photo',
    name: 'Sherri Vandenberg',
    created_at: '2026-07-03T10:20:00-05:00',
    placeholder: true,
  },
  {
    id: 'demo-p3',
    type: 'video_link',
    name: 'Kenny Stroud',
    video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    created_at: '2026-07-07T21:03:00-05:00',
  },
  {
    id: 'demo-p4',
    type: 'photo',
    name: 'Loretta Adeyemi',
    created_at: '2026-07-09T10:27:00-05:00',
    placeholder: true,
  },
  {
    id: 'demo-p5',
    type: 'video_link',
    name: 'Tyler Brantmeyer',
    video_url: 'https://vimeo.com/76979871',
    created_at: '2026-07-12T08:00:00-05:00',
  },
  {
    id: 'demo-p6',
    type: 'photo',
    name: 'Beth Kowalczyk',
    created_at: '2026-07-20T09:02:00-05:00',
    placeholder: true,
  },
{
    id: 'demo-p7',
    type: 'photo',
    name: 'Grant Nishimura',
    created_at: '2026-07-11T15:56:00-05:00',
    placeholder: true,
  },
  {
    id: 'demo-p8',
    type: 'photo',
    name: 'Omar Haddadi',
    created_at: '2026-07-17T18:44:00-05:00',
    placeholder: true,
  },
  {
    id: 'demo-p9',
    type: 'photo',
    name: 'Jared Poffenbarger',
    created_at: '2026-07-22T20:15:00-05:00',
    placeholder: true,
  },
];

/**
 * Three held submissions so the moderation UI is visible in demo mode. One is
 * flagged for genuine hostility, which is the distinction the model exists to
 * draw: the roast in demo-08 above is published, this one is not.
 */
export const demoQueue = [
  {
    id: 'demo-q1',
    created_at: '2026-07-23T22:41:00-05:00',
    name: 'Anonymous',
    email: 'nobody@example.com',
    relationship: 'used to work with him',
    type: 'message',
    message:
      'Honestly he was impossible to deal with and everyone in that office knew it. I could tell some stories about how he ran that place that would end this little party pretty fast.',
    status: 'pending',
    pinned: false,
    ai_verdict: 'flag',
    ai_reason:
      'Reads as genuine contempt with an implied threat to embarrass him, not affectionate teasing.',
    ai_themes: [],
  },
  {
    id: 'demo-q2',
    created_at: '2026-07-24T07:18:00-05:00',
    name: 'Wichita Home Lending Group',
    email: 'marketing@example.com',
    relationship: 'industry colleague',
    type: 'message',
    message:
      'Happy birthday Chris. If any of your friends here need a rate quote we are running a special this month, call our office and mention this page for a discount on closing costs.',
    status: 'pending',
    pinned: false,
    ai_verdict: 'flag',
    ai_reason: 'Commercial solicitation with a rate offer attached.',
    ai_themes: [],
  },
  {
    id: 'demo-q3',
    created_at: '2026-07-24T13:52:00-05:00',
    name: 'Curtis Delahanty',
    email: 'curtis@example.com',
    relationship: 'old friend',
    type: 'message',
    message:
      'Call me at the old number and I will tell you the rest of this in person, you know the one, and tell Sarah the thing about the garage is still not resolved.',
    status: 'pending',
    pinned: false,
    ai_verdict: 'flag',
    ai_reason:
      'References a third party by name and points at private contact details.',
    ai_themes: ['friendship'],
  },
];

/** Theme counts derived from the published demo tributes. */
export function demoThemeCounts() {
  const counts = {};
  for (const s of demoSubmissions) {
    for (const t of s.ai_themes || []) {
      counts[t] = (counts[t] || 0) + 1;
    }
  }
  return counts;
}
