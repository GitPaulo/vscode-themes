import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, test, type TestContext } from 'node:test';
import { loadThemes, ROOT } from '../../scripts/lib/themes.mjs';
import { applyEdit, EditError } from './edit.ts';
import { createTheme, deleteTheme } from './manage.ts';
import { readState } from './state.ts';
import { nameTheme } from './themeRules.ts';

let root: string;

/** `child` extends `parent`, and `plain` stands alone. */
const FILES = {
  'package.json': `${JSON.stringify({
    name: 'test',
    contributes: { themes: ['plain', 'parent', 'child'].map((n) => ({ label: `GitPaulo ${n}`, uiTheme: 'vs-dark', path: `./themes/gitpaulo_${n}.json` })) },
    license: 'x',
  }, null, 2)}\n`,
  'test_files/a.ts': 'let a = 1;',
  'src/base/vscode-colors.json': '{ "colors": { "tab.border": "#333333", "editor.background": "#222222" } }\n',
  'src/plain/metadata.json': '{ "type": "dark" }\n',
  'src/plain/syntax.json': '{\n  // Keep me\n  "tokenColors": [{ "scope": "string", "settings": { "foreground": "#aaaaaa" } }]\n}\n',
  'src/parent/metadata.json': '{ "type": "dark", "colors": { "tab.border": "#123456" } }\n',
  'src/parent/syntax.json': '{ "tokenColors": [{ "scope": ["keyword"], "settings": { "foreground": "#bbbbbb" } }], "semanticTokenColors": { "type": "#cccccc", "macro": { "foreground": "#dddddd" } } }\n',
  'src/child/metadata.json': '{ "extends": "parent" }\n',
  'src/child/syntax.json': '{ "tokenColors": [{ "scope": "string", "settings": { "foreground": "#eeeeee" } }] }\n',
};

beforeEach((t) => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-editor-'));
  (t as TestContext).after(() => fs.rmSync(root, { recursive: true }));
  for (const [file, text] of Object.entries(FILES)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
});

const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const themeOf = (name: string) => loadThemes(root).themes.find((t) => t.name === name)!;
/** Every file with its content, to check that nothing else changed. */
const files = () => Object.fromEntries(fs.readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name)).sort().map((f) => [f, fs.readFileSync(f, 'utf8')]));
const rejects = (action: () => void, status: number, message?: RegExp) =>
  assert.throws(action, (e) => e instanceof EditError && e.status === status && (message?.test(e.message) ?? true));

for (const kind of ['test', 'real']) test(`a copy of any theme looks the same, and deleting it restores every file (${kind} themes)`, () => {
  if (kind === 'real') {
    fs.rmSync(path.join(root, 'src'), { recursive: true });
    for (const name of ['src', 'package.json']) fs.cpSync(path.join(ROOT, name), path.join(root, name), { recursive: true });
  }
  const before = files();
  for (const { name: from } of loadThemes(root).themes) {
    createTheme(root, { name: 'Zz Test Copy', from });
    assert.deepEqual(loadThemes(root).problems, []);
    const [source, copy] = [themeOf(from), themeOf('zz-test-copy')];
    for (const key of ['meta', 'colors', 'tokenColors', 'semanticTokenColors'] as const) assert.deepEqual(copy[key], source[key], `${from} ${key}`);
    assert.equal(copy.label, 'GitPaulo Zz Test Copy');
    deleteTheme(root, { name: 'zz-test-copy' });
    assert.deepEqual(files(), before);
  }
});

test('changing a copy never changes the original, even for inherited rules and overrides', () => {
  createTheme(root, { name: 'Copy', from: 'child' });
  const others = () => readState(root).themes.filter((t) => t.name !== 'copy');
  const before = others();
  const { entries } = readState(root).themes.find((t) => t.name === 'copy')!;
  const own = entries.filter((e) => !e.file.startsWith('base/'));
  assert.deepEqual(own.map((e) => e.kind), ['syntax', 'syntax', 'semantic', 'semantic', 'ui']);
  for (const entry of own) applyEdit(root, { ...entry, value: '#010203', expected: entry.value });
  assert.deepEqual(others(), before);
});

