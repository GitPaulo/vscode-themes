import type { CSSProperties } from 'react';
import type { Theme } from '../server/state.ts';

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

/**
 * The scope that a rule for just this kind of token would use: its most specific one, for every language.
 * `undefined` if it has none, because it is plain text or only part of a larger section.
 */
export function ownScope(scopes: string[]): string | undefined {
  const scope = scopes.at(-1);
  if (scopes.length < 2 || !scope || /^(source|text|meta)\b/.test(scope)) return undefined;
  const languages = scopes.filter((s) => /^(source|text)\./.test(s)).flatMap((s) => s.split('.').slice(1));
  const segments = scope.split('.');
  return segments.length > 1 && languages.includes(segments.at(-1)!) ? segments.slice(0, -1).join('.') : scope;
}

/**
 * How a clicked token can be colored: through the rule that colors it now, or through a rule of its own that does not
 * exist yet. The first one is the best match for what was clicked.
 */
export function tokenChoices(theme: Theme, currentId: string, scopes: string[]): { ids: string[]; newScope?: string } {
  const scope = ownScope(scopes);
  const rule = currentId.startsWith('syntax:') ? theme.tokenColors[Number(currentId.slice('syntax:'.length))] : undefined;
  const ruleScopes = [rule?.scope ?? []].flat().flatMap((s) => s.split(',')).map((s) => s.trim());
  const isListed = ruleScopes.some((s) => s === scope || s === scopes.at(-1));
  if (!scope || (isListed && ruleScopes.length === 1)) return { ids: [currentId] };
  return { ids: isListed ? [currentId, newRuleId(theme)] : [newRuleId(theme), currentId], newScope: scope };
}

/** The id that the next rule of a theme gets, so that it stays selected while it is being added. */
export const newRuleId = (theme: Theme) => `syntax:${theme.tokenColors.length}`;
