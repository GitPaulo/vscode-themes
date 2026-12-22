import type { CSSProperties } from 'react';

/** CSS variable that holds the color of an entry, e.g. `ui:tab.border` becomes `--ui-tab-border`. */
export const cssVariable = (id: string) => `--${id.replace(/[^\w-]/g, '-')}`;

/**
 * Props that color an element and make it selectable. `data-ids` lists the entries it uses, so clicking the
 * element can open them in the color panel.
 */
export function colored(colors: { bg?: string; fg?: string; border?: string }, scopes?: string[]) {
  const { bg, fg, border } = colors;
  const value = (id: string | undefined, fallback: string) => id && `var(${cssVariable(id)}, ${fallback})`;
  const style: CSSProperties = {
    backgroundColor: value(bg, 'transparent'),
    color: value(fg, 'inherit'),
    borderColor: value(border, 'transparent'),
  };
  return {
    style,
    'data-ids': [fg, bg, border].filter(Boolean).join(' '),
    'data-scopes': scopes?.join(' '),
  };
}

/** Like `colored`, for workbench color keys such as `tab.border`. */
export function ui({ bg, fg, border }: { bg?: string; fg?: string; border?: string }) {
  return colored({ bg: bg && `ui:${bg}`, fg: fg && `ui:${fg}`, border: border && `ui:${border}` });
}

/** Syntax rules can list dozens of scopes, so show the first and count the rest. */
export function shorten(label: string) {
  const [first, ...others] = label.split(', ');
  return { first, others };
}
