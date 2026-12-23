import type { Edit } from '../server/edit.ts';
import type { EditorState, Entry, Theme } from '../server/state.ts';
import { findTarget, type Target } from '../server/target.ts';
import { deletionBlocker, nameTheme } from '../server/themeRules.ts';
import type { Api } from './store.ts';

/** Stands in for the server on the published site: colors and themes can be changed, but only in this tab. */
export function createDemoApi(load: () => Promise<EditorState>): Api {
  let state: Promise<EditorState> | undefined;
  const current = () => (state ??= load());
  async function change(update: (themes: Theme[]) => Theme[]) {
    const { themes, ...rest } = await current();
    const next = { ...rest, themes: update(themes) };
    state = Promise.resolve(next);
    return next;
  }

  return {
    load: current,
    edit: (edit) => change((themes) => themes.map((theme) => applyEdit(theme, edit))),
    create: ({ name, from }) => change((themes) => {
      const named = nameTheme(name, themes);
      if ('error' in named) throw new Error(named.error);
      const copy = copyTheme(themes.find((t) => t.name === from)!, named);
      return [...themes, copy].sort((a, b) => (a.name < b.name ? -1 : 1));
    }),
    delete: ({ name }) => change((themes) => {
      const blocker = deletionBlocker(name, themes);
      if (blocker) throw new Error(blocker);
      return themes.filter((t) => t.name !== name);
    }),
  };
}

/** The copy has its own version of everything but the shared UI colors, also of what the original inherits. */
function copyTheme({ tokenColors, entries }: Theme, { name, label }: Pick<Theme, 'name' | 'label'>): Theme {
  const syntax = `${name}/syntax.json`;
  return {
    name,
    label,
    tokenColors,
    entries: entries.map((e) => {
      if (e.kind === 'syntax') return { ...e, file: syntax, path: e.path.with(1, Number(e.id.slice('syntax:'.length))) };
      if (e.kind === 'semantic') return { ...e, file: syntax };
      return e.file.startsWith('base/') ? e : { ...e, file: `${name}/metadata.json` };
    }),
    newRule: { file: syntax, path: ['tokenColors', tokenColors.length, 'settings', 'foreground'] },
  };
}

function applyEdit(theme: Theme, { value, expected, ...target }: Edit): Theme {
  const { entries, tokenColors, newRule } = theme;
  const { rule, file, path } = target;
  const existing = findTarget(entries, target);
  if (value !== null && expected !== null) return { ...theme, entries: entries.map((e) => (e === existing ? { ...e, value } : e)) };
  if (rule === undefined || (value === null && !existing)) return theme;

  // Adding or removing a rule moves the ones after it, in this theme and in those that extend it.
  const ruleIndex = (e: Entry) => Number(e.id.slice('syntax:'.length));
  const sibling = entries.find((e) => e.kind === 'syntax' && e.file === file);
  const offset = newRule.file === file ? tokenColors.length - Number(newRule.path[1]) : sibling && ruleIndex(sibling) - Number(sibling.path[1]);
  if (offset === undefined) return theme;

  const index = existing ? ruleIndex(existing) : offset + Number(path[1]);
  const by = value === null ? -1 : 1;
  const move = <T extends Target>(t: T): T => (t.file === file ? { ...t, path: t.path.with(1, Number(t.path[1]) + by) } : t);
  const before = entries.filter((e) => e.kind === 'syntax' && ruleIndex(e) < index);
  const after = entries.slice(before.length + (value === null ? 1 : 0))
    .map((e) => (e.kind === 'syntax' ? { ...move(e), id: `syntax:${ruleIndex(e) + by}` } : e));
  const added: Entry[] = value === null ? [] : [{ id: `syntax:${index}`, kind: 'syntax', label: rule, value, file, path, rule }];
  return {
    ...theme,
    tokenColors: value === null ? tokenColors.toSpliced(index, 1) : tokenColors.toSpliced(index, 0, { scope: rule, settings: { foreground: value } }),
    entries: [...before, ...added, ...after],
    newRule: move(newRule),
  };
}
