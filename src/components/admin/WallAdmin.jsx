'use client';

import { useState } from 'react';

import TapeLabel from '@/components/shared/TapeLabel';

/**
 * THE WALL tab, and the REJECTED bin.
 *
 * Delete permanently is the only action here that destroys anything, so it takes
 * a typed confirmation rather than a click: the moderator has to type the
 * contributor's name, and the server checks it again before deleting.
 */

function fmt(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function Row({ row, onAction, busyId, bin, topSix = [] }) {
  const inTop = topSix.includes(row.id);
  const topFull = topSix.length >= 6 && !inTop;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(row.message || '');
  const [confirm, setConfirm] = useState('');
  const [asking, setAsking] = useState(false);
  const busy = busyId === row.id;

  return (
    <li className="admin-card mb-5 list-none">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="t-heavy-flat m-0" style={{ fontSize: '1.35rem' }}>
            {row.name}
          </p>
          <p className="m-0" style={{ fontSize: '0.95rem' }}>
            {row.email} &middot; {bin ? 'rejected' : 'published'}{' '}
            {fmt(row.published_at || row.created_at)}
          </p>
        </div>
        {row.pinned ? <TapeLabel size="sm">Pinned</TapeLabel> : null}
      </div>

      {editing ? (
        <textarea
          className="field mb-4"
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Message text"
        />
      ) : (
        <p className="mb-4" style={{ whiteSpace: 'pre-wrap' }}>
          {row.message}
        </p>
      )}

      {row.media_url ? (
        <div className="mb-4">
          <img
            src={row.media_url}
            alt={`Photo submitted by ${row.name}`}
            style={{ maxHeight: 240, width: 'auto', border: '2px solid var(--punk-black)' }}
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
      ) : null}

      {row.admin_note ? (
        <p className="mb-4" style={{ fontSize: '0.95rem' }}>
          Note: {row.admin_note}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {bin ? (
          <button
            type="button"
            className="btn btn--primary"
            disabled={busy}
            onClick={() => onAction('publish', { id: row.id })}
          >
            Publish
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn btn--paper"
              disabled={busy}
              onClick={() => onAction('unpublish', { id: row.id })}
            >
              Unpublish
            </button>
            <button
              type="button"
              className="btn btn--paper"
              disabled={busy}
              onClick={() => onAction('pin', { id: row.id, pinned: !row.pinned })}
            >
              {row.pinned ? 'Unpin' : 'Pin'}
            </button>
            <button
              type="button"
              className="btn btn--paper"
              disabled={busy || topFull}
              title={topFull ? 'The Top Six is full. Remove someone first.' : undefined}
              onClick={() => onAction('topsix', { id: row.id, add: !inTop })}
            >
              {inTop ? 'Remove from Top Six' : 'Add to Top Six'}
            </button>
          </>
        )}

        {editing ? (
          <>
            <button
              type="button"
              className="btn btn--paper"
              disabled={busy}
              onClick={() => {
                onAction('edit', { id: row.id, message: text });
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

        {!asking ? (
          <button
            type="button"
            className="btn btn--paper"
            disabled={busy}
            onClick={() => setAsking(true)}
          >
            Delete permanently
          </button>
        ) : null}
      </div>

      {asking ? (
        <div className="mt-5" style={{ borderTop: '2px solid var(--punk-black)', paddingTop: '1rem' }}>
          <p className="m-0 mb-3" style={{ fontWeight: 600 }}>
            This cannot be undone and the photo goes with it. Type{' '}
            <strong>{row.name}</strong> to confirm.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div style={{ flex: '1 1 16rem' }}>
              <label className="field-label" htmlFor={`del-${row.id}`}>
                Contributor name
              </label>
              <input
                id={`del-${row.id}`}
                className="field"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn--primary"
              // Case-insensitive on purpose: the row header above sets names in
              // uppercase display type, so someone typing what they see there
              // should not be told they got it wrong.
              disabled={
                busy ||
                confirm.trim().toLowerCase() !== String(row.name).trim().toLowerCase()
              }
              onClick={() => onAction('delete', { id: row.id, confirm })}
            >
              Delete for good
            </button>
            <button
              type="button"
              className="btn btn--paper"
              onClick={() => {
                setAsking(false);
                setConfirm('');
              }}
            >
              Keep it
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function WallAdmin({ rows, onAction, busyId, bin = false, topSix = [] }) {
  if (!rows.length) {
    return (
      <p style={{ fontSize: '1.125rem' }}>
        {bin
          ? 'Nothing has been rejected. Anything you reject lands here and can be published again.'
          : 'Nothing is published yet.'}
      </p>
    );
  }

  return (
    <ul className="m-0 p-0">
      {rows.map((row) => (
        <Row
          key={row.id}
          row={row}
          onAction={onAction}
          busyId={busyId}
          bin={bin}
          topSix={topSix}
        />
      ))}
    </ul>
  );
}
