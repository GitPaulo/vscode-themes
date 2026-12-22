import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROOT } from '../../scripts/lib/themes.mjs';
import { readState, type Theme } from '../server/state.ts';
import { matchingRules, ownScope, tokenChoices } from './colors.ts';
import { highlight, languageOf, markerRules } from './highlight.ts';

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

test('a token offers its own rule and the color that applies without it', () => {
  const rules = [['keyword', 'storage'], ['string'], ['comment', 'string.regexp'], ['keyword.other.unit']];
  const theme = {
    tokenColors: rules.map((scope) => ({ scope, settings: { foreground: '#ffffff' } })),
    entries: [...rules.map((scope, i) => ({ id: `syntax:${i}`, kind: 'syntax', label: scope.join(', '), rule: scope.join(', ') })), { id: 'ui:editor.foreground', kind: 'ui', label: 'editor.foreground' }],
    newRule: { file: '', path: [] },
  } as unknown as Theme;
  const choose = (scope: string) => {
    const { choices, initial } = tokenChoices(theme, ['source.go', scope]);
    return [choices.map((e) => (e.isNew ? `new ${e.rule}` : e.label)), initial];
  };
  assert.deepEqual(choose('keyword.other.unit.go'), [['keyword.other.unit', 'keyword, storage'], 0]);
  assert.deepEqual(choose('keyword.control.go'), [['new keyword.control', 'keyword, storage'], 0]);
  assert.deepEqual(choose('string.go'), [['string', 'editor.foreground'], 0]);
  assert.deepEqual(choose('string.regexp.go'), [['new string.regexp', 'comment, string.regexp'], 1]);
  assert.deepEqual(choose('variable.go'), [['new variable', 'editor.foreground'], 0]);
  assert.deepEqual(choose('meta.block.go'), [['editor.foreground'], 0]);
});

test('the first matching rule is the one that colors the token', async () => {
  const { themes, samples } = readState(ROOT);
  for (const { name, tokenColors } of themes) {
    for (const sample of samples) {
      const lines = await highlight(sample.code, languageOf(sample.name), markerRules(tokenColors));
      for (const { text, rule, scopes } of lines.flat()) {
        if (text.trim()) assert.equal(matchingRules(tokenColors, scopes)[0] ?? null, rule, `${name} / ${sample.name}: ${text} (${scopes.join(' ')})`);
      }
    }
  }
});
