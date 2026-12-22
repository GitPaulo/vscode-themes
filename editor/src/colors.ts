import type { CSSProperties } from 'react';
import type { TokenRule } from '../../scripts/lib/themes.mjs';
import type { Entry, Theme } from '../server/state.ts';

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

/** Indexes of all rules that could color a token, starting with the one that does. Follows the order of VS Code. */
export function matchingRules(rules: TokenRule[], scopes: string[]): number[] {
  const covers = (selector: string, scope: string) => scope === selector || scope.startsWith(`${selector}.`);
  const matches = rules.flatMap((rule, index) => (!rule.settings?.foreground ? [] : selectorsOf(rule).flatMap((selector) => {
    const [target, ...parents] = selector.split(/\s+/).reverse();
    for (let level = scopes.length - 1; level >= 0; level--) {
      if (!covers(target, scopes[level])) continue;
      let ancestor = level;
      const hasParents = parents.every((parent) => {
        while (--ancestor >= 0) if (covers(parent, scopes[ancestor])) return true;
        return false;
      });
      if (hasParents) return [{ index, rank: [level, target.split('.').length, parents.length, index] }];
    }
    return [];
  })));
  matches.sort((a, b) => b.rank.map((value, i) => value - a.rank[i]).find((difference) => difference !== 0) ?? 0);
  return [...new Set(matches.map((m) => m.index))];
}

const selectorsOf = (rule: TokenRule) => [rule.scope ?? []].flat().flatMap((s) => s.split(',')).map((s) => s.trim()).filter(Boolean);

/**
 * The colors to offer for a clicked token: a rule for exactly its scope, which may not exist yet, and the color that
 * applies without that rule. `initial` is the index of the best match for what was clicked.
 */
export function tokenChoices(theme: Theme, scopes: string[]): { choices: Entry[]; initial: number } {
  const byId = (id: string) => theme.entries.find((e) => e.id === id) ?? [];
  const matching = [...matchingRules(theme.tokenColors, scopes).map((i) => `syntax:${i}`), 'ui:editor.foreground'].flatMap(byId);
  const [current, fallback] = matching;
  const scope = ownScope(scopes);
  if (!current || !scope) return { choices: matching.slice(0, 1), initial: 0 };

  const names = [scope, scopes.at(-1)!];
  if (current.kind === 'syntax' && names.includes(current.label)) return { choices: fallback ? [current, fallback] : [current], initial: 0 };

  const own: Entry = { ...theme.newRule, id: `syntax:${theme.tokenColors.length}`, kind: 'syntax', label: scope, scope, value: current.value };
  return { choices: [own, current], initial: current.label.split(', ').some((name) => names.includes(name)) ? 1 : 0 };
}

/** Whether an entry is a rule with nothing but one scope and a color, so that removing it loses nothing else. */
export function isPlainRule(theme: Theme, { id, kind, label, value, scope }: Entry) {
  if (kind !== 'syntax' || scope !== undefined || !/^[\w+-]+(\.[\w+-]+)*$/.test(label)) return false;
  const rule = theme.tokenColors[Number(id.slice('syntax:'.length))];
  return JSON.stringify(rule) === JSON.stringify({ scope: label, settings: { foreground: value } });
}