test('keeps the comments of a theme that does not extend another', () => {
  createTheme(root, { name: 'Copy', from: 'plain' });
  assert.equal(read('src/copy/syntax.json'), FILES['src/plain/syntax.json']);
});

test('a theme that others extend, the last theme and an unknown theme cannot be deleted', () => {
  const before = files();
  rejects(() => deleteTheme(root, { name: 'parent' }), 409, /GitPaulo child builds on this theme/);
  for (const name of ['base', 'nope', '../src', '', '.']) rejects(() => deleteTheme(root, { name }), 404);
  for (const input of [null, {}, { name: 1 }, { name: ['plain'] }]) rejects(() => deleteTheme(root, input), 400);
  assert.deepEqual(files(), before);

  for (const name of ['child', 'parent']) deleteTheme(root, { name });
  rejects(() => deleteTheme(root, { name: 'plain' }), 409, /only theme/);
  createTheme(root, { name: 'Parent', from: 'plain' });
  assert.deepEqual(loadThemes(root).themes.map((t) => t.name), ['parent', 'plain']);
});

test('deleting also removes the built file, so that it is not packaged', () => {
  for (const name of ['plain', 'child']) {
    fs.mkdirSync(path.join(root, 'themes'), { recursive: true });
    fs.writeFileSync(path.join(root, `themes/gitpaulo_${name}.json`), '{}');
  }
  deleteTheme(root, { name: 'plain' });
  assert.deepEqual(fs.readdirSync(path.join(root, 'themes')), ['gitpaulo_child.json']);
});

test('a rejected or failed creation leaves nothing behind', () => {
  const before = files();
  for (const input of [null, {}, { name: 'x' }, { name: 1, from: 'child' }, { name: '', from: 'child' }, { name: 'plain', from: 'child' }]) {
    rejects(() => createTheme(root, input), 400);
  }
  rejects(() => createTheme(root, { name: 'x', from: 'nope' }), 404);
  assert.deepEqual(files(), before);

  fs.chmodSync(path.join(root, 'package.json'), 0o444);
  assert.throws(() => createTheme(root, { name: 'x', from: 'child' }));
  fs.chmodSync(path.join(root, 'package.json'), 0o644);
  assert.deepEqual(files(), before);

  // A file in the way is not ours to delete.
  fs.writeFileSync(path.join(root, 'src/x'), 'mine');
  assert.throws(() => createTheme(root, { name: 'x', from: 'child' }));
  assert.equal(read('src/x'), 'mine');
});

test('refuses to add or delete while the sources are broken', () => {
  fs.writeFileSync(path.join(root, 'src/plain/syntax.json'), '{ "tokenColors": [ }');
  rejects(() => createTheme(root, { name: 'x', from: 'child' }), 409);
  rejects(() => deleteTheme(root, { name: 'child' }), 409);
});

test('names always get the prefix once, and a safe folder', () => {
  const themes = [{ name: 'c', label: 'GitPaulo C' }];
  const cases: Record<string, [string, string]> = {
    'Tokyo Night': ['tokyo-night', 'GitPaulo Tokyo Night'],
    '  gitpaulo   Tokyo \n Night ': ['tokyo-night', 'GitPaulo Tokyo Night'],
    'GitPauloX': ['gitpaulox', 'GitPaulo GitPauloX'],
    'Café 2': ['cafe-2', 'GitPaulo Café 2'],
    '../../etc': ['etc', 'GitPaulo ../../etc'],
    '"Quoted" \\': ['quoted', 'GitPaulo "Quoted" \\'],
    '🌙 Moon': ['moon', 'GitPaulo 🌙 Moon'],
  };
  for (const [input, [name, label]] of Object.entries(cases)) assert.deepEqual(nameTheme(input, themes), { name, label });

  const errors: Record<string, RegExp> = {
    '': /Enter/, '   ': /Enter/, 'GitPaulo': /Enter/, 'gitpaulo ': /Enter/, '日本': /A to Z/, '---': /A to Z/,
    'Base': /reserved/, 'c': /already exists/, 'GitPaulo C': /already exists/, 'C++': /too similar to GitPaulo C\./, [('x'.repeat(41))]: /40/,
  };
  for (const [input, error] of Object.entries(errors)) {
    const result = nameTheme(input, themes);
    assert.match('error' in result ? result.error : 'accepted', error, input);
  }
});
