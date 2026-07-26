'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import RansomText from '@/components/shared/RansomText';
import StarCluster from '@/components/shared/StarCluster';
import TapeLabel from '@/components/shared/TapeLabel';
import TornScrap from '@/components/shared/TornScrap';

/**
 * The countdown to his fiftieth.
 *
 * The target is passed in from site settings, never hardcoded here, so Ashley
 * can correct it from the admin panel without a deploy.
 *
 * At zero this flips permanently to a single line reading 50 TODAY, and fires a
 * one-time burst of torn-paper confetti and red stars. The burst is stored
 * against a flag in localStorage so it only ever happens once per browser, and
 * it is pointer-events: none throughout so it can never block a click.
 */

const BURST_FLAG = 'cwn-fifty-burst-v1';
const CONFETTI_COUNT = 34;

function parts(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

function Digits({ value, label, pad = 2 }) {
  const text = String(value).padStart(pad, '0');
  const prev = useRef(text);
  const [key, setKey] = useState(0);

  useEffect(() => {
    if (prev.current !== text) {
      prev.current = text;
      setKey((k) => k + 1);
    }
  }, [text]);

  return (
    <div className="flex min-w-0 flex-col items-center gap-2">
      <div className="count-card w-full" aria-hidden="true">
        {/* The server renders this at request time and the browser re-renders it
            a moment later, so the two disagree by a second or two by definition.
            Suppressing the warning on the element that holds the text keeps the
            first paint correct instead of blanking it out until hydration. */}
        <span key={key} className="count-digit t-heavy-flat" suppressHydrationWarning>
          {text}
        </span>
      </div>
      <TapeLabel size="sm">{label}</TapeLabel>
      <span className="sr-only" suppressHydrationWarning>
        {value} {label}
      </span>
    </div>
  );
}

function Confetti() {
  // Deterministic scatter: no Math.random, so a re-render never reshuffles the
  // burst mid-flight.
  const bits = useMemo(
    () =>
      Array.from({ length: CONFETTI_COUNT }, (_, i) => {
        const t = (i * 37) % 100;
        const red = i % 3 !== 0;
        return {
          i,
          left: t,
          size: 8 + ((i * 13) % 14),
          delay: (i % 9) * 55,
          fall: 1500 + ((i * 97) % 900),
          spin: 180 + ((i * 71) % 420),
          red,
          star: i % 4 === 0,
        };
      }),
    []
  );

  return (
    <div className="confetti-layer" aria-hidden="true">
      {bits.map((b) => (
        <span
          key={b.i}
          className="confetti-bit"
          style={{
            left: `${b.left}%`,
            '--fall': `${b.fall}ms`,
            '--fall-delay': `${b.delay}ms`,
            '--spin': `${b.spin}deg`,
          }}
        >
          {b.star ? (
            <StarCluster seed={`confetti-${b.i}`} scale={b.size / 18} />
          ) : (
            <span
              className={`torn torn-${(b.i % 4) + 1} block`}
              style={{
                width: b.size * 2,
                height: b.size,
                background: b.red ? 'var(--punk-red)' : 'var(--punk-paper)',
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

export default function Countdown({ targetIso }) {
  const target = useMemo(() => new Date(targetIso).getTime(), [targetIso]);

  // Computed on the server too, so the first paint already shows a real
  // countdown rather than dashes. The one-second drift between server and
  // client render is suppressed rather than hidden behind a mount flag.
  const [now, setNow] = useState(() => Date.now());
  const [burst, setBurst] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = target - now;
  const done = Number.isFinite(target) ? remaining <= 0 : false;

  useEffect(() => {
    if (!done) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    try {
      if (window.localStorage.getItem(BURST_FLAG)) return;
      window.localStorage.setItem(BURST_FLAG, '1');
    } catch {
      // Private browsing or storage disabled. Fire once for this page view and
      // move on; a missing flag is not worth failing over.
    }
    setBurst(true);
    const id = window.setTimeout(() => setBurst(false), 2600);
    return () => window.clearTimeout(id);
  }, [done]);

  const p = parts(remaining);

  return (
    <section
      className="relative z-20 mx-auto -mt-10 w-full max-w-4xl px-4 md:-mt-16 md:px-8"
      aria-label="Countdown"
    >
      {burst ? <Confetti /> : null}

      <TornScrap seed="countdown-scrap" tone="paper" className="crumple px-5 py-8 md:px-10">
        {done ? (
          <p className="m-0 text-center" style={{ fontSize: 'clamp(2rem, 8vw, 4rem)' }}>
            <RansomText text="50 TODAY" />
          </p>
        ) : (
          <>
            <div className="mb-6 text-center">
              <p className="m-0 mb-4" style={{ fontSize: 'clamp(1.4rem, 4.6vw, 2.4rem)' }}>
                <RansomText text="Happy birthday, Chris" lineTilt={-1.4} />
              </p>
              <TapeLabel>Counting down</TapeLabel>
            </div>
            <div
              className="grid grid-cols-4 gap-2 md:gap-4"
              suppressHydrationWarning
            >
              <Digits value={p.days} label="Days" pad={2} />
              <Digits value={p.hours} label="Hours" />
              <Digits value={p.minutes} label="Minutes" />
              <Digits value={p.seconds} label="Seconds" />
            </div>
          </>
        )}
      </TornScrap>
    </section>
  );
}
