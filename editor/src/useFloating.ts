import { useLayoutEffect, useRef, useState } from 'react';
import type { Box, Place } from './placement.ts';

/** Keeps a `position: fixed` element placed next to an anchor when either its size or the window changes. */
export function useFloating(anchor: Box, place: Place) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    const element = ref.current!;
    const update = () => {
      const next = place(
        anchor,
        { width: element.offsetWidth, height: element.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
      );
      // The observer also reports the initial size, which needs no second render.
      setStyle((previous) => (previous.left === next.left && previous.top === next.top ? previous : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [anchor, place]);

  return { ref, style };
}
