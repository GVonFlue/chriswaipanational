'use client';

import { useState } from 'react';

import TapeLabel from '@/components/shared/TapeLabel';

/**
 * SETTINGS. Hero copy, the About paragraph, the birthday date, the notify list,
 * email volume mode, your own password, and the reveal switch.
 *
 * The reveal switch is the one control here with consequences outside this page,
 * so it takes a confirmation that says plainly what it does rather than a vague
 * "are you sure".
 */

function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

/**
 * Reordering the Top Six. Rank is the entire joke of a top friends list, so it
 * has to be changeable without unpicking and repicking everyone.
 */
function TopSixOrder({ ids, rows, onSave, busy }) {
  const byId = new Map((rows || []).map((r) => [r.id, r]));
  const picked = ids.map((id) => byId.get(id) || { id, name: '(not published)' });

  const move = (i, delta) => {
    const next = ids.slice();
    const j = i + delta;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onSave({ top_six: next });
  };

  return (
    <section className="admin-card">
      <TapeLabel className="mb-5">The Top Six</TapeLabel>

      {!ids.length ? (
        <p className="m-0">
          Nobody picked yet. Open <strong>The Wall</strong> and use{' '}
          <strong>Add to Top Six</strong> on up to six stories. The section stays
          hidden on the public page until at least one is chosen.
        </p>
      ) : (
        <>
          <ol className="m-0 mb-4" style={{ paddingLeft: '1.2rem' }}>
            {picked.map((r, i) => (
              <li key={r.id} className="mb-2">
                <span className="flex flex-wrap items-center gap-3">
                  <strong>{r.name}</strong>
                  <button
                    type="button"
                    className="btn btn--paper"
                    disabled={busy || i === 0}
                    onClick={() => move(i, -1)}
                    aria-label={`Move ${r.name} up`}
                  >
                    Up
                  </button>
                  <button
                    type="button"
                    className="btn btn--paper"
                    disabled={busy || i === ids.length - 1}
                    onClick={() => move(i, 1)}
                    aria-label={`Move ${r.name} down`}
                  >
                    Down
                  </button>
                  <button
                    type="button"
                    className="btn btn--paper"
                    disabled={busy}
                    onClick={() => onSave({ top_six: ids.filter((x) => x !== r.id) })}
                    aria-label={`Remove ${r.name} from the Top Six`}
                  >
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ol>
          <p className="m-0" style={{ fontSize: '0.95rem' }}>
            {ids.length} of 6 picked. Number one shows first.
          </p>
        </>
      )}
    </section>
  );
}


/**
 * Changing your own password.
 *
 * Deliberately asks for the current one. Supabase does not require it — the
 * session is enough — but two people share one password here to start with, and
 * an unlocked phone left on a desk should not be enough to lock the owner out of
 * her own site.
 *
 * The show/hide toggle matches the sign-in screen. Long passwords typed on a
 * phone keyboard are where typos live, and a confirm field alone does not help
 * if you make the same typo twice.
 */
function PasswordCard({ onChangePassword, accountEmail }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [state, setState] = useState('idle'); // idle | saving | done
  const [error, setError] = useState('');

  const MIN = 10;

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (!current) return setError('Enter your current password.');
    if (next.length < MIN) return setError(`Make the new one at least ${MIN} characters.`);
    if (next === current) return setError('That is the password you already have.');
    if (next !== confirm) return setError('The two new passwords do not match.');

    setState('saving');
    const res = await onChangePassword(current, next);
    if (res?.error) {
      setError(res.error);
      setState('idle');
      return;
    }
    setCurrent('');
    setNext('');
    setConfirm('');
    setShow(false);
    setState('done');
  };

  return (
    <section className="admin-card">
      <TapeLabel className="mb-5">Your password</TapeLabel>

      <p className="mb-5" style={{ fontSize: '0.95rem' }}>
        Changes the password for{' '}
        <strong>{accountEmail || 'the account you are signed in as'}</strong> only.
        Nobody else&rsquo;s sign-in is affected.
      </p>

      {state === 'done' ? (
        <p className="m-0" style={{ fontWeight: 600 }}>
          Password changed. Use the new one next time you sign in.
        </p>
      ) : (
        <form onSubmit={submit}>
          <label className="field-label" htmlFor="pw-current">
            Current password
          </label>
          <input
            id="pw-current"
            className="field mb-4"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />

          <div className="flex items-baseline justify-between gap-3">
            <label className="field-label" htmlFor="pw-new">
              New password
            </label>
            <button
              type="button"
              className="tap-44 border-0 bg-transparent underline"
              style={{ cursor: 'inherit', fontSize: '0.95rem' }}
              onClick={() => setShow((v) => !v)}
            >
              {show ? 'Hide' : 'Show'}
            </button>
          </div>
          <input
            id="pw-new"
            className="field mb-4"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />

          <label className="field-label" htmlFor="pw-confirm">
            New password again
          </label>
          <input
            id="pw-confirm"
            className="field mb-4"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />

          {error ? (
            <p className="field-error mb-4" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            className="btn btn--primary"
            disabled={state === 'saving'}
          >
            {state === 'saving' ? 'Changing' : 'Change my password'}
          </button>
        </form>
      )}
    </section>
  );
}

export default function Settings({
  settings,
  onSave,
  onExport,
  onDownloadPhotos,
  onChangePassword,
  accountEmail = '',
  busy,
  moderationOn,
  topSix = [],
  allRows = [],
}) {
  const [form, setForm] = useState({
    hero_headline: settings?.hero_headline || '',
    hero_subline: settings?.hero_subline || '',
    about_body: settings?.about_body || '',
    birthday_local: toLocalInput(settings?.birthday_at),
    notify_emails: (settings?.notify_emails || []).join('\n'),
    notify_mode: settings?.notify_mode || 'instant',
    instant_cap: settings?.instant_cap ?? 25,
  });
  const [revealAsking, setRevealAsking] = useState(false);
  const [chrisEmail, setChrisEmail] = useState('');

  const set = (k) => (e) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const save = () => {
    const emails = form.notify_emails
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      hero_headline: form.hero_headline,
      hero_subline: form.hero_subline,
      about_body: form.about_body,
      birthday_at: form.birthday_local
        ? new Date(form.birthday_local).toISOString()
        : settings?.birthday_at,
      notify_emails: emails,
      notify_mode: form.notify_mode,
      instant_cap: Number(form.instant_cap) || 25,
    });
  };

  const revealed = Boolean(settings?.revealed);
  const sent = Number(settings?.instant_sent || 0);
  const cap = Number(settings?.instant_cap || 25);

  return (
    <div className="grid grid-cols-1 gap-6">
      {!moderationOn ? (
        <p className="admin-banner m-0" role="status">
          AI moderation is off. Everything is being held for manual review.
        </p>
      ) : null}

      <section className="admin-card">
        <TapeLabel className="mb-5">Page copy</TapeLabel>

        <div className="mb-5">
          <label className="field-label" htmlFor="s-head">
            Hero headline
          </label>
          <input id="s-head" className="field" value={form.hero_headline} onChange={set('hero_headline')} />
        </div>

        <div className="mb-5">
          <label className="field-label" htmlFor="s-sub">
            Hero subline
          </label>
          <input id="s-sub" className="field" value={form.hero_subline} onChange={set('hero_subline')} />
        </div>

        <div>
          <label className="field-label" htmlFor="s-about">
            About Chris
          </label>
          <textarea id="s-about" className="field" rows={7} value={form.about_body} onChange={set('about_body')} />
        </div>
      </section>

      <TopSixOrder ids={topSix} rows={allRows} onSave={onSave} busy={busy} />

      <section className="admin-card">
        <TapeLabel className="mb-5">The date</TapeLabel>
        <label className="field-label" htmlFor="s-date">
          Birthday, in your local time
        </label>
        <input
          id="s-date"
          type="datetime-local"
          className="field"
          value={form.birthday_local}
          onChange={set('birthday_local')}
        />
        <p className="m-0 mt-2" style={{ fontSize: '0.95rem' }}>
          The countdown on the public page reads this, so changing it here changes
          the page. Currently {settings?.birthday_at || 'not set'}.
        </p>
      </section>

      <section className="admin-card">
        <TapeLabel className="mb-5">Notifications</TapeLabel>

        <label className="field-label" htmlFor="s-emails">
          Who gets emailed, one per line
        </label>
        <textarea
          id="s-emails"
          className="field"
          rows={4}
          value={form.notify_emails}
          onChange={set('notify_emails')}
        />
        <p className="m-0 mt-2 mb-5" style={{ fontSize: '0.95rem' }}>
          Chris is not on this list. The reveal switch below is what adds him.
        </p>

        <div className="mb-5">
          <span className="field-label">Volume</span>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="mode"
                value="instant"
                checked={form.notify_mode === 'instant'}
                onChange={set('notify_mode')}
              />
              Instant, one email each
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="mode"
                value="digest"
                checked={form.notify_mode === 'digest'}
                onChange={set('notify_mode')}
              />
              Daily digest at 8am Central
            </label>
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="s-cap">
            Switch to digest automatically after this many
          </label>
          <input
            id="s-cap"
            type="number"
            min="1"
            className="field"
            style={{ maxWidth: '10rem' }}
            value={form.instant_cap}
            onChange={set('instant_cap')}
          />
          <p className="m-0 mt-2" style={{ fontSize: '0.95rem' }}>
            {sent} of {cap} instant emails sent so far.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap gap-4">
        <button type="button" className="btn btn--primary" onClick={save} disabled={busy}>
          {busy ? 'Saving' : 'Save settings'}
        </button>
        <button type="button" className="btn btn--paper" onClick={onExport} disabled={busy}>
          Export all as CSV
        </button>
        <button
          type="button"
          className="btn btn--paper"
          onClick={onDownloadPhotos}
          disabled={busy}
        >
          Save all photos
        </button>
      </div>
      <p className="m-0" style={{ fontSize: '0.95rem' }}>
        Saves every published photo at full resolution, named by date and sender.
        Your browser may ask once whether this site can download several files.
      </p>

      <PasswordCard onChangePassword={onChangePassword} accountEmail={accountEmail} />

      <section className="admin-card">
        <TapeLabel className="mb-5">Reveal</TapeLabel>

        {revealed ? (
          <p className="m-0" style={{ fontWeight: 600 }}>
            The site is revealed. It is indexable and Chris is on the notify list.
          </p>
        ) : !revealAsking ? (
          <>
            <p className="m-0 mb-5">
              Right now the page is hidden from search engines and Chris gets no
              email. Flipping this switch changes both at once.
            </p>
            <button type="button" className="btn btn--primary" onClick={() => setRevealAsking(true)}>
              Reveal the site
            </button>
          </>
        ) : (
          <>
            <p className="m-0 mb-4" style={{ fontWeight: 600 }}>
              This does three things and cannot be quietly undone:
            </p>
            <ul className="mb-5" style={{ paddingLeft: '1.2rem' }}>
              <li>Removes the noindex tag, so search engines may list the page.</li>
              <li>Turns robots.txt from disallow-all into allow.</li>
              <li>Adds Chris to the notify list, so he gets every new tribute email.</li>
            </ul>
            <div className="mb-5">
              <label className="field-label" htmlFor="s-chris">
                Chris&rsquo;s email address
              </label>
              <input
                id="s-chris"
                type="email"
                className="field"
                value={chrisEmail}
                onChange={(e) => setChrisEmail(e.target.value)}
                placeholder="chris@example.com"
              />
            </div>
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                className="btn btn--primary"
                disabled={busy || !chrisEmail.includes('@')}
                onClick={() => {
                  const emails = form.notify_emails
                    .split(/[\n,]/)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (!emails.includes(chrisEmail.trim())) emails.push(chrisEmail.trim());
                  setForm((prev) => ({ ...prev, notify_emails: emails.join('\n') }));
                  onSave({ revealed: true, notify_emails: emails });
                  setRevealAsking(false);
                }}
              >
                Yes, reveal it
              </button>
              <button type="button" className="btn btn--paper" onClick={() => setRevealAsking(false)}>
                Not yet
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
