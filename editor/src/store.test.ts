import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { ROOT } from '../../scripts/lib/themes.mjs';
import { applyEdit, type Edit } from '../server/edit.ts';
import { createTheme, deleteTheme } from '../server/manage.ts';
import { readState, type EditorState } from '../server/state.ts';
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
    create: async () => read(),
    delete: async () => read(),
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
  assert.equal(store.getSnapshot().position, 0);
  await store.redo();
  assert.equal(colors.a, '#001');
  await store.save(B, '#222');
  assert.equal(store.getSnapshot().history.length, 2);
});

test('a rejected edit reports the error and shows the color on disk', async () => {
  const { store, colors } = await setup();
  colors.a = '#fff';
  await store.save(A, '#001');
  const { error, draft, state, history } = store.getSnapshot();
  assert.deepEqual([error, draft, state?.themes[0].entries[0].value, history], ['#001 was not saved. changed on disk', null, '#fff', []]);
});

test('undo can be retried after a temporary failure', async () => {
  const { store, colors, backend } = await setup();
  await store.save(A, '#001');
  backend.isDown = true;
  await store.undo();
  assert.equal(store.getSnapshot().position, 1);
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

test('going to a change undoes or redoes everything in between', async () => {
  const { store, colors } = await setup();
  await store.save(A, '#001');
  await store.save(B, '#222');
  await store.save(A, '#003');
  const { history } = store.getSnapshot();
  await store.goTo(history[0]);
  assert.deepEqual([colors, store.getSnapshot().position], [{ a: '#001', b: '#111' }, 1]);
  await store.goTo(null);
  assert.deepEqual([colors, store.getSnapshot().position], [{ a: '#000', b: '#111' }, 0]);
  await store.goTo(history[2]);
  assert.deepEqual([colors, store.getSnapshot().position], [{ a: '#003', b: '#222' }, 3]);
  assert.equal(store.getSnapshot().history, history);
});

test('going to a change skips colors that were changed elsewhere', async () => {
  const { store, colors } = await setup();
  await store.save(B, '#222');
  await store.save(A, '#001');
  await store.save(A, '#002');
  colors.a = '#fff';
  await store.refresh();
  await store.goTo(null);
  const { error, history, position } = store.getSnapshot();
  assert.match(error!, /Skipped 2 changes/);
  assert.deepEqual([colors, history.length, position], [{ a: '#fff', b: '#111' }, 1, 0]);
});

test('going to an undone change does nothing if saving a pending color discards it', async () => {
  const { store, colors } = await setup();
  await store.save(A, '#001');
  const [undone] = store.getSnapshot().history;
  await store.undo();
  store.change(B, '#222');
  await store.goTo(undone);
  assert.deepEqual([colors, store.getSnapshot().history.length], [{ a: '#000', b: '#222' }, 1]);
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

/** A store on a real theme folder, so that these cover the server too. */
async function setupFiles(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-editor-'));
  t.after(() => fs.rmSync(root, { recursive: true }));
  for (const name of ['src', 'test_files', 'package.json']) fs.cpSync(path.join(ROOT, name), path.join(root, name), { recursive: true });
  const store = createStore({
    load: async () => readState(root),
    edit: async (edit) => {
      applyEdit(root, edit);
      return readState(root);
    },
    create: async (theme) => { createTheme(root, theme); return readState(root); },
    delete: async (theme) => { deleteTheme(root, theme); return readState(root); },
  }, 60_000);
  await store.refresh();
  const theme = () => store.getSnapshot().state!.themes.find((t) => t.name === 'minimal')!;
  const color = (rule: string) => readState(root).themes.find((t) => t.name === 'minimal')!.entries.filter((e) => e.rule === rule).map((e) => e.value);
  return { store, theme, color };
}

test('rules that are added in quick succession are all saved once', async (t) => {
  const { store, theme, color } = await setupFiles(t);
  // All start out at the same position, because none is saved yet when the next is chosen.
  const { newRule } = theme();
  for (const [rule, value] of [['test.x', '#111111'], ['test.x', '#222222'], ['test.y', '#333333'], ['test.x', '#444444'], ['test.y', '#555555']]) {
    store.change({ ...newRule, rule }, value);
  }
  store.flush();
  await store.refresh();
  assert.deepEqual([color('test.x'), color('test.y'), store.getSnapshot().draft], [['#444444'], ['#555555'], null]);
  assert.deepEqual(theme().tokenColors.slice(-2).map((r) => r.scope), ['test.x', 'test.y']);
});

test('changing a rule while an earlier one is removed changes the right one, and undo restores both', async (t) => {
  const { store, theme, color } = await setupFiles(t);
  const before = theme().tokenColors;
  const string = theme().entries.find((e) => e.rule === 'string')!;
  const last = theme().entries.findLast((e) => e.kind === 'syntax')!;
  void store.save(string, null);
  await store.save(last, '#123456');
  assert.deepEqual([color('string'), color(last.rule!)], [[], ['#123456']]);
  await store.undo();
  await store.undo();
  assert.deepEqual([theme().tokenColors, store.getSnapshot().error], [before, null]);
});

test('deleting a theme saves its pending color first and forgets its changes, but not those of other themes', async (t) => {
  const { store } = await setupFiles(t);
  const find = (name: string) => store.getSnapshot().state!.themes.find((t) => t.name === name);
  const change = (name: string, value: string) => store.change(find(name)!.entries[0], value);
  for (const name of ['Zz A', 'Zz B', 'Zz Copy']) assert.equal(await store.createTheme({ name, from: 'minimal' }), null);
  change('zz-a', '#111111');
  change('zz-copy', '#222222');
  change('zz-b', '#333333');
  change('zz-copy', '#444444');
  store.flush();
  await store.undo();
  await store.save({ ...find('zz-copy')!.newRule, rule: 'test.x' }, '#555555');
  change('zz-copy', '#666666');
  assert.equal(await store.deleteTheme('zz-copy'), null);

  const { history, position, draft, error } = store.getSnapshot();
  assert.deepEqual([history.map((c) => c.after), position, draft, error], [['#111111', '#333333'], 2, null, null]);
  // A new theme with the same name starts without the old one's changes.
  await store.createTheme({ name: 'Zz Copy', from: 'zz-a' });
  await store.goTo(null);
  assert.equal(store.getSnapshot().error, null);
  assert.equal(find('zz-copy')!.entries[0].value, '#111111');
  await store.redo();
  assert.equal(find('zz-a')!.entries[0].value, '#111111');
});

test('a theme that cannot be added or deleted is reported to the caller only, and does not block later changes', async (t) => {
  const { store } = await setupFiles(t);
  assert.match((await store.deleteTheme('nope'))!, /no longer exists/);
  assert.match((await store.createTheme({ name: 'Minimal', from: 'minimal' }))!, /already exists/);
  assert.equal(store.getSnapshot().error, null);
  const results = await Promise.all([store.createTheme({ name: 'Zz Copy', from: 'minimal' }), store.createTheme({ name: 'Zz Copy', from: 'minimal' })]);
  assert.deepEqual(results, [null, 'GitPaulo Zz Copy already exists.']);
});
