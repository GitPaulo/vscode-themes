import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../../scripts/lib/themes.mjs';
import { applyEdit } from '../server/edit.ts';
import { readState } from '../server/state.ts';
import { createDemoApi } from './demoApi.ts';
import { createStore } from './store.ts';

test('the demo changes and undoes a color in every theme that shares it', async () => {
  const original = readState(ROOT);
  const store = createStore(createDemoApi(async () => original));
  await store.refresh();
  const colors = (id: string) => store.getSnapshot().state!.themes.map((t) => t.entries.find((e) => e.id === id)?.value);
  const before = colors('ui:tab.border');

  const { file, path } = original.themes[0].entries.find((e) => e.id === 'ui:tab.border')!;
  await store.save({ file, path }, '#123456');
  assert.deepEqual(colors('ui:tab.border'), original.themes.map(() => '#123456'));
  await store.undo();
  assert.deepEqual(colors('ui:tab.border'), before);
  assert.deepEqual(original, readState(ROOT));
});

test('the demo adds and removes syntax rules like the server does', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-editor-'));
  t.after(() => fs.rmSync(root, { recursive: true }));
  for (const name of ['src', 'test_files', 'package.json']) fs.cpSync(path.join(ROOT, name), path.join(root, name), { recursive: true });

  const original = readState(root);
  const demo = createDemoApi(async () => original);
  const both = async (edit: Parameters<typeof demo.edit>[0]) => {
    applyEdit(root, edit);
    assert.deepEqual(await demo.edit(edit), readState(root));
  };
  // `default` extends `minimal`, so a rule in the middle of `minimal` moves the rules of both.
  for (const { newRule } of original.themes) {
    const last = { ...newRule, scope: 'test.last' };
    const middle = { ...newRule, path: newRule.path.with(1, 1), scope: 'test.middle' };
    if (Number(newRule.path[1]) < 1) continue;
    await both({ ...last, value: '#123456', expected: null });
    await both({ ...middle, value: '#654321', expected: null });
    await both({ ...middle, value: null, expected: '#654321' });
    await both({ ...last, value: null, expected: '#123456' });
  }
  assert.deepEqual(await demo.load(), original);
});
