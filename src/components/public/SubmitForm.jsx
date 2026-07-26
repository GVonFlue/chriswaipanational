'use client';

import { useRef, useState } from 'react';

import DoodleField from '@/components/shared/DoodleField';
import RansomText from '@/components/shared/RansomText';
import RockHorns from '@/components/shared/RockHorns';
import SectionTitle from '@/components/shared/SectionTitle';
import StarCluster from '@/components/shared/StarCluster';
import TapeLabel from '@/components/shared/TapeLabel';
import TornScrap from '@/components/shared/TornScrap';
import { limits, postTypes } from '@/config/site.config';

/**
 * The submission form. Anchored and always reachable, on a large torn white
 * scrap.
 *
 * Upload path, and the reason it looks like this: phone photos routinely exceed
 * the 4.5MB body cap Vercel puts on a serverless function, so file bytes never
 * pass through a Next.js route. The browser asks /api/upload-url for a signed
 * Supabase URL, PUTs the file straight to storage, and only then posts the form
 * fields plus the object key to /api/submit.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function extOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

function mib(bytes) {
  return Math.round(bytes / (1024 * 1024));
}

/**
 * Downscales a photo in the browser before it is uploaded.
 *
 * Three problems this solves at once: a full resolution phone photo is far
 * larger than anything this page displays, storage on the Supabase free tier is
 * 1GB, and the moderation API refuses base64 images much over 5MB, which would
 * quietly send every large photo to manual review.
 *
 * Anything the browser cannot decode is returned untouched. HEIC is the case
 * that matters: Safari decodes it, Chrome on a desktop does not, and iOS usually
 * converts to JPEG on its way out of the photo picker anyway. When decoding
 * fails the original is uploaded as-is and the server holds it for review rather
 * than guessing.
 */
