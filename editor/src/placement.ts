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

/** Above the anchor, or below it if there is no room, so that the rest of the line stays readable. */
export const placeAbove: Place = (anchor, tooltip, viewport) => {
  const above = anchor.top - GAP - tooltip.height;
  return {
    left: clamp(anchor.left, viewport.width - tooltip.width),
    top: above >= GAP ? above : clamp(anchor.bottom + GAP, viewport.height - tooltip.height),
  };
};

/** The element itself, or just the clicked point if the element is too large to sit next to. */
export function anchorOf(element: Element, point?: { clientX: number; clientY: number }): Box {
  const box = element.getBoundingClientRect();
  if (box.width <= 320 && box.height <= 48) return box;
  const { clientX: x, clientY: y } = point ?? { clientX: box.left, clientY: box.top };
  return { left: x, right: x, top: y, bottom: y };
}
