# chriswaipanational.com

A surprise fiftieth birthday tribute wall for Chris Waipa. Friends and clients
write him a message, attach a photo or a video link, and it lands on a wall of
torn paper scraps. Everything is moderated before it is public.

Built with Next.js 14 (App Router, JavaScript), Tailwind, and Supabase, deployed
on Vercel. No animation library, no UI kit, no icon pack: every icon is inline
SVG authored in this repo and every piece of motion is CSS or a handful of lines
of vanilla JavaScript.

---

## Run it locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. It will run with **zero environment variables set**
— see Demo mode below. `npm run build` also succeeds with nothing configured.

If you build without an internet connection you will see a warning that Next
could not fetch the Google Fonts stylesheet to inline it. The build still exits
0 and the fonts still load in the browser; on Vercel the warning does not appear.

---

## Demo mode

If `NEXT_PUBLIC_SUPABASE_URL` is missing, the whole site runs on the local seed
data in `src/lib/seed.js`:

- 14 sample tributes with realistic Wichita real estate and mortgage industry
  names, varied lengths, a couple of affectionate roasts, and mixed themes
- 6 gallery placeholders rendered as branded torn-paper cards
- The countdown, all motion, the custom cursor and every section fully working
- A **Demo data** badge in the corner so it is never mistaken for live
- The form validates and shows the success state without writing anywhere
- `/admin` accepts any email with the password `demo`, and the queue is populated
  with three held submissions including one flagged as genuinely hostile, so the
  moderation UI is visible

This is how v1 is reviewed before any credential exists.

---

## Placeholders to replace

| Path | What it is | What to do |
|---|---|---|
| `public/brand/logo-red.png` | Stand-in wordmark, red | Replace with the real Mortgage Punk logo, same filename |
| `public/brand/logo-white.png` | Stand-in wordmark, white | Same |
| `public/brand/chris-cutout.png` | **Not shipped.** The hero renders a dashed silhouette captioned *portrait pending* while this file is absent | Drop his black and white cutout in at exactly this path and the hero picks it up automatically |
| Fonts | Permanent Marker, Anton and Inter are stand-ins for his real brand fonts | Every reference routes through `--font-brush`, `--font-heavy` and `--font-body` in `globals.css`. Swapping is a one line edit per font plus the stylesheet link in `layout.js` |

The spreadsheet at
<https://docs.google.com/spreadsheets/d/1_mEyZ9B6s-YC6t993czIBuXdWB-kJXe-Rm6qIgGb1KQ/edit>
**contains one sample row that must be deleted before launch.** It is row 2.

---

## Environment variables

Names only, in `.env.example`. Values go into Vercel, never into the repo.