async function downscaleImage(file) {
  if (typeof createImageBitmap === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  let bitmap;
  try {
    // from-image applies the EXIF rotation, so portrait photos do not arrive
    // lying on their side.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file;
  }

  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(1, limits.downscaleMaxEdge / longest);
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', limits.downscaleQuality)
    );
    if (!blob) return file;

    // Only take the re-encode if it actually helped. A small, already optimised
    // image can come out of the canvas bigger than it went in.
    if (blob.size >= file.size) return file;

    const base = (file.name || 'photo').replace(/\.[a-z0-9]+$/i, '');
    return new File([blob], `${base}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    bitmap.close?.();
  }
}

export default function SubmitForm({ demo = false }) {
  const [values, setValues] = useState({
    name: '',
    email: '',
    relationship: '',
    postType: '',
    message: '',
    videoUrl: '',
    website: '', // honeypot
  });
  // `file` is always the prepared, downscaled version. The original is never
  // held onto: preparing at selection time rather than at submit time means the
  // size check below judges what will actually be uploaded, not what came off
  // the camera, and the contributor finds out immediately instead of after
  // filling in the whole form.
  const [file, setFile] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle'); // idle | sending | done | held | error
  const [serverError, setServerError] = useState('');
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);

  const set = (k) => (e) => {
    const v = e.target.value;
    setValues((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => (prev[k] ? { ...prev, [k]: undefined } : prev));
  };

  const validate = () => {
    const next = {};
    if (!values.name.trim()) next.name = 'We need a name to put on the scrap.';
    // Deliberately does not name the organiser. Nothing a contributor sees
    // should identify who is running this page.
    if (!values.email.trim()) next.email = 'An email, so we can reach you.';
    else if (!EMAIL_RE.test(values.email.trim()))
      next.email = 'That address does not look finished.';
    if (!values.relationship.trim())
      next.relationship = 'Even a few words is plenty.';
    if (!values.postType) next.postType = 'Pick one so it lands in the right place.';

    const msg = values.message.trim();
    if (msg.length < limits.messageMin)
      next.message = `A little more than that. ${limits.messageMin} characters minimum.`;
    else if (msg.length > limits.messageMax)
      next.message = `That is past the ${limits.messageMax} character limit.`;

    if (values.videoUrl.trim()) {
      try {
        const u = new URL(values.videoUrl.trim());
        if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error();
      } catch {
        next.videoUrl = 'Paste the whole link, starting with https.';
      }
    }

    if (file) {
      // Only reachable when the browser could not decode the image to shrink it,
      // which in practice means HEIC on a desktop browser.
      if (file.size > limits.maxUploadBytes)
        next.file = `We could not shrink that one, and it is over ${mib(
          limits.maxUploadBytes
        )}MB. A smaller copy, or a screenshot of it, will work.`;
      else if (!limits.allowedImageExtensions.includes(extOf(file.name)))
        next.file = 'JPG, PNG, HEIC or WebP, please.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setState('sending');

    // Demo mode: everything above still runs, nothing is written anywhere.
    if (demo) {
      await new Promise((r) => setTimeout(r, 650));
      setState('done');
      return;
    }

    try {
      let mediaKey = '';
      if (file) {
        const upload = file; // already downscaled when it was chosen

        const res = await fetch('/api/upload-url', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ filename: upload.name, contentType: upload.type }),
        });
        const data = await res.json();
        if (!res.ok || !data.signedUrl) {
          throw new Error(data.error || 'That photo would not upload.');
        }
        const put = await fetch(data.signedUrl, {
          method: 'PUT',
          headers: { 'content-type': upload.type || 'application/octet-stream' },
          body: upload,
        });
        if (!put.ok) throw new Error('That photo would not upload.');
        mediaKey = data.objectKey;
      }

      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          relationship: values.relationship.trim(),
          message: values.message.trim(),
          postType: values.postType,
          videoUrl: values.videoUrl.trim(),
          mediaKey,
          website: values.website,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 429) {
        setServerError(data.error || 'You have sent a few already, give it a minute.');
        setState('error');
        return;
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Something went wrong on our end.');
      }

      setState(data.held ? 'held' : 'done');
    } catch (err) {
      setServerError(err.message || 'Something went wrong on our end.');
      setState('error');
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/#the-wall');
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const settled = state === 'done' || state === 'held';

  return (
    <section
      id="leave-a-message"
      className="on-black relative overflow-hidden py-20 md:py-28"
      aria-labelledby="form-heading"
    >
      <DoodleField />

      <div className="relative z-10 mx-auto max-w-3xl px-5 md:px-8">
        <div className="mb-10">
          <SectionTitle
            id="form-heading"
            tone="paper"
            eyebrow={<TapeLabel>Your turn</TapeLabel>}
          >
            Leave a message
          </SectionTitle>
        </div>

        {settled ? (
          <TornScrap seed="form-success" tone="red" className="crumple px-6 py-10 md:px-10">
            <div className="mb-4 flex items-center gap-3">
              <RockHorns size={44} color="var(--punk-paper)" />
              <StarCluster seed="success" scale={0.7} color="var(--punk-paper)" />
            </div>
            <p className="m-0" style={{ fontSize: 'clamp(1.35rem, 4.2vw, 2.2rem)' }}>
              <RansomText
                text={
                  state === 'held'
                    ? 'Got it. Your post will be published soon.'
                    : "It's on the wall. Thank you."
                }
              />
            </p>
            <p className="mt-5 mb-0" style={{ fontSize: '1.0625rem' }}>
              If you know someone else who has a story about him, send them here.
              The more of these he reads, the better this gets.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <button type="button" className="btn btn--paper" onClick={copyLink}>
                {copied ? 'Link copied' : 'Copy the link'}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setValues({
                    name: '',
                    email: '',
                    relationship: '',
                    postType: '',
                    message: '',
                    videoUrl: '',
                    website: '',
                  });
                  setFile(null);
                  if (fileRef.current) fileRef.current.value = '';
                  setState('idle');
                }}
              >
                Write another
              </button>
            </div>
          </TornScrap>
        ) : (
          <TornScrap seed="form-scrap" tone="paper" className="px-6 py-10 md:px-10 md:py-12">
            <form onSubmit={onSubmit} noValidate>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="f-name">
                    Your name
                  </label>
                  <input
                    id="f-name"
                    className="field"
                    value={values.name}
                    onChange={set('name')}
                    autoComplete="name"
                    aria-invalid={errors.name ? 'true' : undefined}
                    aria-describedby={errors.name ? 'e-name' : undefined}
                  />
                  {errors.name ? (
                    <p className="field-error" id="e-name">
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="field-label" htmlFor="f-email">
                    Your email
                  </label>
                  <input
                    id="f-email"
                    type="email"
                    className="field"
                    value={values.email}
                    onChange={set('email')}
                    autoComplete="email"
                    aria-invalid={errors.email ? 'true' : undefined}
                    aria-describedby={errors.email ? 'e-email' : undefined}
                  />
                  {errors.email ? (
                    <p className="field-error" id="e-email">
                      {errors.email}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-6">
                <label className="field-label" htmlFor="f-rel">
                  How do you know Chris?
                </label>
                <input
                  id="f-rel"
                  className="field"
                  value={values.relationship}
                  onChange={set('relationship')}
                  placeholder="client since 2011, played in his band, she sold him a house"
                  aria-invalid={errors.relationship ? 'true' : undefined}
                  aria-describedby={errors.relationship ? 'e-rel' : undefined}
                />
                {errors.relationship ? (
                  <p className="field-error" id="e-rel">
                    {errors.relationship}
                  </p>
                ) : null}
              </div>

              <fieldset className="mt-8 border-0 p-0" style={{ margin: 0 }}>
                <legend className="field-label" style={{ padding: 0 }}>
                  What are you leaving?
                </legend>
                <div className="mt-2 flex flex-wrap gap-3">
                  {postTypes.map((t) => (
                    <label
                      key={t.key}
                      className="posttype"
                      data-checked={values.postType === t.key ? 'true' : 'false'}
                    >
                      <input
                        type="radio"
                        name="postType"
                        value={t.key}
                        checked={values.postType === t.key}
                        onChange={set('postType')}
                        className="sr-only"
                      />
                      <span className="posttype__label">{t.label}</span>
                    </label>
                  ))}
                </div>
                {errors.postType ? (
                  <p className="field-error">{errors.postType}</p>
                ) : (
                  <p className="m-0 mt-2" style={{ fontSize: '0.95rem' }}>
                    {postTypes.find((t) => t.key === values.postType)?.prompt ||
                      'It all lands on the wall either way. This just helps people find it.'}
                  </p>
                )}
              </fieldset>

              <div className="mt-6">
                <label className="field-label" htmlFor="f-msg">
                  What do you want to say?
                </label>
                <textarea
                  id="f-msg"
                  className="field"
                  rows={7}
                  value={values.message}
                  onChange={set('message')}
                  placeholder="Say it the way you would say it to his face."
                  aria-invalid={errors.message ? 'true' : undefined}
                  aria-describedby="e-msg-count"
                />
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                  {errors.message ? (
                    <p className="field-error m-0">{errors.message}</p>
                  ) : (
                    <span />
                  )}
                  <p
                    className="m-0"
                    id="e-msg-count"
                    style={{ fontSize: '0.95rem', color: 'var(--punk-ink)' }}
                  >
                    {values.message.trim().length} of {limits.messageMax}
                  </p>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="f-file">
                    Add a photo <span style={{ opacity: 0.6 }}>(optional)</span>
                  </label>
                  <input
                    id="f-file"
                    ref={fileRef}
                    type="file"
                    className="field"
                    accept={limits.allowedImageTypes.join(',')}
                    onChange={async (e) => {
                      const raw = e.target.files?.[0] || null;
                      setErrors((p) => ({ ...p, file: undefined }));
                      if (!raw) {
                        setFile(null);
                        return;
                      }
                      setPreparing(true);
                      try {
                        setFile(await downscaleImage(raw));
                      } finally {
                        setPreparing(false);
                      }
                    }}
                    aria-describedby="e-file-help"
                  />
                  <p
                    className="m-0 mt-2"
                    id="e-file-help"
                    style={{ fontSize: '0.95rem' }}
                    aria-live="polite"
                  >
                    {preparing
                      ? 'Getting that photo ready.'
                      : file
                        ? `Ready to send, ${
                            file.size < 1048576
                              ? `${Math.max(1, Math.round(file.size / 1024))}KB`
                              : `${(file.size / 1048576).toFixed(1)}MB`
                          }.`
                        : 'One image. Big ones are fine, we shrink them for you.'}
                  </p>
                  {errors.file ? <p className="field-error">{errors.file}</p> : null}
                </div>

                <div>
                  <label className="field-label" htmlFor="f-video">
                    Or paste a video link <span style={{ opacity: 0.6 }}>(optional)</span>
                  </label>
                  <input
                    id="f-video"
                    type="url"
                    className="field"
                    value={values.videoUrl}
                    onChange={set('videoUrl')}
                    placeholder="https://"
                    aria-invalid={errors.videoUrl ? 'true' : undefined}
                    aria-describedby={errors.videoUrl ? 'e-video' : undefined}
                  />
                  {errors.videoUrl ? (
                    <p className="field-error" id="e-video">
                      {errors.videoUrl}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Honeypot. Bots fill it, people never see it. */}
              <div className="honeypot" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                  id="website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={values.website}
                  onChange={set('website')}
                />
              </div>

              {state === 'error' && serverError ? (
                <p
                  className="mt-7 mb-0"
                  role="alert"
                  style={{ color: 'var(--punk-red-dk)', fontWeight: 600 }}
                >
                  {serverError}
                </p>
              ) : null}

              <div className="mt-9 flex flex-wrap items-center gap-5">
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={state === 'sending' || preparing}
                >
                  {state === 'sending'
                    ? 'Pinning it up'
                    : preparing
                      ? 'One second'
                      : 'Pin it to the wall'}
                </button>
                {demo ? (
                  <p className="m-0" style={{ fontSize: '0.95rem' }}>
                    Demo data: this validates and shows the success state, and
                    saves nothing.
                  </p>
                ) : null}
              </div>
            </form>
          </TornScrap>
        )}
      </div>
    </section>
  );
}
