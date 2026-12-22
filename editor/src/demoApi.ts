import type { EditorState } from '../server/state.ts';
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
        themes: themes.map((theme) => ({
          ...theme,
          entries: theme.entries.map((e) => (sameTarget(e, edit) ? { ...e, value: edit.value ?? e.value } : e)),
        })),
      };
      state = Promise.resolve(next);
      return next;
    },
  };
}
