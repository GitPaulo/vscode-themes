import type { Edit } from '../server/edit.ts';
import type { EditorState, Theme } from '../server/state.ts';
import { sameTarget, type Api } from './store.ts';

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
  const { scope, file, path } = target;
  const isOwn = newRule.file === file;
  const next = (offset: number) => ({ file, path: ['tokenColors', Number(path[1]) + offset, 'settings', 'foreground'] });

  if (scope !== undefined && expected === null && value !== null) {
    // Unlike the real editor, this does not pass the rule on to themes that extend this one.
    if (!isOwn) return theme;
    const id = `syntax:${tokenColors.length}`;
    return {
      ...theme,
      tokenColors: [...tokenColors, { scope, settings: { foreground: value } }],
      entries: [...entries, { id, kind: 'syntax', label: scope, value, file, path }],
      newRule: next(1),
    };
  }
  if (value === null) {
    if (!isOwn) return theme;
    return { ...theme, tokenColors: tokenColors.slice(0, -1), entries: entries.filter((e) => !sameTarget(e, target)), newRule: next(0) };
  }
  return { ...theme, entries: entries.map((e) => (sameTarget(e, target) ? { ...e, value } : e)) };
}
