// Single source of truth for brand tokens, copy defaults and behaviour knobs.
// Colour and font values are mirrored as CSS custom properties in
// src/app/globals.css. Change them in both places only if you need the JS value;
// components should read the CSS variable through a Tailwind class wherever
// possible so a rebrand stays a one line edit.

export const brand = {
  colors: {
    red: '#E01F26',
    redDark: '#A8141A',
    black: '#0A0A0A',
    paper: '#F7F5F2',
    grey: '#C9C9C9',
    ink: '#1A1A1A',
  },
  fonts: {
    brush: "'Permanent Marker'",
    heavy: "'Anton'",
    body: "'Inter'",
  },
  // Anton has no italic. His real brand leans hard right, so heavy headings get
  // this skew instead. Body copy is never skewed.
  headingSkewDeg: -7,
};

export const site = {
  name: 'Chris Waipa National',
  domain: 'chriswaipanational.com',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://chriswaipanational.com',

  // Fallback birthday target. The live value comes from
  // site_settings.birthday_at so it is editable from the admin panel and is
  // never hardcoded inside a component.
  birthdayAt: '2026-08-12T00:00:00-05:00',
  timeZoneLabel: 'America/Chicago',

  builtBy: { label: 'Website by ProyTech', href: 'https://www.getproytech.com/' },

  // Verbatim compliance line. Do not alter this string.
  complianceLine:
    'This is a personal tribute page created by friends and family. It is not affiliated with, endorsed by, or sponsored by any lender, brokerage, or financial institution, and it is not an advertisement for any loan product or financial service.',
};

export const copy = {
  heroHeadline: "50 YEARS. THIS ONE'S A MEMORY.",
  heroSubline:
    "You spent all of them building a movement. Now it's our turn to talk.",
  aboutBody:
    'Chris Waipa has spent almost twenty five years telling people the truth about money, and about twenty of those telling them the mortgage industry could do better. Somewhere in there he was in a rock band, and he never really stopped acting like it. This page exists because a lot of people owe him a story, and he is turning fifty, and that seemed like the moment.',
  aboutInvitation:
    'If you have a story about him, this is the place to put it. Scroll down and write it the way you would say it to his face.',
};

/**
 * What a contributor is writing. Straight from the client's scope, which asks
 * for birthday wishes, stories, favourite memories, notes of gratitude and
 * lessons learned.
 *
 * This is different from `themes` below and the two should not be confused.
 * The post type is chosen by the person writing; the theme is inferred by the
 * moderation model from what they actually said. One is a declaration, the
 * other is an observation.
 */
export const postTypes = [
  { key: 'wish', label: 'Birthday wish', short: 'Wishes',
    prompt: 'Say happy birthday your way.' },
  { key: 'story', label: 'A story', short: 'Stories',
    prompt: 'Something that actually happened.' },
  // US spelling: the client is in Wichita and their own scope document says
  // "favorite memories".
  { key: 'memory', label: 'A favorite memory', short: 'Memories',
    prompt: 'The one you always come back to.' },
  { key: 'gratitude', label: 'A note of gratitude', short: 'Gratitude',
    prompt: 'Something he did that mattered.' },
  { key: 'lesson', label: 'Something he taught me', short: 'Lessons',
    prompt: 'A lesson that stuck.' },
];

/**
 * Background music.
 *
 * The file lives in the repo at public/audio/, so there is no third party
 * embed, no tracking, and nothing that can disappear when someone else's video
 * gets taken down. Swapping the track is: drop the new mp3 in public/audio/ and
 * change `src` here. Set `src` to null or '' and the player renders nothing at
 * all — no element, no button.
 *
 * Only use a file the licence actually allows. This one is royalty free and
 * supplied by the client.
 */
export const song = {
  src: '/audio/punk-theme.mp3',
  title: 'Punk Rock',
  credit: 'Royalty-free instrumental, licensed for use on this page.',
  // Background level. Loud enough to register, quiet enough that nobody
  // reaches for their volume keys before they reach for the mute button.
  volume: 0.55,
};

export const themes = [
  { key: 'leadership', label: 'Leadership' },
  { key: 'service', label: 'Service' },
  { key: 'friendship', label: 'Friendship' },
  { key: 'mentorship', label: 'Mentorship' },
  { key: 'community', label: 'Community' },
];

export const limits = {
  wallPageSize: 6,
  tapesPageSize: 6,
  messageMin: 20,
  messageMax: 2000,
  /**
   * The hard ceiling on what a browser may upload. Generous on purpose: a
   * Samsung Ultra at full resolution and a scanned print from a real camera both
   * clear 10MB comfortably, and a contributor who is told their photo of him
   * from 1997 is "too big" mostly just gives up.
   *
   * Very little actually arrives this large, because the browser downscales
   * before uploading. This is the backstop for the files it could not decode.
   */
  maxUploadBytes: 25 * 1024 * 1024,

  /**
   * Photos are downscaled in the browser before upload: long edge capped here,
   * re-encoded as JPEG at this quality, EXIF rotation applied. A typical phone
   * photo lands around 1 to 2MB, which keeps storage small and keeps every image
   * under the moderation ceiling below.
   *
   * 3000px is still enough to print at 8x10, so nothing worth keeping is lost.
   */
  downscaleMaxEdge: 3000,
  downscaleQuality: 0.9,

  /**
   * The Anthropic API will not accept a base64 image much over 5MB. Anything
   * larger is moderated on its text alone and held for a human to look at the
   * picture, because publishing an unexamined photo to a public page is not an
   * acceptable failure mode.
   */
  moderationImageMaxBytes: 4.5 * 1024 * 1024,
  allowedImageTypes: [
    'image/jpeg',
    'image/png',
    'image/heic',
    'image/heif',
    'image/webp',
  ],
  allowedImageExtensions: ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp'],
  rateLimitPerHour: 5,
  moderationModel: 'claude-haiku-4-5-20251001',
  storageBucket: 'tributes',
};
