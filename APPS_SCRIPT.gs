/**
 * chriswaipanational.com — spreadsheet logging and email notifications
 *
 * This is the complete script. Select all, paste into a new Apps Script project
 * bound to the tribute spreadsheet, then deploy it as a web app. GO-LIVE.md has
 * the exact clicks.
 *
 * It does two jobs:
 *   1. Appends every submission to the sheet as a row.
 *   2. Emails the notify list, either immediately or in a daily digest.
 *
 * Chris is not on the notify list. The recipient list arrives inside the payload
 * from /api/submit and is never hardcoded here, because flipping the REVEAL
 * switch in the admin panel has to be able to add his address without anyone
 * editing and redeploying this script.
 */

/* ------------------------------------------------------------------ config -- */

var SHEET_ID = '1_mEyZ9B6s-YC6t993czIBuXdWB-kJXe-Rm6qIgGb1KQ';
var SHEET_NAME = 'Submissions';

var HEADERS = [
  'submission_id',
  'submitted_at',
  'name',
  'email',
  'relationship',
  'type',
  'message',
  'media_url',
  'ai_verdict',
  'ai_reason',
  'status',
  'published_at',
  'moderated_by',
  'notes'
];

/* -------------------------------------------------------------- the webhook -- */

/**
 * Receives the POST from /api/submit.
 *
 * Always returns 200 with a JSON body. A failure here must never fail a
 * contributor's submission, so anything that goes wrong is recorded in the
 * response and in the Apps Script log rather than thrown back at the site.
 */
function doPost(e) {
  var result = { ok: false };

  try {
    var payload = JSON.parse(e.postData.contents);
    var sub = payload.submission || {};

    appendRow_(sub);
    result.logged = true;

    var recipients = (payload.recipients || []).filter(function (r) {
      return r && r.indexOf('@') > -1;
    });

    // Remember the list every time, so the digest keeps working after the reveal
    // adds Chris without anyone touching this script.
    rememberRecipients_(recipients);

    if (payload.mode === 'instant' && recipients.length) {
      sendInstant_(sub, recipients, payload.admin_url || '');
      result.emailed = recipients.length;
    } else {
      // Digest mode: the row is already in the sheet and sendDigest() will pick
      // it up on the next 8am run. Nothing to send now.
      result.emailed = 0;
      result.queuedForDigest = true;
    }

    result.ok = true;
  } catch (err) {
    Logger.log('doPost failed: ' + err);
    result.error = String(err);
  }

  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/** A GET returns a heartbeat, which makes the deployment easy to test in a browser. */
function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'chriswaipanational webhook' })
  ).setMimeType(ContentService.MimeType.JSON);
}

/* ----------------------------------------------------------------- the sheet -- */

function sheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);

  // Write the header row if the sheet is empty, so a fresh spreadsheet works
  // without anyone setting it up by hand.
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

function appendRow_(sub) {
  var sh = sheet_();
  var row = HEADERS.map(function (key) {
    var v = sub[key];
    return v === null || v === undefined ? '' : String(v);
  });
  sh.appendRow(row);
}

/* ----------------------------------------------------------------- the email -- */

function sendInstant_(sub, recipients, adminUrl) {
  var subject = 'New tribute for Chris from ' + (sub.name || 'someone');

  var lines = [
    'Name: ' + (sub.name || ''),
    'Email: ' + (sub.email || ''),
    'How they know him: ' + (sub.relationship || ''),
    '',
    'Message:',
    sub.message || '(no message)',
    ''
  ];

  if (sub.media_url) lines.push('Photo: ' + sub.media_url, '');
  if (sub.video_url) lines.push('Video link: ' + sub.video_url, '');

  lines.push('AI verdict: ' + (sub.ai_verdict || 'none'));
  if (sub.ai_reason) lines.push('AI reason: ' + sub.ai_reason);
  lines.push('Status: ' + (sub.status || ''));
  lines.push('');
  if (adminUrl) lines.push('Admin panel: ' + adminUrl);

  MailApp.sendEmail({
    to: recipients.join(','),
    subject: subject,
    body: lines.join('\n')
  });
}

/* ---------------------------------------------------------------- the digest -- */

/**
 * Emails a summary of everything received in the previous 24 hours.
 *
 * Runs on a time-based trigger once daily at 8am Central. Run
 * installDigestTrigger() once to create it.
 *
 * The digest reads its recipients from the most recent row's own history rather
 * than a constant, so it stays correct after the reveal. If no submission has
 * arrived yet it has nobody to write to and simply does nothing.
 */
function sendDigest() {
  try {
    var sh = sheet_();
    var last = sh.getLastRow();
    if (last < 2) return;

    var values = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
    var cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

    var recent = values.filter(function (r) {
      var when = new Date(r[1]);
      return !isNaN(when.getTime()) && when >= cutoff;
    });

    if (!recent.length) return;

    var recipients = digestRecipients_();
    if (!recipients.length) {
      Logger.log('sendDigest: no recipients configured, skipping');
      return;
    }

    var body = [
      recent.length + ' new ' + (recent.length === 1 ? 'tribute' : 'tributes') +
        ' in the last 24 hours.',
      ''
    ];

    recent.forEach(function (r, i) {
      body.push(
        i + 1 + '. ' + r[2] + ' (' + r[4] + ') — ' + r[10],
        (r[6] || '').toString().slice(0, 400),
        r[8] ? 'AI: ' + r[8] + (r[9] ? ' — ' + r[9] : '') : '',
        ''
      );
    });

    var held = recent.filter(function (r) {
      return r[10] === 'pending';
    }).length;
    if (held) body.push(held + ' of these are waiting for you in the admin panel.');

    MailApp.sendEmail({
      to: recipients.join(','),
      subject:
        'Chris tribute digest — ' +
        recent.length +
        ' new ' +
        (recent.length === 1 ? 'story' : 'stories'),
      body: body.join('\n')
    });
  } catch (err) {
    Logger.log('sendDigest failed: ' + err);
  }
}

/**
 * Recipients for the digest.
 *
 * Every instant send stores the list it used in script properties, so after the
 * reveal the digest automatically picks up Chris's address without anyone editing
 * this file. Falls back to the script owner if nothing has been stored yet.
 */
function digestRecipients_() {
  var stored = PropertiesService.getScriptProperties().getProperty('recipients');
  if (stored) {
    try {
      var list = JSON.parse(stored);
      if (list && list.length) return list;
    } catch (err) {
      Logger.log('digestRecipients_: stored list unreadable: ' + err);
    }
  }
  var owner = Session.getEffectiveUser().getEmail();
  return owner ? [owner] : [];
}

/** Remembers the current recipient list for the digest to use later. */
function rememberRecipients_(recipients) {
  if (!recipients || !recipients.length) return;
  PropertiesService.getScriptProperties().setProperty(
    'recipients',
    JSON.stringify(recipients)
  );
}

/* ------------------------------------------------------------------ triggers -- */

/**
 * Creates the daily digest trigger. Run this once from the Apps Script editor.
 * Safe to run again: it removes an existing digest trigger first, so you never
 * end up with two.
 */
function installDigestTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendDigest') ScriptApp.deleteTrigger(t);
  });

  ScriptApp.newTrigger('sendDigest')
    .timeBased()
    .atHour(8)
    .everyDays(1)
    .inTimezone('America/Chicago')
    .create();

  Logger.log('Digest trigger installed for 8am America/Chicago.');
}

/** Sends a test email to the owner so you can confirm delivery works. */
function testEmail() {
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: 'chriswaipanational webhook test',
    body: 'If you are reading this, the Apps Script can send mail.'
  });
}
