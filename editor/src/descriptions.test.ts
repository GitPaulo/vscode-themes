import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeEntry, describeScopes } from './descriptions.ts';

test('describes the most specific known scope', () => {
  assert.equal(describeScopes(['source.ts', 'meta.block.ts', 'keyword.control.flow.ts']), describeScopes(['keyword.control']));
  assert.notEqual(describeScopes(['keyword.control']), describeScopes(['keyword']));
  assert.equal(describeScopes(['string.quoted', 'nonsense.scope']), describeScopes(['string']));
  assert.equal(describeScopes(['constructor']), undefined);
});

test('describes each kind of color', () => {
  const describe = (kind: 'ui' | 'syntax' | 'semantic', label: string) => describeEntry({ id: '', kind, label, value: '', file: '', path: [] });
  assert.match(describe('ui', 'statusBar.background')!, /Status Bar background/);
  assert.equal(describe('semantic', 'parameter.declaration:java'), describe('semantic', 'parameter'));
  assert.equal(describe('syntax', 'source.js keyword.operator, string'), describeScopes(['keyword.operator']));
  assert.equal(describe('ui', 'unknown.key'), undefined);
});
