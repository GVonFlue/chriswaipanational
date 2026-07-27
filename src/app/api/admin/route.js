import { isLive, serviceClient, STORAGE_BUCKET } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Every admin write goes through here with the service role key, never from the
 * browser. The caller proves who they are with the Supabase access token from
 * their signed-in session; this route verifies it before touching anything.
 *
 * Actions: list, publish, unpublish, reject, pin, edit, delete, settings, media,
 * export.
 *
 * The action arrives in the POST body as `action`, or as a query parameter on a
 * GET. This started life as a catch-all segment directory named [...action],
 * which is the idiomatic Next.js spelling, but square brackets in a path break
 * GitHub's web uploader and make the repo awkward to edit through the GitHub UI.
 * One route reading one field costs nothing and removes that whole class of
 * problem.
 */

async function requireAdmin(request, sb) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return { error: 'Not signed in.', status: 401 };

  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) return { error: 'Not signed in.', status: 401 };
  return { user: data.user };
}

/**
 * A filename someone can actually find again.
 *
 * Storage keys look like `a3f1c8e2-1751402400.jpg`, which is meaningless once
 * fifty of them are sitting in a Downloads folder. This turns a row into
 * `chris50-2026-07-12-marcus-oyelaran.jpg` — sortable by date, searchable by
 * person, and it keeps the original extension so the file still opens.
 */
function photoFilename(row) {
  const ext = (/\.([a-z0-9]+)$/i.exec(row.media_path || '') || [, 'jpg'])[1].toLowerCase();
  const date = String(row.created_at || '').slice(0, 10) || 'undated';
  const who = String(row.name || 'anonymous')
    .toLowerCase()
    .normalize('NFKD')
    // Drop the combining accents NFKD just split off. Without this, José
    // decomposes to "jose" + a combining mark and the mark becomes its own
    // hyphen — "jose-a-lvarez" rather than "jose-alvarez".
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'anonymous';
  return `chris50-${date}-${who}.${ext}`;
}

/**
 * Signs a batch of storage paths and appends the `download` parameter, which is
 * what makes a browser save the file instead of navigating to it.
 *
 * The batch call takes a single `download` option for the whole set, so the
 * parameter is appended per URL here instead — one round trip, and every file
 * still gets its own name.
 */
async function signForDownload(sb, rows, expiresIn = 3600) {
  const withMedia = rows.filter((r) => r.media_path);
  if (!withMedia.length) return [];

  const { data: signed, error } = await sb.storage
    .from(STORAGE_BUCKET)
    .createSignedUrls(withMedia.map((r) => r.media_path), expiresIn);
  if (error) throw new Error(error.message);

  return withMedia
    .map((r, i) => {
      const base = signed?.[i]?.signedUrl;
      if (!base) return null;
      const filename = photoFilename(r);
      return {
        id: r.id,
        name: r.name,
        filename,
        url: `${base}&download=${encodeURIComponent(filename)}`,
      };
    })
    .filter(Boolean);
}

function csvCell(v) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const EXPORT_COLUMNS = [
  'id',
  'created_at',
  'name',
  'email',
  'relationship',
  'type',
  'message',
  'media_path',
  'video_url',
  'ai_verdict',
  'ai_reason',
  'ai_themes',
  'status',
  'published_at',
  'pinned',
  'moderated_by',
  'admin_note',
];

