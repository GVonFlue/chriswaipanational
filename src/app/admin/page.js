'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import Login from '@/components/admin/Login';
import Queue from '@/components/admin/Queue';
import Settings from '@/components/admin/Settings';
import WallAdmin from '@/components/admin/WallAdmin';
import RockHorns from '@/components/shared/RockHorns';
import TapeLabel from '@/components/shared/TapeLabel';
import { browserClient, isLive } from '@/lib/supabase';

/**
 * The admin panel.
 *
 * Same brand language as the public site but calmer: no doodle field behind the
 * text, no custom cursor, no torn edges on things you have to read carefully.
 * The back of the same house, not a different building.
 *
 * In demo mode the whole panel runs against local seed data so every tab is
 * reviewable before Supabase exists. Any email signs in with the password demo.
 */

const TABS = [
  { key: 'queue', label: 'Queue' },
  { key: 'wall', label: 'The Wall' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'settings', label: 'Settings' },
];

const DEMO_PASSWORD = 'demo';

function csvCell(v) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv(rows) {
  const cols = [
    'id',
    'created_at',
    'name',
    'email',
    'relationship',
    'type',
    'message',
    'ai_verdict',
    'ai_reason',
    'status',
    'published_at',
    'pinned',
  ];
  const lines = [cols.join(',')];
  for (const r of rows) lines.push(cols.map((c) => csvCell(r[c])).join(','));
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tributes.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPage() {
  const live = isLive();

  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(live);
  const [loginError, setLoginError] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [tab, setTab] = useState('queue');
  const [rows, setRows] = useState([]);
  const [settings, setSettings] = useState(null);
  const [moderationOn, setModerationOn] = useState(true);
  const [error, setError] = useState('');

  // Demo state lives here so publishing something in the demo actually moves it
  // between tabs, rather than clicking into nothing.
  const [demoRows, setDemoRows] = useState(null);

  const supabase = useMemo(() => (live ? browserClient() : null), [live]);

  useEffect(() => {
    if (!supabase) return undefined;
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data?.session || null);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
    });
    return () => {
      alive = false;
      sub?.subscription?.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (live || demoRows) return;
    let cancelled = false;
    import('@/lib/seed').then((seed) => {
      if (cancelled) return;
      setDemoRows([
        ...seed.demoQueue.map((r) => ({ ...r })),
        ...seed.demoSubmissions.map((r) => ({ ...r })),
      ]);
      setSettings(seed.demoSettings);
      setModerationOn(false);
    });
    return () => {
      cancelled = true;
    };
  }, [live, demoRows]);

  const api = useCallback(
    async (action, body) => {
      const token = session?.access_token;
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action, ...(body || {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'That did not work.');
      return data;
    },
    [session]
  );

  const refresh = useCallback(
    async (which = tab) => {
      if (!live) return;
      if (which === 'settings') which = 'queue';
      try {
        setError('');
        const data = await api('list', { tab: which });
        setRows(data.rows || []);
        setSettings(data.settings || null);
        setModerationOn(Boolean(data.moderationOn));
      } catch (err) {
        setError(err.message);
      }
    },
    [api, live, tab]
  );

  useEffect(() => {
    if (live && session) refresh(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, session, tab]);

  const signIn = async (email, password) => {
    setLoginError('');
    setBusy(true);
    try {
      if (!live) {
        if (password !== DEMO_PASSWORD) {
          setLoginError('In demo mode the password is: demo');
          return;
        }
        setSession({ user: { email: email || 'demo@example.com' }, demo: true });
        return;
      }
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) {
        /* A wrong password and an unconfirmed account are completely different
           problems with completely different fixes, and collapsing both into
           "did not match" sends whoever is setting this up hunting for a typo
           that does not exist. Two people use this panel, behind a path nothing
           links to, so being specific costs nothing worth having. */
        const m = (err.message || '').toLowerCase();
        if (m.includes('not confirmed')) {
          setLoginError(
            'That account exists, but its email address has never been confirmed, so Supabase will not sign it in. Open Authentication, then Users, and confirm it there.'
          );
        } else if (m.includes('invalid login') || m.includes('invalid credentials')) {
          setLoginError('That email and password did not match.');
        } else {
          setLoginError(err.message || 'That did not work.');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  /**
   * Changes the password of whoever is signed in.
   *
   * The current password is checked first, by signing in with it, even though
   * Supabase does not require that. Without the check, anyone who picks up an
   * unlocked phone that is still signed in could set a new password and lock the
   * owner out of her own site. Two people share one password on this panel to
   * begin with, so that is not a hypothetical.
   *
   * Only the signed-in account changes. Ashley changing hers does nothing to
   * Chris's, which is the point — one shared password is the thing being undone.
   */
  const changePassword = async (currentPassword, newPassword) => {
    if (!live) {
      return { error: 'Demo mode has no real account to change.' };
    }
    const email = session?.user?.email;
    if (!email) return { error: 'You are not signed in.' };

    const { error: checkErr } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (checkErr) {
      return { error: 'That is not your current password.' };
    }

    const { error: setErr } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (setErr) {
      // Supabase owns the password rules — length, strength, how recently you
      // signed in — and its message says which one you tripped. Passing it
      // through beats guessing at a friendlier wording that might be wrong.
      return { error: setErr.message || 'That did not work.' };
    }
    return { ok: true };
  };

  const signOut = async () => {
    if (live && supabase) await supabase.auth.signOut();
    setSession(null);
  };

  /* Demo actions mutate local state so every button in the panel does something
     visible. Live actions go through the API with the service role key. */
  const onAction = async (action, body) => {
    setBusyId(body.id || null);
    setError('');
    try {
      /* The Top Six is an ordered array on site_settings rather than a flag on
         each row, so adding and removing is a settings write, not a row write.
         Doing the arithmetic here keeps the API surface to one settings action. */
      if (action === 'topsix') {
        const current = settings?.top_six || [];
        const next = body.add
          ? current.includes(body.id)
            ? current
            : [...current, body.id].slice(0, 6)
          : current.filter((x) => x !== body.id);
        await onSaveSettings({ top_six: next });
        return;
      }

      if (!live) {
        setDemoRows((prev) =>
          (prev || [])
            .map((r) => {
              if (r.id !== body.id) return r;
              if (action === 'publish')
                return {
                  ...r,
                  status: 'published',
                  published_at: new Date().toISOString(),
                };
              if (action === 'unpublish')
                return { ...r, status: 'pending', published_at: null };
              if (action === 'reject')
                return { ...r, status: 'rejected', admin_note: body.note ?? r.admin_note };
              if (action === 'pin') return { ...r, pinned: Boolean(body.pinned) };
              if (action === 'edit')
                return {
                  ...r,
                  message: body.message ?? r.message,
                  admin_note: body.note ?? r.admin_note,
                };
              return r;
            })
            .filter((r) => !(action === 'delete' && r.id === body.id))
        );
        return;
      }
      await api(action, body);
      await refresh(tab);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const onSaveSettings = async (patch) => {
    setBusy(true);
    setError('');
    try {
      if (!live) {
        setSettings((prev) => ({ ...prev, ...patch }));
        return;
      }
      const data = await api('settings', { patch });
      setSettings(data.settings || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  /**
   * Saves every published photo, one after another.
   *
   * Links are signed at the moment of the click rather than reused from the list
   * load, which expires after an hour — otherwise leaving the tab open would turn
   * this into a folder of failed downloads.
   *
   * The downloads are triggered sequentially with a gap. Browsers rate-limit and
   * sometimes block a burst of them, and Chrome asks once whether the site may
   * download multiple files; spacing them out is what keeps that to a single
   * prompt instead of one per photo.
   */
  const onDownloadPhotos = async () => {
    setBusy(true);
    setError('');
    try {
      if (!live) {
        setError('Demo mode has no real photo files to save.');
        return;
      }
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ action: 'media', status: 'published' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not prepare the photos.');

      const photos = data.photos || [];
      if (!photos.length) {
        setError('There are no published photos to save yet.');
        return;
      }

      for (const photo of photos) {
        const a = document.createElement('a');
        a.href = photo.url;
        a.download = photo.filename;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const onExport = async () => {
    setBusy(true);
    setError('');
    try {
      if (!live) {
        downloadCsv(demoRows || []);
        return;
      }
      const res = await fetch('/api/admin?action=export', {
        headers: { authorization: `Bearer ${session?.access_token}` },
      });
      if (!res.ok) throw new Error('Export failed.');
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tributes.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <main className="admin-shell flex items-center justify-center px-5 py-20">
        <p>One moment.</p>
      </main>
    );
  }

  if (!session) {
    return <Login demo={!live} onSubmit={signIn} error={loginError} busy={busy} />;
  }

  const source = live ? rows : demoRows || [];
  const visible = live
    ? source
    : source.filter((r) =>
        tab === 'wall'
          ? r.status === 'published'
          : tab === 'rejected'
            ? r.status === 'rejected'
            : r.status === 'pending'
      );

  const pendingCount = live
    ? tab === 'queue'
      ? source.length
      : null
    : source.filter((r) => r.status === 'pending').length;

  return (
    <main className="admin-shell px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <RockHorns size={38} color="var(--punk-red)" />
            <h1 className="t-heavy m-0" style={{ fontSize: '2rem' }}>
              Admin
            </h1>
            {!live ? <TapeLabel size="sm">Demo data</TapeLabel> : null}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span style={{ fontSize: '0.95rem' }}>{session.user?.email}</span>
            <a className="btn btn--paper" href="/">
              View the site
            </a>
            <button type="button" className="btn btn--paper" onClick={signOut}>
              Sign out
            </button>
          </div>
        </header>

        {!moderationOn ? (
          <p className="admin-banner mb-6" role="status">
            AI moderation is off. Everything is being held for manual review.
          </p>
        ) : null}

        {error ? (
          <p className="admin-banner mb-6" role="alert">
            {error}
          </p>
        ) : null}

        <nav className="mb-8 flex flex-wrap gap-3" aria-label="Admin sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className="admin-tab"
              aria-current={tab === t.key ? 'true' : 'false'}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              {t.key === 'queue' && pendingCount ? ` (${pendingCount})` : ''}
            </button>
          ))}
        </nav>

        {tab === 'queue' ? (
          <Queue rows={visible} onAction={onAction} busyId={busyId} />
        ) : null}

        {tab === 'wall' ? (
          <WallAdmin
            rows={visible}
            onAction={onAction}
            busyId={busyId}
            topSix={settings?.top_six || []}
          />
        ) : null}

        {tab === 'rejected' ? (
          <WallAdmin rows={visible} onAction={onAction} busyId={busyId} bin />
        ) : null}

        {tab === 'settings' ? (
          <Settings
            settings={settings}
            onSave={onSaveSettings}
            onExport={onExport}
            onDownloadPhotos={onDownloadPhotos}
            onChangePassword={changePassword}
            accountEmail={session?.user?.email || ''}
            busy={busy}
            moderationOn={moderationOn}
            topSix={settings?.top_six || []}
            allRows={live ? rows : source}
          />
        ) : null}
      </div>
    </main>
  );
}
