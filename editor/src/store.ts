import type { Edit } from '../server/edit.ts';
import type { NewTheme } from '../server/manage.ts';
import type { EditorState } from '../server/state.ts';
import { findTarget, sameTarget, type Target } from '../server/target.ts';

export interface Api {
  load(): Promise<EditorState>;
  edit(edit: Edit): Promise<EditorState>;
  create(theme: NewTheme): Promise<EditorState>;
  delete(theme: { name: string }): Promise<EditorState>;
}

export interface Snapshot {
  state: EditorState | null;
  /** A color being changed that is shown in the preview but may not be saved yet. */
  draft: { target: Target; value: string } | null;
  error: string | null;
  /** Saved changes since the page was opened, oldest first. */
  history: readonly Change[];
  /** How many of them apply. The ones after that were undone. */
  position: number;
}

export interface Change {
  target: Target;
  before: string | null;
  after: string | null;
}

export type Store = ReturnType<typeof createStore>;

export function createStore(api: Api, saveDelay = 250) {
  let snapshot: Snapshot = { state: null, draft: null, error: null, history: [], position: 0 };
  const listeners = new Set<() => void>();
  let history: readonly Change[] = [];
  let position = 0;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  // Requests run one at a time so that each edit sees the result of the previous one.
  let queue = Promise.resolve();

  function update(patch: Partial<Snapshot>) {
    snapshot = { ...snapshot, ...patch, history, position };
    listeners.forEach((listener) => listener());
  }

  function receive(next: EditorState) {
    // While src/ is invalid, keep showing the last themes that loaded.
    const themes = next.problems.length ? (snapshot.state?.themes ?? []) : next.themes;
    update({ state: { ...next, themes } });
  }

  function enqueue(task: () => Promise<void>) {
    queue = queue.then(task).catch(async (e) => {
      // Fall back to the saved color, unless a newer one is still waiting to be saved.
      const draft = saveTimer === undefined ? null : snapshot.draft;
      update({ error: e instanceof Error ? e.message : String(e), draft });
      await api.load().then(receive, () => {});
    });
    return queue;
  }

  async function submit(target: Target, value: string | null, expected: string | null) {
    try {
      receive(await api.edit({ file: target.file, path: target.path, rule: target.rule, value, expected }));
    } catch (e) {
      throw new Error(`${value ?? 'The change'} was not saved. ${e instanceof Error ? e.message : e}`);
    }
    update({ error: null });
  }

  function savedValue(target: Target) {
    const entries = snapshot.state?.themes.flatMap((t) => t.entries) ?? [];
    return findTarget(entries, target)?.value ?? null;
  }

  /** New rules go last, also if others were added since this one was chosen. */
  function atTheEnd(target: Target): Target {
    const theme = snapshot.state?.themes.find((t) => t.newRule.file === target.file);
    return theme && target.rule !== undefined ? { ...target, path: theme.newRule.path } : target;
  }

  /** Saves a color immediately. `null` removes a per-theme override or a syntax rule. */
  function save(target: Target, value: string | null) {
    flush();
    return enqueue(async () => {
      const before = savedValue(target);
      if (before !== value) {
        const saved = before === null ? atTheEnd(target) : target;
        await submit(saved, value, before);
        history = [...history.slice(0, position), { target: saved, before, after: value }];
        position = history.length;
      }
      const { draft } = snapshot;
      const isSaved = draft && sameTarget(draft.target, target) && draft.value === value;
      update(isSaved ? { draft: null } : {});
    });
  }

  /** Shows a color immediately and saves it once changes pause. */
  function change(target: Target, value: string) {
    const isFirst = !snapshot.draft || !sameTarget(snapshot.draft.target, target);
    if (isFirst) flush();
    update({ draft: { target, value } });
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, saveDelay);
    // Nothing in the preview uses a new rule until it is saved, so do not wait.
    if (isFirst && target.rule !== undefined && savedValue(target) === null) flush();
  }

  function flush() {
    if (saveTimer === undefined) return;
    clearTimeout(saveTimer);
    saveTimer = undefined;
    if (snapshot.draft) void save(snapshot.draft.target, snapshot.draft.value);
  }

  /**
   * Undoes or redoes changes until the chosen one is the latest that applies, or none if it is `null`. The choice is
   * made when its turn comes, because saving a pending color first can change the history.
   */
  function travel(choose: () => Change | null | undefined) {
    flush();
    return enqueue(async () => {
      const goal = choose();
      let skipped = 0;
      while (goal !== undefined) {
        const end = goal ? history.indexOf(goal) + 1 : 0;
        if (end === position || (goal && end === 0)) break;
        const isUndo = end < position;
        const index = isUndo ? position - 1 : position;
        const { target, before, after } = history[index];
        const [from, to] = isUndo ? [after, before] : [before, after];
        if (savedValue(target) === from) {
          // Only move once it succeeded, so that it can be retried.
          await submit(target, to, from);
          position = isUndo ? index : index + 1;
        } else {
          history = history.toSpliced(index, 1);
          if (isUndo) position = index;
          skipped++;
        }
        update({});
      }
      if (skipped === 1) throw new Error('Skipped one change, because its color was changed elsewhere.');
      if (skipped) throw new Error(`Skipped ${skipped} changes, because their colors were changed elsewhere.`);
    });
  }

  /** Adds or deletes a theme. Resolves to an error message, or `null` if it worked. */
  async function manage(request: () => Promise<EditorState>, onSuccess = () => {}) {
    flush();
    let error: string | null = null;
    await enqueue(async () => {
      try {
        const next = await request();
        onSuccess();
        receive(next);
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
        await api.load().then(receive, () => {});
      }
    });
    return error;
  }

  /** Changes to files that no longer exist cannot be undone, nor should they apply to a later theme with that name. */
  function forget(theme: string) {
    const isGone = (change: Change) => change.target.file.startsWith(`${theme}/`);
    position -= history.slice(0, position).filter(isGone).length;
    history = history.filter((change) => !isGone(change));
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    refresh: () => enqueue(async () => receive(await api.load())),
    save,
    change,
    flush,
    undo: () => travel(() => (position > 0 ? (history[position - 2] ?? null) : undefined)),
    redo: () => travel(() => history[position]),
    /** Goes back or forward to right after a change, or to before all of them. */
    goTo: (change: Change | null) => travel(() => change),
    createTheme: (theme: NewTheme) => manage(() => api.create(theme)),
    deleteTheme: (name: string) => manage(() => api.delete({ name }), () => forget(name)),
    reportError: (error: string) => update({ error }),
    dismissError: () => update({ error: null }),
  };
}
