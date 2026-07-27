'use client';

import { useState } from 'react';

import TapeLabel from '@/components/shared/TapeLabel';

/**
 * QUEUE. Everything pending, newest first.
 *
 * Each row shows the whole submission rather than a truncated preview, because
 * the decision being made here needs the full text and the actual photo. The
 * model's flag reason sits in a red tape label so the moderator can see what it
 * objected to and disagree with it.
 */

function fmt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function Row({ row, onAction, busyId }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(row.message || '');
  const [note, setNote] = useState(row.admin_note || '');
  const busy = busyId === row.id;

  return (
    <li className="admin-card mb-5 list-none">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="t-heavy-flat m-0" style={{ fontSize: '1.4rem' }}>
            {row.name}
          </p>
          <p className="m-0" style={{ fontSize: '0.95rem' }}>
            {row.email} &middot; {fmt(row.created_at)}
          </p>
          {row.relationship ? (
            <p className="m-0 mt-1" style={{ fontSize: '0.95rem' }}>
              Says they know him as: {row.relationship}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col items-end gap-2">
          <TapeLabel size="sm" muted={row.ai_verdict !== 'flag'}>
            {row.ai_verdict === 'flag' ? 'Held' : row.ai_verdict || 'No verdict'}
          </TapeLabel>
          {row.ai_themes?.length ? (
            <p className="m-0" style={{ fontSize: '0.9rem' }}>
              {row.ai_themes.join(', ')}
            </p>
          ) : null}
        </div>
      </div>

      {row.ai_reason ? (
        <p className="mb-4" style={{ fontSize: '0.98rem' }}>
          <TapeLabel size="sm">Why</TapeLabel>{' '}
          <span className="ml-2">{row.ai_reason}</span>
        </p>
      ) : null}

      {editing ? (
        <textarea
          className="field mb-4"
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Message text"
        />
      ) : (
        <p
          className="mb-4"
          style={{ whiteSpace: 'pre-wrap', background: 'var(--punk-paper)', padding: '0.9rem' }}
        >
          {row.message}
        </p>
      )}

      {row.media_url ? (
        <div className="mb-4">
          <img
            src={row.media_url}
            alt={`Photo submitted by ${row.name}`}
            style={{ maxHeight: 320, width: 'auto', border: '2px solid var(--punk-black)' }}
            className="block"
          />
          {row.media_download_url ? (
            /* A plain link, not a fetch: the signed URL already carries the
               `download` parameter, so the browser saves the original file at
               full resolution rather than the version scaled for this page. */
            <a
              className="admin-download"
              href={row.media_download_url}
              download
            >
              Save this photo
            </a>
          ) : null}
        </div>
      ) : row.media_path ? (
        <p className="mb-4" style={{ fontSize: '0.95rem' }}>
          A photo is attached but could not be previewed.
        </p>
      ) : null}

      {row.video_url ? (
        <p className="mb-4" style={{ fontSize: '0.95rem', wordBreak: 'break-all' }}>
          Video link:{' '}
          <a href={row.video_url} target="_blank" rel="noopener noreferrer">
            {row.video_url}
          </a>
        </p>
      ) : null}

      <div className="mb-4">
        <label className="field-label" htmlFor={`note-${row.id}`}>
          Admin note
        </label>
        <input
          id={`note-${row.id}`}
          className="field"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Only you and Garrett see this."
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="btn btn--primary"
          disabled={busy}
          onClick={() => onAction('publish', { id: row.id })}
        >
          Publish
        </button>
        <button
          type="button"
          className="btn btn--paper"
          disabled={busy}
          onClick={() => onAction('reject', { id: row.id, note })}
        >
          Reject
        </button>
        {editing ? (
          <>
            <button
              type="button"
              className="btn btn--paper"
              disabled={busy}
              onClick={() => {
                onAction('edit', { id: row.id, message: text, note });
                setEditing(false);
              }}
            >
              Save text
            </button>
            <button
              type="button"
              className="btn btn--paper"
              disabled={busy}
              onClick={() => {
                setText(row.message || '');
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn--paper"
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            Edit text
          </button>
        )}
        {note !== (row.admin_note || '') && !editing ? (
          <button
            type="button"
            className="btn btn--paper"
            disabled={busy}
            onClick={() => onAction('edit', { id: row.id, note })}
          >
            Save note
          </button>
        ) : null}
      </div>
    </li>
  );
}

export default function Queue({ rows, onAction, busyId }) {
  if (!rows.length) {
    return (
      <p style={{ fontSize: '1.125rem' }}>
        Nothing is waiting. Everything that has come in has been dealt with.
      </p>
    );
  }

  return (
    <ul className="m-0 p-0">
      {rows.map((row) => (
        <Row key={row.id} row={row} onAction={onAction} busyId={busyId} />
      ))}
    </ul>
  );
}
