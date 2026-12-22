/** Long enough not to get in the way while moving the pointer around. */
export const SHOW_DELAY = 500;
/** Also the time there is to move the pointer onto the tooltip. */
export const SWITCH_DELAY = 200;

/** Decides when hovering a target should show something. `onChange` gets the target to show, or `null` to hide it. */
export function createHoverIntent<T>(onChange: (target: T | null) => void) {
  /** What the pointer is on, whether or not it is shown. */
  let current: T | null = null;
  let shown: T | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const show = (target: T | null) => {
    if (target === shown) return;
    shown = target;
    onChange(target);
  };

  return {
    /** Moving around within a target reports it repeatedly, which must not restart the delay. */
    enter(target: T | null) {
      if (target === current) return;
      current = target;
      clearTimeout(timer);
      timer = setTimeout(() => show(target), shown ? SWITCH_DELAY : SHOW_DELAY);
    },
    /** Keeps showing the same target, because the pointer moved onto the tooltip itself. */
    hold() {
      current = shown;
      clearTimeout(timer);
    },
    /** Hides now, but still shows a target that was just entered. */
    hide: () => show(null),
    /** Hides until another target, or the same one again, is entered. */
    dismiss() {
      clearTimeout(timer);
      show(null);
    },
  };
}
