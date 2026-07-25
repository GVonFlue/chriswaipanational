/**
 * Fires the Google Apps Script webhook that logs the row to the spreadsheet and
 * sends the notification email.
 *
 * The recipient list travels in the payload rather than living as a constant in
 * the script, because Chris is not on it yet. Flipping the REVEAL switch in the
 * admin panel is what adds his address, and that has to work without editing
 * and redeploying the Apps Script.
 *
 * This never throws. A webhook failure is logged and swallowed: a contributor
 * who wrote something kind should never see an error because a spreadsheet was
 * unreachable.
 */
export async function fireWebhook(record) {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!url) {
    console.warn('[notify] GOOGLE_SHEETS_WEBHOOK_URL is not set, skipping');
    return { ok: false, skipped: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(record),
    });
    if (!res.ok) {
      console.error('[notify] webhook returned', res.status);
      return { ok: false, status: res.status };
    }
    return { ok: true };
  } catch (err) {
    console.error('[notify] webhook failed', err);
    return { ok: false, error: String(err) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Builds the payload the Apps Script expects. Column order here must match the
 * header order in APPS_SCRIPT.gs.
 */
export function buildWebhookPayload({ row, settings, adminUrl, mediaUrl }) {
  const recipients = Array.isArray(settings?.notify_emails)
    ? settings.notify_emails.slice()
    : [];

  const overCap =
    Number(settings?.instant_sent || 0) >= Number(settings?.instant_cap || 25);
  const mode = settings?.notify_mode === 'digest' || overCap ? 'digest' : 'instant';

  return {
    mode,
    recipients,
    admin_url: adminUrl,
    submission: {
      submission_id: row.id,
      submitted_at: row.created_at,
      name: row.name,
      email: row.email,
      relationship: row.relationship || '',
      type: row.type,
      message: row.message || '',
      media_url: mediaUrl || '',
      ai_verdict: row.ai_verdict || '',
      ai_reason: row.ai_reason || '',
      status: row.status,
      published_at: row.published_at || '',
      moderated_by: row.moderated_by || '',
      notes: row.admin_note || '',
    },
  };
}
