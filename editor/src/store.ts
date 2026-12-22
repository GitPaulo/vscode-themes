import type { Edit } from '../server/edit.ts';
import type { EditorState } from '../server/state.ts';
import { findTarget, sameTarget, type Target } from '../server/target.ts';

export interface Api {
  load(): Promise<EditorState>;
  edit(edit: Edit): Promise<EditorState>;
}

export interface Snapshot {
  state: EditorState | null;
  /** A color being changed that is shown in the preview but may not be saved yet. */
  draft: { target: Target; value: string } | null;
  error: string | null;
  canUndo: boolean;
  canRedo: boolean;
}

interface Change {
  target: Target;
  before: string | null;
  after: string | null;
}

export type Store = ReturnType<typeof createStore>;

export function createStore(api: Api, saveDelay = 250) {
  let snapshot: Snapshot = { state: null, draft: null, error: null, canUndo: false, canRedo: false };
  const listeners = new Set<() => void>();
  const undoStack: Change[] = [];
  const redoStack: Change[] = [];
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  // Requests run one at a time so that each edit sees the result of the previous one.
  let queue = Promise.resolve();

  function update(patch: Partial<Snapshot>) {
    snapshot = { ...snapshot, ...patch, canUndo: undoStack.length > 0, canRedo: redoStack.length > 0 };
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
        undoStack.push({ target: saved, before, after: value });
        redoStack.length = 0;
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

  function step(from: Change[], to: Change[], value: 'before' | 'after', expected: 'before' | 'after') {
    flush();
    return enqueue(async () => {
      const change = from.at(-1);
      if (!change) return;
      if (savedValue(change.target) !== change[expected]) {
        from.pop();
        throw new Error(`Skipped one step, because its color in ${change.target.file} was changed elsewhere.`);
      }
      // Only move the step once it succeeded, so that it can be retried.
      await submit(change.target, change[value], change[expected]);
      from.pop();
      to.push(change);
      update({});
    });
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
    undo: () => step(undoStack, redoStack, 'before', 'after'),
    redo: () => step(redoStack, undoStack, 'after', 'before'),
    reportError: (error: string) => update({ error }),
    dismissError: () => update({ error: null }),
  };
}
