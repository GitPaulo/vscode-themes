import type { CSSProperties } from 'react';
import type { TokenRule } from '../../scripts/lib/themes.mjs';
import type { Entry, Theme } from '../server/state.ts';
import { findTarget } from '../server/target.ts';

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
  const matches = rules.flatMap((rule, index) => selectorsOf(rule).flatMap((selector) => {
    const [target, ...parents] = selector.split(/\s+/).reverse();
    return scopes.flatMap((scope, level) => {
      if (!covers(target, scope)) return [];
      let ancestor = level;
      const hasParents = parents.every((parent) => {
        while (--ancestor >= 0) if (covers(parent, scopes[ancestor])) return true;
        return false;
      });
      const hasColor = !!rule.settings?.foreground;
      return hasParents ? [{ index, level, hasColor, parents: parents.join(' '), rank: [level, target.split('.').length, ...scopes.map((_, i) => parents[i]?.length ?? 0), index] }] : [];
    });
  }));
  matches.sort((a, b) => b.rank.map((value, i) => value - a.rank[i]).find((difference) => difference !== 0) ?? 0);

  // Only the most specific rule for each scope counts. If it sets just a font style, it takes its color from a broader
  // rule with the same parents or none, which then wins over rules that are more specific than that one.
  let applied: number | undefined;
  for (let level = scopes.length - 1; level >= 0 && applied === undefined; level--) {
    const [top, ...broader] = matches.filter((m) => m.level === level);
    const colored = broader.filter((m) => m.hasColor);
    const source = top?.hasColor ? top : colored.find((m) => m.parents === top.parents) ?? colored.find((m) => !m.parents);
    applied = source?.index;
  }
  const others = matches.filter((m) => m.hasColor).map((m) => m.index);
  return [...new Set(applied === undefined ? others : [applied, ...others])];
}

const selectorsOf = (rule: TokenRule) => [rule.scope ?? []].flat().flatMap((s) => s.split(',')).map((s) => s.trim()).filter(Boolean);

/**
 * Every color that could apply to a clicked token, most specific first. `applied` is the index of the one that does.
 * If the theme has no rule for exactly this token, the first choice is to add one.
 */
export function tokenChoices(theme: Theme, scopes: string[]): { choices: Entry[]; applied: number } {
  const byId = (id: string) => theme.entries.find((e) => e.id === id) ?? [];
  const existing = [...matchingRules(theme.tokenColors, scopes).map((i) => `syntax:${i}`), 'ui:editor.foreground'].flatMap(byId);
  const [current] = existing;
  const scope = ownScope(scopes);
  const names = scope ? [scope, scopes.at(-1)!] : [];
  if (!current || names.includes(current.rule!)) return { choices: existing, applied: 0 };

  // A rule for the scope in every language can lose to an existing one for this language. Then offer one for this language too.
  const index = theme.tokenColors.length;
  const wins = (name: string) => matchingRules([...theme.tokenColors, { scope: name, settings: { foreground: current.value } }], scopes)[0] === index;
  const name = names.find(wins);
  if (!name) return { choices: existing, applied: 0 };
  const own: Entry = { ...theme.newRule, id: `syntax:${index}`, kind: 'syntax', label: name, rule: name, value: current.value, isNew: true };
  return { choices: [own, ...existing], applied: 1 };
}

/** The label of an entry, starting with whichever of its scopes matches a token, because that decides its precedence. */
export function labelFor(entry: Entry, scopes: string[]): string {
  const selectors = entry.rule?.split(', ') ?? [];
  const [best] = matchingRules(selectors.map((scope) => ({ scope, settings: { foreground: entry.value } })), scopes);
  return best === undefined ? entry.label : [selectors[best], ...selectors.toSpliced(best, 1)].join(', ');
}

/** Finds an entry again after a change, which can move a rule within its file, or a UI color to another file. */
export function findEntry(entries: Entry[], entry: Entry): Entry | undefined {
  return entry.kind === 'syntax' ? findTarget(entries, entry) : entries.find((e) => e.id === entry.id);
}

/** Whether a color has a hue. White, black and grey do not, so changing only their hue has no effect. */
export function hasHue(color: string) {
  const digits = color.slice(1);
  const size = digits.length < 6 ? 1 : 2;
  const [red, green, blue] = [0, 1, 2].map((i) => digits.slice(i * size, (i + 1) * size).toLowerCase());
  return red !== green || green !== blue;
}

/** Whether an entry is a rule with nothing but one scope and a color, so that removing it loses nothing else. */
export function isPlainRule(theme: Theme, { id, rule: scope, value, isNew }: Entry) {
  if (scope === undefined || isNew || !/^[\w+-]+(\.[\w+-]+)*$/.test(scope)) return false;
  const rule = theme.tokenColors[Number(id.slice('syntax:'.length))];
  return JSON.stringify(rule) === JSON.stringify({ scope, settings: { foreground: value } });
}
