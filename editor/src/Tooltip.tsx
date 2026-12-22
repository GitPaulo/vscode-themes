import { useEffect, useState } from 'react';
import type { Entry, Theme } from '../server/state.ts';
import { shorten } from './colors.ts';
import { Swatch } from './controls.tsx';
import { describeEntry, describeScopes } from './descriptions.ts';
import { createHoverIntent } from './hoverIntent.ts';
import { anchorOf, placeAbove, placeBeside, type Box } from './placement.ts';
import { useFloating } from './useFloating.ts';

interface Hovered {
  element: HTMLElement;
  anchor: Box;
}

interface Props {
  theme: Theme;
  colorOf: (entry: Entry) => string;
}

/** Explains the hovered or focused color, and outlines everything in the preview that uses it. */
export function Tooltip({ theme, colorOf }: Props) {
  const hovered = useHovered();
  const ids = hovered?.element.dataset.ids?.split(' ') ?? [];
  const [entry, ...others] = ids.flatMap((id) => theme.entries.find((e) => e.id === id) ?? []);
  if (!hovered || !entry) return null;

  const scopes = hovered.element.dataset.scopes?.split(' ');
  const { first, others: otherScopes } = shorten(entry.label);
  const rule = otherScopes.length ? `${first} +${otherScopes.length}` : first;
  return (
    <>
      <Locate id={entry.id} />
      <TooltipBox
        {...hovered}
        color={colorOf(entry)}
        title={scopes?.at(-1) ?? first}
        description={scopes ? describeScopes(scopes) : describeEntry(entry)}
        note={scopes ? `Colored by ${rule}` : others.length > 0 && `Also uses ${others.map((e) => e.label).join(', ')}`}
      />
    </>
  );
}

/** Briefly outlines everything in the preview that uses a color. */
export const Locate = ({ id }: { id: string }) => (
  <style>{`.preview [data-ids~="${CSS.escape(id)}"] { animation: locate 1.2s 150ms; }`}</style>
);

interface BoxProps extends Hovered {
  color: string;
  title: string;
  description?: string;
  note: string | false;
}

function TooltipBox({ element, anchor, color, title, description, note }: BoxProps) {
  // Rows of the color list are stacked, so a tooltip above one would hide its neighbors.
  const { ref, style } = useFloating(anchor, element.closest('.preview') ? placeAbove : placeBeside);

  useEffect(() => {
    element.setAttribute('aria-describedby', 'tooltip');
    return () => element.removeAttribute('aria-describedby');
  }, [element]);

  return (
    <div ref={ref} id="tooltip" role="tooltip" className="tooltip" style={style}>
      <p className="tooltip-title"><Swatch color={color} /> <strong>{title}</strong> <code>{color}</code></p>
      {description && <p>{description}</p>}
      {note && <p className="muted">{note}</p>}
    </div>
  );
}

/** The element with colors that the pointer rests on, or that has keyboard focus. */
function useHovered() {
  const [hovered, setHovered] = useState<Hovered | null>(null);

  useEffect(() => {
    /** Last pointer position, or nothing if the keyboard was used. */
    let point: PointerEvent | undefined;
    const intent = createHoverIntent<HTMLElement>((element) => {
      setHovered(element?.isConnected ? { element, anchor: anchorOf(element, point) } : null);
    });
    const enter = (target: Element) => {
      if (target.closest('.tooltip')) intent.hold();
      else intent.enter(target.closest<HTMLElement>('[data-ids]'));
    };

    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true, capture: true };
    document.addEventListener('pointermove', (e) => { point = e; }, options);
    document.addEventListener('pointerover', (e) => {
      // Touch has no hover, and a pressed button means that something is being dragged.
      if (e.pointerType !== 'touch' && !e.buttons) enter(e.target as Element);
    }, options);
    document.documentElement.addEventListener('pointerleave', () => intent.enter(null), { signal: listeners.signal });
    document.addEventListener('focusin', (e) => {
      const target = e.target as Element;
      if (!target.matches(':focus-visible')) return;
      point = undefined;
      enter(target);
    }, options);
    document.addEventListener('pointerdown', intent.dismiss, options);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') intent.dismiss(); }, options);
    document.addEventListener('scroll', intent.hide, options);
    return () => {
      listeners.abort();
      intent.dismiss();
    };
  }, []);

  return hovered;
}
