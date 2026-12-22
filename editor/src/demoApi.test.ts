import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROOT } from '../../scripts/lib/themes.mjs';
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

test('the demo adds and removes a syntax rule', async () => {
  const original = readState(ROOT);
  const store = createStore(createDemoApi(async () => original));
  await store.refresh();
  const target = { ...original.themes[0].newRule, scope: 'keyword.other' };
  await store.save(target, '#123456');
  const added = store.getSnapshot().state!.themes[0];
  assert.deepEqual(added.tokenColors.at(-1), { scope: 'keyword.other', settings: { foreground: '#123456' } });
  assert.equal(added.newRule.path[1], Number(target.path[1]) + 1);
  await store.undo();
  assert.deepEqual(store.getSnapshot().state, original);
});
