export type Box = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;

interface Size {
  width: number;
  height: number;
}

const GAP = 8;

export type Place = (anchor: Box, floating: Size, viewport: Size) => { left: number; top: number };

const clamp = (value: number, max: number) => Math.max(GAP, Math.min(value, max - GAP));

/** Next to the anchor, which leaves the least distance for the pointer to travel. Never covers it if there is room. */
export const placeBeside: Place = (anchor, popover, viewport) => {
  const maxLeft = viewport.width - popover.width;
  const maxTop = viewport.height - popover.height;

  // Raise tall popovers, so that the color picker rather than the title is level with the anchor.
  const lift = Math.min(56, popover.height / 4);
  const right = anchor.right + GAP;
  const left = anchor.left - GAP - popover.width;
  if (right <= maxLeft - GAP) return { left: right, top: clamp(anchor.top - lift, maxTop) };
  if (left >= GAP) return { left, top: clamp(anchor.top - lift, maxTop) };

  const above = anchor.top - GAP - popover.height;
  const below = anchor.bottom + GAP;
  const top = below > maxTop - GAP && above >= GAP ? above : below;
  return { left: clamp(anchor.left, maxLeft), top: clamp(top, maxTop) };
};

/** Completely outside the anchor, so that a tooltip never hides what it describes or ends up under the pointer. */
function placeOutside(sides: readonly ('above' | 'below' | 'left' | 'right')[]): Place {
  return (anchor, tooltip, viewport) => {
    const maxLeft = viewport.width - tooltip.width;
    const maxTop = viewport.height - tooltip.height;
    const left = clamp(anchor.left, maxLeft);
    const top = clamp(anchor.top, maxTop);
    const positions = {
      above: { left, top: anchor.top - GAP - tooltip.height },
      below: { left, top: anchor.bottom + GAP },
      left: { left: anchor.left - GAP - tooltip.width, top },
      right: { left: anchor.right + GAP, top },
    };
    const fits = sides.map((side) => positions[side])
      .find((p) => p.left >= GAP && p.left <= maxLeft - GAP && p.top >= GAP && p.top <= maxTop - GAP);
    // Only an anchor that fills the window leaves no room. The bottom right corner is the least in the way.
    return fits ?? { left: clamp(maxLeft, maxLeft), top: clamp(maxTop, maxTop) };
  };
}

/** For code and the workbench, where the rest of the line should stay readable. */
export const placeAbove = placeOutside(['above', 'below', 'right', 'left']);
/** For menus that open from a button. */
export const placeBelow = placeOutside(['below', 'above', 'right', 'left']);
/** For sidebars, whose other rows should stay readable. */
export const placeAside = placeOutside(['left', 'right', 'below', 'above']);

/** The element itself, or just the clicked point if the element is too large to sit next to. */
export function anchorOf(element: Element, point?: { clientX: number; clientY: number }): Box {
  const box = element.getBoundingClientRect();
  if (box.width <= 320 && box.height <= 48) return box;
  const { clientX: x, clientY: y } = point ?? { clientX: box.left, clientY: box.top };
  return { left: x, right: x, top: y, bottom: y };
}
