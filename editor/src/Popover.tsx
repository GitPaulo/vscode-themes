import { useEffect, type ReactNode } from 'react';
import { placeBeside, type Box, type Place } from './placement.ts';
import { useFloating } from './useFloating.ts';

/** Clicking these either picks another color or is useful while a color is open. */
const KEEPS_OPEN = '.popover, [data-ids], button, input, select, label';

interface Props {
  label: string;
  /** Screen area to open next to. A new object moves focus into the popover. */
  anchor: Box;
  place?: Place;
  onClose: (reason: 'escape' | 'outside') => void;
  children: ReactNode;
}

/** A non-modal dialog that opens next to whatever was clicked. */
export function Popover({ label, anchor, place = placeBeside, onClose, children }: Props) {
  const { ref, style } = useFloating(anchor, place);

  useEffect(() => ref.current?.focus({ preventScroll: true }), [anchor, ref]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose('escape');
    // Not `click`: ending a drag outside the picker also counts as a click there.
    const onPointerDown = (e: PointerEvent) => !(e.target as Element).closest(KEEPS_OPEN) && onClose('outside');
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onClose]);

  return (
    <div ref={ref} className="popover" role="dialog" aria-label={label} tabIndex={-1} style={style}>
      {children}
    </div>
  );
}
