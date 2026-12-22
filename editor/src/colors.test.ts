import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Theme } from '../server/state.ts';
import { ownScope, tokenChoices } from './colors.ts';

test('the own scope of a token applies to every language', () => {
  assert.equal(ownScope(['source.go', 'keyword.other.unit.hexadecimal.go']), 'keyword.other.unit.hexadecimal');
  assert.equal(ownScope(['text.html.markdown', 'meta.embedded', 'source.js', 'string.quoted.js']), 'string.quoted');
  assert.equal(ownScope(['source.python', 'keyword.operator.quantifier.regexp']), 'keyword.operator.quantifier.regexp');
});

test('plain text and larger sections have no scope of their own', () => {
  assert.equal(ownScope(['source.go']), undefined);
  assert.equal(ownScope(['source.ts', 'meta.block.ts']), undefined);
  assert.equal(ownScope([]), undefined);
});

test('a token offers its own rule first, unless its current rule already names it', () => {
  const rule = (...scope: string[]) => ({ scope, settings: { foreground: '#ffffff' } });
  const theme = { tokenColors: [rule('keyword', 'storage'), rule('string'), rule('comment', 'string.regexp')] } as unknown as Theme;
  const choose = (id: string, scope: string) => tokenChoices(theme, id, ['source.go', scope]);
  assert.deepEqual(choose('syntax:0', 'keyword.other.unit.go'), { ids: ['syntax:3', 'syntax:0'], newScope: 'keyword.other.unit' });
  assert.deepEqual(choose('ui:editor.foreground', 'variable.other.go'), { ids: ['syntax:3', 'ui:editor.foreground'], newScope: 'variable.other' });
  assert.deepEqual(choose('syntax:2', 'string.regexp.go'), { ids: ['syntax:2', 'syntax:3'], newScope: 'string.regexp' });
  assert.deepEqual(choose('syntax:1', 'string.go'), { ids: ['syntax:1'] });
});
