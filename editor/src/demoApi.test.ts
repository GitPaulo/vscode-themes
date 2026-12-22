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
