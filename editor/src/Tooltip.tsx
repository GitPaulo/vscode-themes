import { useEffect, useState } from 'react';
import type { Entry, Theme } from '../server/state.ts';
import { shorten } from './colors.ts';
import { Swatch } from './controls.tsx';
import { describeEntry, describeScopes } from './descriptions.ts';
import { createHoverIntent } from './hoverIntent.ts';
import { placeAbove, placeAside, type Box } from './placement.ts';
import { useFloating } from './useFloating.ts';

/** Tooltips open next to these as a whole, so that they never cover other rows. */
const SIDEBARS = '.side-panel, .side-bar, .activity-bar';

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
  const entry = theme.entries.find((e) => e.id === ids[0]);
  if (!hovered || !entry) return null;

  const scopes = hovered.element.dataset.scopes?.split(' ');
  const { first } = shorten(entry.label);
  return (
    <>
      <Locate attribute="data-ids" value={entry.id} />
      <TooltipBox
        {...hovered}
        color={colorOf(entry)}
        title={scopes?.at(-1) ?? first}
        description={scopes ? describeScopes(scopes) : describeEntry(entry)}
        rule={scopes && first}
      />
    </>
  );
}

/** Briefly outlines everything in the preview that uses a color. */
export const Locate = ({ attribute, value }: { attribute: 'data-ids' | 'data-scopes'; value: string }) => (
  <style>{`.preview [${attribute}~="${CSS.escape(value)}"] { animation: locate 1.2s 150ms; }`}</style>
);

interface BoxProps extends Hovered {
  color: string;
  title: string;
  description?: string;
  /** The rule that colors a token, whose title is its own scope. */
  rule?: string;
}

function TooltipBox({ element, anchor, color, title, description, rule }: BoxProps) {
  const { ref, style } = useFloating(anchor, element.closest(SIDEBARS) ? placeAside : placeAbove);

  useEffect(() => {
    element.setAttribute('aria-describedby', 'tooltip');
    return () => element.removeAttribute('aria-describedby');
  }, [element]);

  return (
    <div ref={ref} id="tooltip" role="tooltip" className="tooltip" style={style}>
      <p className="tooltip-title"><Swatch color={color} /> <strong>{title}</strong> <code>{color}</code></p>
      {description && <p>{description}</p>}
      {rule && <p className="muted">Colored by {rule}</p>}
    </div>
  );
}

function tooltipAnchor(element: HTMLElement): Box {
  const { top, bottom, left, right } = element.getBoundingClientRect();
  const sidebar = element.closest(SIDEBARS)?.getBoundingClientRect();
  return { top, bottom, left: sidebar?.left ?? left, right: sidebar?.right ?? right };
}

/** The element with colors that the pointer rests on, or that has keyboard focus. */
function useHovered() {
  const [hovered, setHovered] = useState<Hovered | null>(null);

  useEffect(() => {
    const intent = createHoverIntent<HTMLElement>((element) => {
      setHovered(element?.isConnected ? { element, anchor: tooltipAnchor(element) } : null);
    });
    const colored = (target: EventTarget | null) => (target as Element).closest<HTMLElement>('[data-ids]');

    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true, capture: true };
    document.addEventListener('pointerover', (e) => {
      // Touch has no hover, and a pressed button means that something is being dragged.
      if (e.pointerType !== 'touch' && !e.buttons) intent.enter(colored(e.target), e);
    }, options);
    document.addEventListener('pointermove', intent.move, options);
    document.documentElement.addEventListener('pointerleave', () => intent.enter(null), { signal: listeners.signal });
    document.addEventListener('focusin', (e) => {
      if ((e.target as Element).matches(':focus-visible')) intent.enter(colored(e.target));
    }, options);
    document.addEventListener('pointerdown', intent.dismiss, options);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') intent.dismiss(); }, options);
    document.addEventListener('scroll', intent.hide, options);
    return () => {
      listeners.abort();
      intent.dismiss();
    };
  }, []);

  return hovered;
}
