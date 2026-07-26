import { limits, postTypes, site } from '@/config/site.config';
import { moderateSubmission } from '@/lib/moderate';
import { buildWebhookPayload, fireWebhook } from '@/lib/notify';
import { checkRateLimit, hashIp, RATE_LIMIT_MESSAGE } from '@/lib/rateLimit';
import { isLive, serviceClient, STORAGE_BUCKET } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function mediaTypeFor(key) {
  const ext = (key.split('.').pop() || '').toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'heic' || ext === 'heif') return 'image/heic';
  return 'image/jpeg';
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'Bad request.' }, { status: 400 });
  }

  /* 1. Honeypot. A filled `website` field means a bot. Return a plausible
        success so it learns nothing, and write nothing at all. */
  if (String(body?.website || '').trim() !== '') {
    return Response.json({ ok: true, held: false });
  }

  const name = String(body?.name || '').trim().slice(0, 120);
  const email = String(body?.email || '').trim().slice(0, 200);
  const relationship = String(body?.relationship || '').trim().slice(0, 240);
  const message = String(body?.message || '').trim();
  const videoUrl = String(body?.videoUrl || '').trim().slice(0, 600);
  const mediaKey = String(body?.mediaKey || '').trim();

  // Unknown or missing values fall back to 'story' rather than rejecting the
  // submission. Somebody's memory of him is not worth losing over a bad enum.
  const requestedType = String(body?.postType || '').trim();
  const postType = postTypes.some((t) => t.key === requestedType)
    ? requestedType
    : 'story';

  /* 2. Validate every field. */
  if (!name) return Response.json({ ok: false, error: 'A name is required.' }, { status: 400 });
  if (!email || !EMAIL_RE.test(email))
    return Response.json({ ok: false, error: 'A valid email is required.' }, { status: 400 });
  if (!relationship)
    return Response.json(
      { ok: false, error: 'Tell us how you know Chris.' },
      { status: 400 }
    );

  const type = mediaKey ? 'photo' : videoUrl ? 'video_link' : 'message';

  if (message.length < limits.messageMin || message.length > limits.messageMax) {
    return Response.json(
      {
        ok: false,
        error: `Your message needs to be between ${limits.messageMin} and ${limits.messageMax} characters.`,
      },
      { status: 400 }
    );
  }

  if (videoUrl) {
    try {
      const u = new URL(videoUrl);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error();
    } catch {
      return Response.json({ ok: false, error: 'That link is not valid.' }, { status: 400 });
    }
  }

  if (mediaKey && !mediaKey.startsWith('pending/')) {
    return Response.json({ ok: false, error: 'That upload is not valid.' }, { status: 400 });
  }

  if (!isLive()) {
    // Demo mode. The client already short-circuits before calling this, but if
    // anything reaches here it must not pretend to have saved something.
    return Response.json(
      { ok: false, error: 'This site is running on demo data and cannot save yet.' },
      { status: 503 }
    );
  }

  const sb = serviceClient();
  if (!sb) {
    return Response.json({ ok: false, error: 'Not configured.' }, { status: 503 });
  }

  /* 3. Rate limit: 5 per IP hash per rolling hour. */
  const ipHash = hashIp(request);
  const rate = await checkRateLimit(sb, ipHash);
  if (!rate.allowed) {
    return Response.json({ ok: false, error: RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  /* 4. Insert pending. Nothing is ever inserted as published: the row exists
        before moderation runs, so a crash mid-moderation loses nothing. */
  const { data: row, error: insertErr } = await sb
    .from('submissions')
    .insert({
      name,
      email,
      relationship,
      type,
      post_type: postType,
      message,
      media_path: mediaKey || null,
      video_url: videoUrl || null,
      status: 'pending',
      ip_hash: ipHash,
    })
    .select()
    .single();

  if (insertErr || !row) {
    console.error('[submit] insert failed', insertErr?.message);
    return Response.json(
      { ok: false, error: 'We could not save that. Try once more.' },
      { status: 500 }
    );
  }

  /* 5. Moderate. The image goes in the same call as the text so one judgment
        covers both. */
  let imageBase64 = null;
  let photoUnexamined = false;

  if (mediaKey) {
    try {
      const { data: blob, error: dlErr } = await sb.storage
        .from(STORAGE_BUCKET)
        .download(mediaKey);
      if (dlErr) throw dlErr;
      const buf = Buffer.from(await blob.arrayBuffer());

      if (buf.byteLength <= limits.moderationImageMaxBytes) {
        imageBase64 = buf.toString('base64');
      } else {
        /* Over what the moderation API will accept as a base64 image. The
           browser downscales before upload so this is rare, but when it happens
           the text is still moderated and the photo goes to a human. Publishing
           a picture nobody and nothing has looked at, onto a public page with
           his name on it, is not a failure mode worth accepting. */
        photoUnexamined = true;
        console.warn(
          `[submit] photo ${buf.byteLength} bytes exceeds the moderation limit, holding for review`
        );
      }
    } catch (err) {
      // Could not read it back at all. Same conclusion: a human looks at it.
      photoUnexamined = true;
      console.error('[submit] could not read upload for moderation', err);
    }
  }

  const verdict = await moderateSubmission({
    name,
    relationship,
    message,
    videoUrl,
    imageBase64,
    imageMediaType: mediaKey ? mediaTypeFor(mediaKey) : undefined,
  });

  const clean = verdict.verdict === 'clean' && verdict.available && !photoUnexamined;

  const patch = {
    ai_verdict: photoUnexamined ? 'flag' : verdict.verdict,
    ai_reason: photoUnexamined
      ? 'The photo was too large to check automatically, so it needs a human look. The message itself: ' +
        (verdict.reason || 'nothing objectionable found.')
      : verdict.reason || null,
    ai_themes: verdict.themes || [],
    ai_raw: verdict.raw || null,
  };

  let finalMediaPath = mediaKey || null;

  if (clean) {
    /* 6. Clean: publish, and move the photo out of pending/ into approved/. */
    if (mediaKey) {
      const approvedKey = mediaKey.replace(/^pending\//, 'approved/');
      const { error: copyErr } = await sb.storage
        .from(STORAGE_BUCKET)
        .copy(mediaKey, approvedKey);
      if (copyErr) {
        console.error('[submit] media copy failed, leaving it in pending', copyErr.message);
      } else {
        finalMediaPath = approvedKey;
        const { error: rmErr } = await sb.storage
          .from(STORAGE_BUCKET)
          .remove([mediaKey]);
        if (rmErr) console.error('[submit] pending cleanup failed', rmErr.message);
      }
    }
    patch.status = 'published';
    patch.published_at = new Date().toISOString();
    patch.moderated_by = 'ai';
    patch.media_path = finalMediaPath;
  } else {
    /* 7. Flagged, or moderation was unavailable. Leave it pending. A moderation
          outage must never auto-publish. */
    patch.status = 'pending';
  }

  const { data: updated, error: updErr } = await sb
    .from('submissions')
    .update(patch)
    .eq('id', row.id)
    .select()
    .single();

  if (updErr) {
    console.error('[submit] verdict write failed', updErr.message);
  }

  const finalRow = updated || { ...row, ...patch };

  /* 8. Fire the webhook either way. A webhook failure must never fail the
        submission: wrap it, log it, move on. */
  try {
    const { data: settings } = await sb
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    let mediaUrl = '';
    if (finalRow.media_path) {
      const { data: signed } = await sb.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(finalRow.media_path, 60 * 60 * 24 * 7);
      mediaUrl = signed?.signedUrl || '';
    }

    const payload = buildWebhookPayload({
      row: finalRow,
      settings,
      adminUrl: `${process.env.NEXT_PUBLIC_SITE_URL || site.url}/admin`,
      mediaUrl,
    });

    await fireWebhook(payload);

    // Instant email volume control: count sends until the cap, then the Apps
    // Script switches itself to the daily digest.
    if (payload.mode === 'instant' && settings) {
      await sb
        .from('site_settings')
        .update({ instant_sent: Number(settings.instant_sent || 0) + 1 })
        .eq('id', 1);
    }
  } catch (err) {
    console.error('[submit] notification step failed, submission stands', err);
  }

  return Response.json({ ok: true, held: !clean });
}