async function handle(request, bodyAction, body) {
  const action = String(bodyAction || '');

  if (!isLive()) {
    return Response.json(
      { error: 'The admin panel is running on demo data. Nothing here writes.' },
      { status: 503 }
    );
  }

  const sb = serviceClient();
  if (!sb) return Response.json({ error: 'Not configured.' }, { status: 503 });

  const gate = await requireAdmin(request, sb);
  if (gate.error) return Response.json({ error: gate.error }, { status: gate.status });
  const who = gate.user.email || gate.user.id;

  switch (action) {
    case 'list': {
      const tab = String(body.tab || 'queue');
      const status =
        tab === 'wall' ? 'published' : tab === 'rejected' ? 'rejected' : 'pending';

      const { data, error } = await sb
        .from('submissions')
        .select('*')
        .eq('status', status)
        .order('pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) return Response.json({ error: error.message }, { status: 500 });

      // Signed URLs so the moderator can actually see the photo they are judging.
      const withMedia = (data || []).filter((r) => r.media_path);
      let urls = {};
      let downloads = {};
      if (withMedia.length) {
        const { data: signed } = await sb.storage
          .from(STORAGE_BUCKET)
          .createSignedUrls(withMedia.map((r) => r.media_path), 3600);
        withMedia.forEach((r, i) => {
          const base = signed?.[i]?.signedUrl || null;
          urls[r.id] = base;
          // Same signed URL, plus the parameter that makes it save rather than
          // open. Computed here because the row's name and date live here.
          downloads[r.id] = base
            ? `${base}&download=${encodeURIComponent(photoFilename(r))}`
            : null;
        });
      }

      const { data: settings } = await sb
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      return Response.json({
        rows: (data || []).map((r) => ({
          ...r,
          media_url: urls[r.id] || null,
          media_download_url: downloads[r.id] || null,
        })),
        settings,
        moderationOn: Boolean(process.env.ANTHROPIC_API_KEY),
      });
    }

    case 'publish': {
      const id = String(body.id || '');
      const { data: row } = await sb
        .from('submissions')
        .select('media_path')
        .eq('id', id)
        .maybeSingle();

      let mediaPath = row?.media_path || null;
      if (mediaPath && mediaPath.startsWith('pending/')) {
        const approved = mediaPath.replace(/^pending\//, 'approved/');
        const { error: copyErr } = await sb.storage
          .from(STORAGE_BUCKET)
          .copy(mediaPath, approved);
        if (!copyErr) {
          await sb.storage.from(STORAGE_BUCKET).remove([mediaPath]);
          mediaPath = approved;
        } else {
          console.error('[admin] copy on publish failed', copyErr.message);
        }
      }

      const { error } = await sb
        .from('submissions')
        .update({
          status: 'published',
          published_at: new Date().toISOString(),
          moderated_by: who,
          media_path: mediaPath,
        })
        .eq('id', id);

      if (error) return Response.json({ error: error.message }, { status: 500 });
      return Response.json({ ok: true });
    }

    case 'unpublish': {
      const { error } = await sb
        .from('submissions')
        .update({ status: 'pending', published_at: null, moderated_by: who })
        .eq('id', String(body.id || ''));
      if (error) return Response.json({ error: error.message }, { status: 500 });
      return Response.json({ ok: true });
    }

    case 'reject': {
      // A recoverable bin. Nothing is destroyed here.
      const { error } = await sb
        .from('submissions')
        .update({
          status: 'rejected',
          published_at: null,
          moderated_by: who,
          admin_note: body.note ? String(body.note).slice(0, 2000) : undefined,
        })
        .eq('id', String(body.id || ''));
      if (error) return Response.json({ error: error.message }, { status: 500 });
      return Response.json({ ok: true });
    }

    case 'pin': {
      const { error } = await sb
        .from('submissions')
        .update({ pinned: Boolean(body.pinned) })
        .eq('id', String(body.id || ''));
      if (error) return Response.json({ error: error.message }, { status: 500 });
      return Response.json({ ok: true });
    }

    case 'edit': {
      const id = String(body.id || '');

      /* Editing must never lose the words the contributor actually wrote. The
         first edit stashes the original inside ai_raw, so the record of what was
         submitted survives every later change. */
      const { data: row, error: readErr } = await sb
        .from('submissions')
        .select('message, ai_raw, admin_note')
        .eq('id', id)
        .maybeSingle();
      if (readErr || !row)
        return Response.json({ error: 'Could not find that one.' }, { status: 404 });

      const raw = row.ai_raw && typeof row.ai_raw === 'object' ? { ...row.ai_raw } : {};
      if (!raw.original_message) raw.original_message = row.message;
      raw.edit_history = Array.isArray(raw.edit_history) ? raw.edit_history : [];
      raw.edit_history.push({ at: new Date().toISOString(), by: who });

      const patch = { ai_raw: raw, moderated_by: who };
      if (typeof body.message === 'string') patch.message = body.message.slice(0, 4000);
      if (typeof body.note === 'string') patch.admin_note = body.note.slice(0, 2000);

      const { error } = await sb.from('submissions').update(patch).eq('id', id);
      if (error) return Response.json({ error: error.message }, { status: 500 });
      return Response.json({ ok: true });
    }

    case 'delete': {
      // The only destructive action in the panel. The UI requires the moderator
      // to type the contributor's name before this can be called.
      const id = String(body.id || '');
      const { data: row } = await sb
        .from('submissions')
        .select('name, media_path')
        .eq('id', id)
        .maybeSingle();

      if (!row) return Response.json({ error: 'Could not find that one.' }, { status: 404 });
      // Matched case-insensitively, the same way the panel does it.
      if (
        String(body.confirm || '').trim().toLowerCase() !==
        String(row.name).trim().toLowerCase()
      ) {
        return Response.json(
          { error: 'The typed name did not match. Nothing was deleted.' },
          { status: 400 }
        );
      }

      if (row.media_path) {
        await sb.storage.from(STORAGE_BUCKET).remove([row.media_path]);
      }
      const { error } = await sb.from('submissions').delete().eq('id', id);
      if (error) return Response.json({ error: error.message }, { status: 500 });
      return Response.json({ ok: true });
    }

    case 'settings': {
      const allowed = [
        'hero_headline',
        'hero_subline',
        'about_body',
        'birthday_at',
        'notify_emails',
        'notify_mode',
        'instant_cap',
        'instant_sent',
        'revealed',
        'top_six',
      ];
      const patch = { updated_at: new Date().toISOString() };
      for (const k of allowed) {
        if (k in (body.patch || {})) patch[k] = body.patch[k];
      }

      const { error } = await sb.from('site_settings').update(patch).eq('id', 1);
      if (error) return Response.json({ error: error.message }, { status: 500 });

      const { data } = await sb
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      return Response.json({ ok: true, settings: data });
    }

    /**
     * Fresh download links for every photo, signed on demand.
     *
     * Deliberately not reusing the URLs the page already has: those are signed
     * when the list loads and expire in an hour, so a moderator who leaves the
     * tab open over lunch and then hits "save all photos" would get a folder of
     * failed downloads. Signing at the moment of the click is the only version
     * that always works.
     *
     * `status` narrows it — 'published' is the usual case, since nobody wants the
     * rejected ones in with the keepsakes.
     */
    case 'media': {
      const wanted = String(body?.status || '').trim();
      let q = sb
        .from('submissions')
        .select('id, name, created_at, media_path, status')
        .not('media_path', 'is', null)
        .order('created_at', { ascending: true });
      if (wanted) q = q.eq('status', wanted);

      const { data, error } = await q;
      if (error) return Response.json({ error: error.message }, { status: 500 });

      try {
        return Response.json({ photos: await signForDownload(sb, data || []) });
      } catch (e) {
        return Response.json({ error: e.message }, { status: 500 });
      }
    }

    case 'export': {
      const { data, error } = await sb
        .from('submissions')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) return Response.json({ error: error.message }, { status: 500 });

      const lines = [EXPORT_COLUMNS.join(',')];
      for (const r of data || []) {
        lines.push(
          EXPORT_COLUMNS.map((c) =>
            csvCell(Array.isArray(r[c]) ? r[c].join(' ') : r[c])
          ).join(',')
        );
      }

      return new Response(lines.join('\n'), {
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': 'attachment; filename="tributes.csv"',
        },
      });
    }

    default:
      return Response.json({ error: 'Unknown action.' }, { status: 404 });
  }
}

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  return handle(request, body.action, body);
}

export async function GET(request) {
  // Used for the CSV export, which is a download rather than a JSON round trip.
  const action = new URL(request.url).searchParams.get('action');
  return handle(request, action, {});
}
