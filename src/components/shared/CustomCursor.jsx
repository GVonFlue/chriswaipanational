'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/**
 * The custom cursor, borrowed as a mechanic from avrillavigne.com and rebuilt in
 * Mortgage Punk: a small red rock-horns hand follows the pointer, and on
 * mousedown the word PUNK! flashes in brush type at the cursor, scales up and
 * fades out over 400ms.
 *
 * Three rules this has to respect:
 *
 * 1. Desktop only. It arms itself behind a pointer:fine media query and never
 *    on touch, where there is no cursor to replace.
 * 2. The native cursor is only hidden after this component has mounted, by
 *    adding a class to <body>. If JavaScript never runs, a visitor keeps a
 *    normal cursor rather than none at all.
 * 3. The native caret still appears over inputs and textareas, so typing is
 *    never confusing. The horns hide over those elements too.
 */

const FLASH_MS = 400;

export default function CustomCursor() {
  const hornsRef = useRef(null);
  const pathname = usePathname();
  const [armed, setArmed] = useState(false);
  const [flashes, setFlashes] = useState([]);
  const flashId = useRef(0);

  // Never in the admin panel. A moderator reading a stranger's message and
  // deciding whether it goes public does not need PUNK! going off under their
  // hand.
  const offLimits = Boolean(pathname && pathname.startsWith('/admin'));

  useEffect(() => {
    if (offLimits) return undefined;
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const fine = window.matchMedia('(pointer: fine)');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!fine.matches || calm.matches) return undefined;

    setArmed(true);
    document.body.classList.add('punk-cursor');

    let raf = 0;
    let x = -100;
    let y = -100;
    let overText = false;

    const paint = () => {
      raf = 0;
      const el = hornsRef.current;
      if (el) {
        el.style.transform = `translate3d(${x - 5}px, ${y - 4}px, 0)`;
        el.style.opacity = overText ? '0' : '1';
      }
    };

    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      const t = e.target;
      overText =
        t instanceof Element &&
        Boolean(t.closest('input, textarea, select, [contenteditable="true"]'));
      if (!raf) raf = window.requestAnimationFrame(paint);
    };

    const onLeave = () => {
      const el = hornsRef.current;
      if (el) el.style.opacity = '0';
    };

    const onDown = (e) => {
      // Never over a field: a PUNK! burst while someone is typing their message
      // is exactly the wrong moment for it.
      if (
        e.target instanceof Element &&
        e.target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }
      flashId.current += 1;
      const id = flashId.current;
      setFlashes((prev) => [...prev, { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setFlashes((prev) => prev.filter((f) => f.id !== id));
      }, FLASH_MS + 60);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('mouseleave', onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      document.body.classList.remove('punk-cursor');
    };
  }, [offLimits]);

  if (!armed || offLimits) return null;

  return (
    <>
      <svg
        ref={hornsRef}
        className="cursor-horns"
        viewBox="0 0 30 30"
        aria-hidden="true"
        focusable="false"
        style={{ opacity: 0 }}
      >
        <path
          d="M6.6 17.2V5.4a2.7 2.7 0 0 1 5.4 0v9.4h1.9c0-2.1 3.1-2.1 3.1 0v.9h2.3V8.1a2.7 2.7 0 0 1 5.4 0v10.1c0 5.6-4.1 9.6-9.6 9.6s-9.6-4-9.6-9.6z"
          fill="var(--punk-red)"
          stroke="var(--punk-paper)"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
      {flashes.map((f) => (
        // Position comes from left/top, never transform: the punk-flash keyframes
        // own transform and would otherwise throw the flash back to the corner.
        <span
          key={f.id}
          className="cursor-punk"
          aria-hidden="true"
          style={{ left: `${f.x}px`, top: `${f.y}px` }}
        >
          PUNK!
        </span>
      ))}
    </>
  );
}