Supabase now issues **publishable** (`sb_publishable_…`) and **secret**
(`sb_secret_…`) keys alongside the legacy `anon` and `service_role` JWTs. Either
generation works: `supabase-js` passes the key through as an opaque string in the
`apikey` and `Authorization` headers and never parses it. Put the publishable key
in `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the secret key in
`SUPABASE_SERVICE_ROLE_KEY` — the variable names are historical and the code only
cares about the names, not the key format.

`SUPABASE_SERVICE_ROLE_KEY` must never be imported into a client component. It
has no `NEXT_PUBLIC_` prefix so Next.js will not inline it into a browser bundle,
and `serviceClient()` throws if it is ever called in the browser. Verified: the
string does not appear anywhere in `.next/static` after a production build.

---

## Every file in this repo

### Root

| File | What it does |
|---|---|
| `package.json` | Dependencies and scripts. Exactly the seven allowed packages, nothing else |
| `next.config.js` | Next config; images unoptimized because gallery URLs are runtime Supabase signed URLs |
| `tailwind.config.js` | Maps Tailwind colour and font names onto the CSS custom properties in `globals.css` |
| `postcss.config.js` | Tailwind and autoprefixer |
| `jsconfig.json` | The `@/*` path alias to `src/` |
| `.gitignore` | Keeps `node_modules`, `.next` and any `.env` out of the repo |
| `.env.example` | The seven environment variable names, no values |
| `README.md` | This file |
| `MIGRATION.sql` | Complete schema, RLS policies and storage bucket. Paste into the Supabase SQL editor once |
| `APPS_SCRIPT.gs` | Complete Google Apps Script: spreadsheet logging, instant email, daily digest, trigger installer |
| `GO-LIVE.md` | Numbered checklist from this repo to a live site, written to be followed on a phone |

### Brand assets — `public/brand/`

| File | What it does |
|---|---|
| `doodle-tile.svg` | The doodle field. A seamless 600×600 tile of 18 hand-drawn grey line-art punk objects at varied rotations, edge-wrapped so the repeat has no seam. Authored here, not licensed |
| `cursor-horns.svg` | The red rock-horns hand used as the custom cursor mark |
| `logo-red.png` | Placeholder wordmark, red. Replace |
| `logo-white.png` | Placeholder wordmark, white. Replace |
| `og-image.png` | The 1200×630 share card. Only ever emitted after the reveal |

### Saving the photos

The bucket is private and the page only ever shows photos through short-lived
signed URLs, which is right for a public page and useless for keeping the files.
Two ways out, both in the admin panel:

- **Save this photo**, under each photo in the queue and on the wall. A plain link
  to the signed URL with Supabase's `download` parameter appended. The parameter
  matters: an `<a download>` attribute is ignored cross-origin, so without it the
  browser would just open the image. The parameter makes Supabase send
  `Content-Disposition: attachment` instead.
- **Save all photos**, on the Settings tab. Signs a fresh link per published photo
  through the `media` action, then triggers them one at a time with a gap —
  browsers rate-limit bursts of downloads, and spacing them keeps Chrome's
  "download multiple files?" prompt to one instead of one per photo.

Files are named `chris50-<date>-<sender>.<ext>`, so they sort by date and are
searchable by person instead of arriving as `9f2c1a8e-1751402400.jpg`. The name is
built server-side, where the row's name and date live, and is stripped to
`[a-z0-9-]` — accents are decomposed and their combining marks removed, so José
becomes `jose` rather than `jose-a`, and nothing in a submitted name can produce a
path separator.

### The mobile sizing pass

Measured, not eyeballed. `/tmp` scripts in the build session audited three phone
widths for page height, per-section height, card and image height as a fraction of
the viewport, font sizes in use, and every tap target under 44px. What it found and
what changed:

| Problem | Fix |
|---|---|
| Every section spent 250–300px on its heading block before any content — eyebrow, ransom title, counter, full-width CTA | Section padding `py-20` → `py-14` on mobile only (`md:py-28` unchanged); `SectionTitle` lower clamp bound 1.9rem → 1.55rem so two-word titles stop wrapping to two rows of blocks; the wall counter shrinks via `.section-count` |
| The tallest wall scrap was 834px — 99% of an iPhone screen for one card | Photo capped at 13rem on mobile (was 20rem), message clamp 9 lines → 6 |
| An uncropped portrait print was 64% of the screen and set the height of the whole Tapes rail | `.print__frame--auto .print__img` capped at 19rem with `object-fit: contain` — nothing is cropped, the extra paper reads as an instant-print mat |
| The five Set List tabs wrapped onto three rows | One horizontally-scrolling row, bled to the screen edges |
| 20 tap targets under 44px, including the sound toggle at 32×29 and the post-type chips every contributor has to hit | `.tap-44` and per-component minimums. Now only the 1×1 hidden radios and the honeypot, which are meant to be unreachable |

Net: page height down about 1.5 screens, no image over 37% of the viewport, no
horizontal scroll at 320–1440px, and nothing under 44px that a finger needs to
find. Desktop rendering is byte-for-byte unchanged — verified by comparing title
size (57.6px) and section padding (112px) before and after.

### Audio — `public/audio/`

| File | What it does |
|---|---|
| `punk-theme.mp3` | The background track. Client-supplied, royalty-free, re-encoded to 128 kbps stereo (1.8MB, 1:53, loops). Self-hosted on purpose: no third-party embed, no tracking, and nothing that can vanish when somebody else's upload is taken down. To swap it, drop the new file in here and point `song.src` in `src/config/site.config.js` at it. Set `song.src` to an empty string and the player renders nothing at all |

### App — `src/app/`

| File | What it does |
|---|---|
| `layout.js` | Root layout. Loads the fonts, mounts the custom cursor and the skip link, and generates the metadata, including the noindex that hides the page until reveal |
| `page.js` | The single public page. Loads settings and published tributes server-side and composes the eight sections |
| `globals.css` | The entire design system: brand tokens, torn paper edges, tape labels, buttons, the doodle field, every animation, and the one `prefers-reduced-motion` block that turns all of it off |
| `robots.js` | Disallow-all until `site_settings.revealed` is true, then allow with `/admin` excluded |
| `sitemap.js` | Empty until reveal, then the one URL |
| `admin/page.js` | The admin panel shell: auth, tab state, and every action, live or demo |
| `api/submit/route.js` | Validation, honeypot, rate limit, insert, moderation, publish or hold, media promotion, webhook |
| `api/upload-url/route.js` | Mints a Supabase signed upload URL so photo bytes never pass through a serverless function |
| `api/admin/route.js` | Every admin write, service-role, behind an access-token check: list, publish, unpublish, reject, pin, edit, delete, settings, **media**, export. The action arrives as a field in the POST body. `media` signs fresh download links for every photo at the moment it is called — the URLs the page already holds expire after an hour, so reusing them would hand a moderator who left the tab open a folder of failed downloads |

### Public components — `src/components/public/`

| File | What it does |
|---|---|
| `Hero.jsx` | Full viewport hero with three parallax layers and the portrait placeholder. On **desktop** the portrait lags behind the scroll. On **mobile** it is instead *held*: once it reaches its mark near the top of the screen it stops moving while the page keeps going underneath, and it is released only once the countdown has climbed over it — so the countdown card reaches the middle of the screen while he is still fully visible. The hold is measured off the card's real position, costs no extra page height, and is written as a transform rather than `position: sticky` (see the note in the file for why). The scroll handler writes CSS variables straight to the layer nodes and never calls setState — going through React state re-rendered the whole hero subtree on every frame, which was what made the mobile scroll stutter |
| `Countdown.jsx` | Countdown to the birthday from site settings, the 50 TODAY flip, and the one-time confetti burst |
| `About.jsx` | The short version of who he is, on a torn white scrap over black |
| `TheWall.jsx` | The wall of scraps as a horizontal rail, the live counter, and the theme filter store shared with The B-Sides. No paging at any width: every approved scrap is rendered once and slid sideways |
| `TributeScrap.jsx` | One tribute as a torn scrap: message, name with brush underline, relationship tape label, star cluster |
| `TheTapes.jsx` | Photo prints as a horizontal rail with a lightbox, YouTube and Vimeo cards, other links as torn cards, and the empty state |
| `TheSetList.jsx` | The five post types from the client's scope as a horizontal shelf. **All** is the first tab and the default — opening on a single category showed one card and a lot of empty space, and hid the fact there was anything else, since the counts on the other tabs are easy to miss. Empty categories are dropped. Switching tabs resets the shelf to the left, or moving from a nine-card category to a two-card one leaves it scrolled past everything it now holds |
| `TheBSides.jsx` | The five theme tape labels with counts from the model's tagging; clicking one filters the wall |
| `SubmitForm.jsx` | The form, the honeypot, client validation, the direct-to-storage upload, and both success states |
| `SongPlayer.jsx` | The background music and the fixed sound button. Nothing plays on load: the track starts on the visitor's **first scroll**. Built on `wheel` / `touchmove` / the scrolling keys, because `ScrollReset`'s own `scrollTo` calls emit real `scroll` events and would otherwise start the music during page setup; a thresholded `scroll` listener, gated until after the reset window, catches scrollbar drags and momentum. A scroll does not grant user activation, so if the browser refuses playback the player stays armed and starts on the next tap or keypress instead of failing silently. The button is on screen from first paint, follows the whole scroll, and a mute choice is remembered for the tab. Never mounted on `/admin` |
| `Footer.jsx` | Logo, the verbatim compliance line, and the ProyTech credit |

### Shared components — `src/components/shared/`

| File | What it does |
|---|---|
| `Rail.jsx` | The horizontal snap rail used by The Wall and The Tapes, with its own Back/More controls. Replaced page-based Previous/Next: paging changed the section's height between pages — six cards then two — so the section collapsed and took the viewport with it. A rail renders every card once and only changes horizontal scroll, so the page never reflows. Focusable and arrow-key scrollable; controls hide on phones, where swiping is the gesture |
| `DoodleField.jsx` | The drifting background layer; flips to its dark treatment inside `.on-black` |
| `TornScrap.jsx` | Wraps anything in one of four ripped edges, chosen deterministically from a seed, plus the tilt helper |
| `TapeLabel.jsx` | The red brush rectangle with knocked-out heavy type |
| `BrushUnderline.jsx` | A hand-drawn red underline as an SVG path with a rough edge, four shapes chosen by seed |
| `SectionTitle.jsx` | Section headings that write themselves in on scroll, with the self-drawing brush stroke beneath, plus the `useWriteOn` hook |
| `CustomCursor.jsx` | The rock-horns cursor and the PUNK! mousedown flash. Desktop only, never in `/admin`, never over a text field |
| `StarCluster.jsx` | Three red stars at varied sizes and rotations |
| `RockHorns.jsx` | The rock-horns icon as inline SVG |

### Admin components — `src/components/admin/`

| File | What it does |
|---|---|
| `Login.jsx` | The only thing an unauthenticated visitor to `/admin` sees. No counts, no section names, no hints |
| `Queue.jsx` | Pending submissions in full, with the model's reason, and Publish, Reject, Edit and note actions |
| `WallAdmin.jsx` | Published tributes and the rejected bin: unpublish, pin, edit, and delete behind a typed confirmation |
| `Settings.jsx` | Hero copy, the About paragraph, the birthday date, the notify list and volume, saving the data, **changing your own password**, and the reveal switch. The password card asks for the current one first — Supabase does not require that, but two people share one password to begin with, and an unlocked phone left on a desk should not be enough to lock the owner out of her own site. It changes only the signed-in account |

### Library — `src/lib/`

| File | What it does |
|---|---|
| `supabase.js` | The three clients (anon, browser-session, service role) and the server-side page reads with signed gallery URLs |
| `moderate.js` | The verbatim moderation system prompt, the Anthropic call, and defensive parsing that fails closed |
| `notify.js` | Builds and fires the Apps Script webhook payload; never throws |
| `rateLimit.js` | Salted IP hashing and the five-per-hour rolling window |
| `seed.js` | All demo data: 14 tributes, 6 gallery items, 3 held submissions, and the demo settings row |

### Config — `src/config/`

| File | What it does |
|---|---|
| `site.config.js` | Brand tokens, default copy, the post types, the theme list, the background track, and every limit in one place |

### Tools — `tools/`

Build-time authoring scripts. Not part of the app; they generate committed
assets and are here so the assets can be regenerated rather than hand-edited.

| File | What it does |
|---|---|
| `make_doodle_tile.py` | Generates `public/brand/doodle-tile.svg` from the 18 object definitions and the placement table |
| `make_torn_edges.py` | Generates the four torn-paper clip-path polygons pasted into `globals.css` |
| `make_placeholder_pngs.py` | Generates the placeholder logos and the OG share card |

---

## How a submission actually flows

1. The browser asks `/api/upload-url` for a signed URL and PUTs the photo
   **straight to Supabase Storage**. File bytes never pass through a Next.js
   route, because Vercel caps request bodies at 4.5MB and phone photos routinely
   exceed that.
2. The browser posts the form fields plus the object key to `/api/submit`.
3. That route validates everything, returns a fake success if the honeypot is
   filled, enforces five submissions per IP hash per rolling hour, and inserts
   the row as `pending`.
4. It calls Claude Haiku with the photo included as an image block, so one
   judgment covers the text and the picture together.
5. Clean means published, and the photo moves from `pending/` to `approved/`.
   Anything else stays pending.
6. The webhook fires either way, wrapped so a spreadsheet outage can never fail
   somebody's tribute.

**Photos are downscaled in the browser before upload** — long edge capped at
3000px, re-encoded as JPEG at quality 0.9, EXIF rotation applied. A full
resolution phone photo lands around 1 to 2MB. This exists for three reasons:
nothing on the page displays anything near full resolution, the Supabase free
tier is 1GB of storage, and the moderation API refuses base64 images much over
5MB. The bucket ceiling of 25MB is the backstop for files the browser could not
decode, which in practice means HEIC on a desktop browser.

**Moderation fails closed.** No API key, a timeout, a non-200, or unparseable
output all leave the submission pending with `ai_reason` set to
`moderation unavailable`. A moderation outage never auto-publishes. With no API
key at all the admin panel shows a persistent banner saying so. A photo too large
to send to the model is treated the same way: the message text is still
moderated, but the row is held so a human looks at the picture. Publishing an
unexamined image to a public page with his name on it is not an acceptable
failure mode.

The judgment that matters: this is a wall for a man whose whole brand is
irreverent punk rock. Affectionate roasting, profanity and friends giving him a
hard time are supposed to be here. Genuine cruelty is not. A keyword filter
cannot tell those apart, which is the entire reason a language model is doing the
job.

---

## Accessibility and motion

Every animation is disabled under `prefers-reduced-motion: reduce`, and the DOM
is correct and fully usable on first paint with all of it off. Nothing on this
site gates readability behind a transition — in particular the write-on section
headings only ever clip themselves after JavaScript has confirmed motion is
allowed **and** that the heading is still below the fold, so a heading you are
already looking at is never hidden, and with JavaScript off nothing is.

Verified in a headless Chromium against a production build: no horizontal scroll
at 375px, no hydration errors, no console errors, all section headings readable
with reduced motion on, and the custom cursor absent on touch and in `/admin`.

---

## Built differently to the spec, and why

1. **Section titles are real text, not SVG paths.** The spec asked for each
   heading to be an SVG path in the brush style animating its stroke in.
   Converting live text to outlines needs the font's glyph outlines at build
   time, and the result is unselectable, unsearchable and invisible to a screen
   reader. Instead the heading is real text that reveals left to right as though
   being written, and the brush stroke beneath it is an SVG path that genuinely
   draws itself with `stroke-dasharray` and `stroke-dashoffset` as specified. The
   effect reads the same and the words stay words.

2. **The custom cursor is a tracked element, not a CSS `cursor: url()`.** Safari
   does not support SVG cursors at all, so the spec's effect would simply not
   happen for a large share of visitors. A fixed-position SVG following the
   pointer works everywhere, and the native cursor is only hidden *after* the
   component has mounted, so a JavaScript failure leaves a normal cursor rather
   than none. `cursor-horns.svg` still ships at the specified path.

3. **`chris-cutout.png` is deliberately not shipped.** The hero spec says that if
   the portrait is absent, render a silhouette with a visible dashed outline and
   the caption *portrait pending*. Shipping a placeholder PNG would hide that
   path and make a missing asset look like a design decision. The React fallback
   is sharper than a PNG would be and says plainly what is missing. Drop the real
   file in at that path and it is used automatically.

4. **Outlined buttons draw their outline as a second torn shape.** A border or an
   inset shadow gets sliced off by the button's `clip-path` and leaves floating
   arcs. The outline is a slightly larger copy of the same torn polygon sitting
   behind the button, which gives a rough edge on all four sides.

5. **The delete confirmation matches case-insensitively.** The admin row header
   sets names in uppercase display type, so requiring an exact-case match would
   tell a moderator they had mistyped a name they had copied correctly off the
   screen. It is still a typed confirmation, and the server re-checks it.

6. **The admin API is one route reading an `action` field, not a `[...action]`
   catch-all segment.** Square brackets in a path break GitHub's web uploader
   outright — it fails the whole drag with "something went really wrong" — and
   make the file awkward to edit through the GitHub UI afterwards. A catch-all
   segment is the idiomatic Next.js spelling, but it buys nothing here over one
   route reading one field, and it cost a deploy. Every action name and behaviour
   is unchanged.

7. **The theme filter is a small module-level store, not React context.** The
   B-Sides sit below The Tapes and have to filter The Wall above them. Wrapping
   half the page in a provider to connect two non-adjacent sections was more
   machinery than a fifteen line subscribe helper.

---

Built by ProyTech · <https://getproytech.com>
