import crypto from 'node:crypto';

import { limits } from '@/config/site.config';
import { isLive, serviceClient, STORAGE_BUCKET } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Hands the browser a signed URL so it can PUT a photo straight into Supabase
 * Storage.
 *
 * File bytes deliberately never travel through this route. Vercel caps a
 * serverless request body at 4.5MB and a photo taken on a modern phone routinely
 * exceeds that, so routing bytes through Next.js would fail for exactly the
 * submissions this page exists to collect.
 *
 * The object key is generated here, not accepted from the client, so a caller
 * cannot choose where in the bucket their upload lands.
 */
export async function POST(request) {
  if (!isLive()) {
    return Response.json(
      { error: 'Uploads are off in demo mode.' },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Bad request.' }, { status: 400 });
  }

  const filename = String(body?.filename || '');
  const contentType = String(body?.contentType || '').toLowerCase();

  const m = /\.([a-z0-9]+)$/i.exec(filename);
  const ext = m ? m[1].toLowerCase() : '';

  if (!limits.allowedImageExtensions.includes(ext)) {
    return Response.json(
      { error: 'JPG, PNG, HEIC or WebP, please.' },
      { status: 400 }
    );
  }
  // HEIC from some browsers arrives with an empty or generic content type, so an
  // acceptable extension with a blank type is allowed through; anything that
  // declares a non-image type is not.
  if (contentType && !limits.allowedImageTypes.includes(contentType)) {
    return Response.json(
      { error: 'That does not look like an image.' },
      { status: 400 }
    );
  }

  const sb = serviceClient();
  if (!sb) {
    return Response.json({ error: 'Storage is not configured.' }, { status: 503 });
  }

  const objectKey = `pending/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const { data, error } = await sb.storage
    .from(STORAGE_BUCKET)
    .createSignedUploadUrl(objectKey);

  if (error || !data?.signedUrl) {
    console.error('[upload-url] failed', error?.message);
    return Response.json({ error: 'Could not start that upload.' }, { status: 500 });
  }

  return Response.json({ signedUrl: data.signedUrl, objectKey });
}
