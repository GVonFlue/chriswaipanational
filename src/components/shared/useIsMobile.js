'use client';

import { useEffect, useState } from 'react';

/**
 * Matches the 700px breakpoint the mobile rails use in globals.css.
 *
 * Returns null until it has actually measured, and callers must treat null as
 * "desktop". The server has no viewport, so if this guessed mobile the first
 * paint would disagree with the server's markup and React would throw a
 * hydration error. Rendering the paged layout first and swapping to the rail
 * after mount costs one re-render of content that is off screen anyway.
 */
export default function useIsMobile() {
  const [isMobile, setIsMobile] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const mq = window.matchMedia('(max-width: 699px)');
    const apply = () => setIsMobile(mq.matches);
    apply();

    // Covers rotating a phone, and a desktop window being dragged narrow.
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  return isMobile;
}
