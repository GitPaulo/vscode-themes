import type { Edit } from '../server/edit.ts';
import type { EditorState, Entry, Theme } from '../server/state.ts';
import { findTarget, type Target } from '../server/target.ts';
import type { Api } from './store.ts';

/** Stands in for the server on the published site: colors can be changed and undone, but only in this tab. */
export function createDemoApi(load: () => Promise<EditorState>): Api {
  let state: Promise<EditorState> | undefined;
  const current = () => (state ??= load());

  return {
    load: current,
    async edit(edit) {
      const { themes, ...rest } = await current();
      const next = {
        ...rest,
        themes: themes.map((theme) => applyEdit(theme, edit)),
      };
      state = Promise.resolve(next);
      return next;
    },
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
