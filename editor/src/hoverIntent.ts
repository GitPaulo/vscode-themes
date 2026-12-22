/** How long the pointer has to rest. Moving across the preview should not show anything. */
export const REST_DELAY = 500;
/** Movement that still counts as resting, in pixels. Hands are never completely still. */
export const REST_TOLERANCE = 6;

interface Point {
  clientX: number;
  clientY: number;
}

/** Decides when hovering a target should show something. `onChange` gets the target to show, or `null` to hide it. */
export function createHoverIntent<T>(onChange: (target: T | null) => void) {
  let current: T | null = null;
  let shown: T | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Where the pointer came to rest. */
  let rest: Point | undefined;

  const show = (target: T | null) => {
    timer = undefined;
    if (target === shown) return;
    shown = target;
    onChange(target);
  };
  const wait = () => {
    clearTimeout(timer);
    timer = setTimeout(() => show(current), REST_DELAY);
  };

  return {
    /** Hides the previous target at once. Entering the same target repeatedly has no effect. */
    enter(target: T | null, point?: Point) {
      if (target === current) return;
      current = target;
      rest = point;
      clearTimeout(timer);
      show(null);
      if (target !== null) wait();
    },
    /** Starts waiting again if the pointer has not come to rest yet. */
    move(point: Point) {
      if (timer === undefined) return;
      if (rest && Math.hypot(point.clientX - rest.clientX, point.clientY - rest.clientY) <= REST_TOLERANCE) return;
      rest = point;
      wait();
    },
    /** Hides what is shown, but still shows a target that was just entered. */
    hide() {
      if (shown !== null) show(null);
    },
    /** Hides until a target is entered again. */
    dismiss() {
      clearTimeout(timer);
      show(null);
    },
  };
}
