import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Edit } from '../server/edit.ts';
import type { EditorState } from '../server/state.ts';
import { createStore } from './store.ts';

const A = { file: 'a.json', path: ['colors', 'a'] };
const B = { file: 'a.json', path: ['colors', 'b'] };

/** A store on an in-memory backend that, like the server, rejects edits based on an outdated color. */
async function setup() {
  const colors: Record<string, string> = { a: '#000', b: '#111' };
  const edits: Edit[] = [];
  const backend = { isDown: false };
  const read = (): EditorState => ({
    samples: [],
    problems: [],
    themes: [{
      name: 't', label: 't', tokenColors: [], newRule: { file: 't.json', path: [] },
      entries: Object.entries(colors).map(([key, value]) => ({ id: key, kind: 'ui', label: key, file: 'a.json', path: ['colors', key], value })),
    }],
  });
  const store = createStore({
    load: async () => read(),
    edit: async (edit) => {
      if (backend.isDown) throw new Error('unavailable');
      const key = edit.path[1];
      if (colors[key] !== edit.expected) throw new Error('changed on disk');
      edits.push(edit);
      colors[key] = edit.value!;
      return read();
    },
  }, 60_000);
  await store.refresh();
  return { store, colors, edits, backend };
}

test('a drag saves once, with the final color', async () => {
  const { store, colors, edits } = await setup();
  for (const color of ['#001', '#002', '#003']) store.change(A, color);
  assert.equal(store.getSnapshot().draft?.value, '#003');
  store.flush();
  await store.refresh();
  assert.deepEqual([colors.a, edits.length, store.getSnapshot().draft], ['#003', 1, null]);
});

test('moving to another color saves the pending one first', async () => {
  const { store, colors } = await setup();
  store.change(A, '#00a');
  store.change(B, '#00b');
  store.flush();
  await store.refresh();
  assert.deepEqual(colors, { a: '#00a', b: '#00b' });
});

test('a color picked while an earlier one is saving is kept', async () => {
  const { store, colors } = await setup();
  store.change(A, '#001');
  store.flush();
  store.change(A, '#002');
  await store.refresh();
  assert.equal(store.getSnapshot().draft?.value, '#002');
  store.flush();
  await store.refresh();
  assert.equal(colors.a, '#002');
});

test('undo and redo step through saved changes, including a pending one', async () => {
  const { store, colors } = await setup();
  await store.save(A, '#001');
  store.change(A, '#002');
  await store.undo();
  assert.equal(colors.a, '#001');
  await store.undo();
  assert.equal(colors.a, '#000');
  assert.equal(store.getSnapshot().canUndo, false);
  await store.redo();
  assert.equal(colors.a, '#001');
  await store.save(B, '#222');
  assert.equal(store.getSnapshot().canRedo, false);
});

test('a rejected edit reports the error and shows the color on disk', async () => {
  const { store, colors } = await setup();
  colors.a = '#fff';
  await store.save(A, '#001');
  const { error, draft, state, canUndo } = store.getSnapshot();
  assert.deepEqual([error, draft, state?.themes[0].entries[0].value, canUndo], ['#001 was not saved. changed on disk', null, '#fff', false]);
});

test('undo can be retried after a temporary failure', async () => {
  const { store, colors, backend } = await setup();
  await store.save(A, '#001');
  backend.isDown = true;
  await store.undo();
  assert.equal(store.getSnapshot().canUndo, true);
  backend.isDown = false;
  await store.undo();
  assert.equal(colors.a, '#000');
});

test('undo skips a color that was changed elsewhere, so that it does not block earlier changes', async () => {
  const { store, colors } = await setup();
  await store.save(B, '#222');
  await store.save(A, '#001');
  colors.a = '#fff';
  await store.refresh();
  await store.undo();
  assert.match(store.getSnapshot().error!, /changed elsewhere/);
  await store.undo();
  assert.deepEqual(colors, { a: '#fff', b: '#111' });
});

test('a failed save does not discard a newer color', async () => {
  const { store, colors, backend } = await setup();
  backend.isDown = true;
  const failing = store.save(A, '#001');
  store.change(B, '#00b');
  await failing;
  backend.isDown = false;
  store.flush();
  await store.refresh();
  assert.equal(colors.b, '#00b');
});

test('removing a rule can be undone, although another rule took its place', async () => {
  let rules = ['x', 'y'];
  const target = (index: number) => ({ file: 't.json', path: ['tokenColors', index, 'settings', 'foreground'] });
  const read = (): EditorState => ({
    samples: [],
    problems: [],
    themes: [{
      name: 't', label: 't', tokenColors: [], newRule: target(rules.length),
      entries: rules.map((label, i) => ({ id: `syntax:${i}`, kind: 'syntax', label, value: '#000', ...target(i) })),
    }],
  });
  const store = createStore({
    load: async () => read(),
    edit: async ({ path, scope, value }) => {
      rules = value === null ? rules.toSpliced(Number(path[1]), 1) : rules.toSpliced(Number(path[1]), 0, scope!);
      return read();
    },
  }, 60_000);
  await store.refresh();
  await store.save({ ...target(0), scope: 'x' }, null);
  assert.deepEqual(rules, ['y']);
  await store.undo();
  assert.deepEqual([rules, store.getSnapshot().error], [['x', 'y'], null]);
  await store.redo();
  assert.deepEqual(rules, ['y']);
});
