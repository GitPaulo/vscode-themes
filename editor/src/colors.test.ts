import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROOT } from '../../scripts/lib/themes.mjs';
import { readState, type Entry, type Theme } from '../server/state.ts';
import { findEntry, hasHue, labelFor, matchingRules, ownScope, tokenChoices } from './colors.ts';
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

test('a token offers every color that could apply, most specific first, and a rule of its own if that would win', () => {
  const rules = [['keyword', 'storage'], ['string'], ['comment', 'string.regexp'], ['keyword.other.unit'], ['keyword.other'], ['storage.type.go', 'storage.x']];
  const theme = {
    tokenColors: rules.map((scope) => ({ scope, settings: { foreground: '#ffffff' } })),
    entries: [...rules.map((scope, i) => ({ id: `syntax:${i}`, kind: 'syntax', label: scope.join(', '), rule: scope.join(', '), value: '#ffffff' })), { id: 'ui:editor.foreground', kind: 'ui', label: 'editor.foreground', value: '#ffffff' }],
    newRule: { file: '', path: [] },
  } as unknown as Theme;
  const choose = (scope: string) => {
    const { choices, applied } = tokenChoices(theme, ['source.go', scope]);
    return choices.map((e, i) => `${i === applied ? '> ' : ''}${e.isNew ? '+ ' : ''}${e.label}`);
  };
  assert.deepEqual(choose('keyword.other.unit.go'), ['> keyword.other.unit', 'keyword.other', 'keyword, storage', 'editor.foreground']);
  assert.deepEqual(choose('keyword.control.go'), ['+ keyword.control', '> keyword, storage', 'editor.foreground']);
  assert.deepEqual(choose('string.regexp.go'), ['+ string.regexp', '> comment, string.regexp', 'string', 'editor.foreground']);
  assert.deepEqual(choose('variable.go'), ['+ variable', '> editor.foreground']);
  assert.deepEqual(choose('meta.block.go'), ['> editor.foreground']);
  // `storage.type` would lose to `storage.type.go`.
  assert.deepEqual(choose('storage.type.go'), ['+ storage.type.go', '> storage.type.go, storage.x', 'keyword, storage', 'editor.foreground']);
  // No rule can match a scope with a space.
  assert.deepEqual(choose('string.\tRAW.go'), ['> string', 'editor.foreground']);
});

test('an entry is found again after a rule moved or a UI color was overridden', () => {
  const rule = { id: 'syntax:4', kind: 'syntax', label: 'a', rule: 'a', value: '#000', file: 'x', path: ['tokenColors', 4] } as Entry;
  const color = { id: 'ui:a', kind: 'ui', label: 'a', value: '#000', file: 'base', path: ['colors', 'a'] } as Entry;
  const moved = [{ ...rule, id: 'syntax:3', path: ['tokenColors', 3] }, { ...rule, rule: 'b' }, { ...color, file: 'x' }];
  assert.equal(findEntry(moved, rule), moved[0]);
  assert.equal(findEntry(moved, color), moved[2]);
});

test('a label starts with the scope that matches the token', () => {
  const entry = { label: 'keyword, storage, storage.type', rule: 'keyword, storage, storage.type', value: '#000' } as Entry;
  assert.equal(labelFor(entry, ['source.go', 'storage.type.go']), 'storage.type, keyword, storage');
  assert.equal(labelFor(entry, []), entry.label);
});

test('white, grey and black have no hue', () => {
  assert.deepEqual(['#fff', '#FFffff', '#22222280', '#000f'].map(hasHue), [false, false, false, false]);
  assert.deepEqual(['#ffe', '#4f4c4c', '#0000ff80'].map(hasHue), [true, true, true]);
});

test('a rule without a color passes on the one of a broader rule, and longer parents win', () => {
  const fg = { foreground: '#ffffff' };
  const first = (rules: [string, object][], scopes: string[]) => matchingRules(rules.map(([scope, settings]) => ({ scope, settings })), scopes)[0];
  const parameter = ['source.go', 'variable.parameter.go'];
  assert.equal(first([['variable', fg], ['variable.parameter', { fontStyle: 'italic' }], ['source.go variable', fg]], parameter), 0);
  assert.equal(first([['variable', fg], ['source.go variable', fg]], parameter), 1);
  assert.equal(first([['source.go variable', fg], ['source variable', fg]], parameter), 0);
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
