'use client';

import { useState } from 'react';

import RockHorns from '@/components/shared/RockHorns';
import TapeLabel from '@/components/shared/TapeLabel';

/**
 * The only thing an unauthenticated visitor to /admin ever sees.
 *
 * No counts, no section names, no hint of what is behind it. The heading says
 * nothing about Chris and nothing about a birthday.
 */
export default function Login({ demo, onSubmit, error, busy }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <main className="admin-shell flex items-center justify-center px-5 py-20">
      <div className="admin-card w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <RockHorns size={36} color="var(--punk-red)" />
          <TapeLabel>Sign in</TapeLabel>
        </div>

        <h1 className="t-heavy m-0 mb-6" style={{ fontSize: '2rem' }}>
          Admin
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(email.trim(), password);
          }}
        >
          <div className="mb-5">
            <label className="field-label" htmlFor="a-email">
              Email
            </label>
            <input
              id="a-email"
              type="email"
              className="field"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="mb-6">
            <label className="field-label" htmlFor="a-pass">
              Password
            </label>
            <input
              id="a-pass"
              type="password"
              className="field"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error ? (
            <p className="field-error mb-5" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? 'Checking' : 'Sign in'}
          </button>
        </form>

        {demo ? (
          <p className="mt-7 mb-0" style={{ fontSize: '0.95rem' }}>
            Demo data. Any email works with the password <strong>demo</strong>.
          </p>
        ) : null}
      </div>
    </main>
  );
}
