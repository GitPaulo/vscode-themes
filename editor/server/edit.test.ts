import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, test, type TestContext } from 'node:test';
import { applyEdit, EditError } from './edit.ts';
import { readState } from './state.ts';

const BASE = `{
  // Shared colors
  "colors": {
    "editor.background": "#222222", // main surface
    "tab.border": "#333333"
  }
}
`;
const PARENT_METADATA = `{
  // Parent theme
  "type": "dark"
}
`;
const PARENT_SYNTAX = `{
  "tokenColors": [
    { "scope": "strong", "settings": { "fontStyle": "bold" } },
    { "scope": ["keyword"], "settings": { "foreground": "#aaaaaa" } } // keep me
  ],
  "semanticTokenColors": { "type": "#bbbbbb", "macro": { "foreground": "#cccccc" } }
}
`;

const BACKGROUND = ['colors', 'editor.background'];
const KEYWORD = ['tokenColors', 1, 'settings', 'foreground'];

let root: string;

beforeEach((t) => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-editor-'));
  (t as TestContext).after(() => fs.rmSync(root, { recursive: true }));
  const files = {
    'package.json': JSON.stringify({
      contributes: { themes: ['parent', 'child'].map((n) => ({ label: n, path: `./themes/gitpaulo_${n}.json` })) },
    }),
    'test_files/a.ts': 'let a = 1;',
    'src/base/vscode-colors.json': BASE,
    'src/parent/metadata.json': PARENT_METADATA,
    'src/parent/syntax.json': PARENT_SYNTAX,
    'src/child/metadata.json': '{ "extends": "parent" }\n',
    'src/child/syntax.json': '{ "tokenColors": [{ "scope": "string", "settings": { "foreground": "#dddddd" } }] }\n',
  };
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
});

const read = (file: string) => fs.readFileSync(path.join(root, 'src', file), 'utf8');
const entry = (theme: string, id: string) => readState(root).themes.find((t) => t.name === theme)!.entries.find((e) => e.id === id)!;
const rejects = (edit: object, status: number) =>
  assert.throws(() => applyEdit(root, edit), (e) => e instanceof EditError && e.status === status);

test('entries point at the file that defines them, including inherited ones', () => {
  assert.deepEqual(entry('child', 'syntax:1'), { ...entry('parent', 'syntax:1'), file: 'parent/syntax.json', path: KEYWORD });
  assert.equal(entry('child', 'syntax:2').file, 'child/syntax.json');
  assert.deepEqual(entry('child', 'syntax:2').path, ['tokenColors', 0, 'settings', 'foreground']);
  assert.equal(entry('child', 'ui:tab.border').file, 'base/vscode-colors.json');
});

test('changes only the color, keeping comments and formatting', () => {
  applyEdit(root, { file: 'parent/syntax.json', path: KEYWORD, value: '#123456', expected: '#aaaaaa' });
  assert.equal(read('parent/syntax.json'), PARENT_SYNTAX.replace('#aaaaaa', '#123456'));
  assert.equal(entry('child', 'syntax:1').value, '#123456');
});

test('edits both forms of semantic color', () => {
  for (const id of ['semantic:type', 'semantic:macro']) {
    const { file, path, value } = entry('parent', id);
    applyEdit(root, { file, path, value: '#123456', expected: value });
    assert.equal(entry('parent', id).value, '#123456');
  }
});

test('an override affects its theme and children only, and removing it restores the file', () => {
  const override = { file: 'parent/metadata.json', path: BACKGROUND };
  applyEdit(root, { ...override, value: '#00000080', expected: null });
  assert.equal(entry('parent', 'ui:editor.background').file, 'parent/metadata.json');
  assert.equal(entry('child', 'ui:editor.background').value, '#00000080');
  assert.equal(read('base/vscode-colors.json'), BASE);

  applyEdit(root, { ...override, value: null, expected: '#00000080' });
  assert.equal(read('parent/metadata.json'), PARENT_METADATA);
});

test('removing an override that has no shared color can be undone', () => {
  const metadata = '{\n  "colors": {\n    "badge.background": "#111111"\n  }\n}\n';
  fs.writeFileSync(path.join(root, 'src/parent/metadata.json'), metadata);
  const override = { file: 'parent/metadata.json', path: ['colors', 'badge.background'] };
  applyEdit(root, { ...override, value: null, expected: '#111111' });
  applyEdit(root, { ...override, value: '#111111', expected: null });
  assert.equal(read('parent/metadata.json'), metadata);
});

test('adds a syntax rule for one scope, and removing it restores the file', () => {
  for (const theme of ['parent', 'child']) {
    const before = read(`${theme}/syntax.json`);
    const { newRule } = readState(root).themes.find((t) => t.name === theme)!;
    const target = { ...newRule, rule: 'constant.numeric.hexadecimal' };
    applyEdit(root, { ...target, value: '#123456', expected: null });

    const added = readState(root).themes.find((t) => t.name === theme)!;
    assert.deepEqual(added.tokenColors.at(-1), { scope: 'constant.numeric.hexadecimal', settings: { foreground: '#123456' } });
    assert.equal(added.entries.find((e) => e.label === 'constant.numeric.hexadecimal')!.value, '#123456');
    rejects({ ...target, value: '#654321', expected: null }, 409);
    rejects({ ...target, rule: 'other', value: null, expected: '#123456' }, 409);

    applyEdit(root, { ...target, value: '#654321', expected: '#123456' });
    applyEdit(root, { ...target, value: null, expected: '#654321' });
    assert.equal(read(`${theme}/syntax.json`), before);
  }
  rejects({ ...readState(root).themes[0].newRule, rule: 'a, b"', value: '#123456', expected: null }, 400);
  rejects({ file: '../package.json', path: ['tokenColors', 0, 'settings', 'foreground'], rule: 'a', value: '#123456', expected: null }, 400);
});

test('removes a syntax rule from the middle, and puts it back in the same place', () => {
  const rule = (scope: string) => `    {\n      "scope": "${scope}",\n      "settings": {\n        "foreground": "#111111"\n      }\n    }`;
  const text = `{\n  "tokenColors": [\n${rule('a')},\n${rule('b')},\n    // about c\n${rule('c')}\n  ]\n}\n`;
  fs.writeFileSync(path.join(root, 'src/child/syntax.json'), text);
  for (const [index, scope] of ['a', 'b', 'c'].entries()) {
    const target = { file: 'child/syntax.json', path: ['tokenColors', index, 'settings', 'foreground'], rule: scope };
    applyEdit(root, { ...target, value: null, expected: '#111111' });
    assert.ok(read('child/syntax.json').includes('// about c'));
    assert.deepEqual(readState(root).problems, []);
    applyEdit(root, { ...target, value: '#111111', expected: null });
    assert.deepEqual(readState(root).themes.find((t) => t.name === 'child')!.tokenColors.slice(-3).map((r) => r.scope), ['a', 'b', 'c']);
    if (scope === 'a') assert.equal(read('child/syntax.json'), text);
  }
});

test('finds a rule that has moved since the client last saw it', () => {
  const { newRule } = readState(root).themes.find((t) => t.name === 'parent')!;
  applyEdit(root, { ...newRule, rule: 'comment', value: '#111111', expected: null });
  const outdated = { ...newRule, path: ['tokenColors', 0, 'settings', 'foreground'] };
  applyEdit(root, { ...outdated, rule: 'keyword', value: '#222222', expected: '#aaaaaa' });
  applyEdit(root, { ...outdated, rule: 'comment', value: '#333333', expected: '#111111' });
  assert.deepEqual(readState(root).themes.find((t) => t.name === 'parent')!.tokenColors.map((r) => r.settings.foreground), [undefined, '#222222', '#333333']);
  rejects({ ...outdated, rule: 'comment', value: '#444444', expected: null }, 409);
});

test('refuses to remove a rule with more than a scope and a color', () => {
  const target = { file: 'parent/syntax.json', path: KEYWORD, rule: 'keyword', expected: '#aaaaaa' };
  rejects({ ...target, value: null }, 400);
  assert.equal(read('parent/syntax.json'), PARENT_SYNTAX);
});

test('adds the first syntax rule to an empty theme', () => {
  for (const text of ['{}\n', '{ "tokenColors": [] }\n', '{ "tokenColors": [{ "scope": "a", "settings": {} }, /* , */ ] }\n']) {
    fs.writeFileSync(path.join(root, 'src/child/syntax.json'), text);
    const { newRule } = readState(root).themes.find((t) => t.name === 'child')!;
    applyEdit(root, { ...newRule, rule: 'string', value: '#123456', expected: null });
    const { problems, themes } = readState(root);
    assert.deepEqual(problems, []);
    assert.deepEqual(themes.find((t) => t.name === 'child')!.tokenColors.at(-1), { scope: 'string', settings: { foreground: '#123456' } });
    applyEdit(root, { ...newRule, rule: 'string', value: null, expected: '#123456' });
    assert.deepEqual(readState(root).problems, []);
  }
});

test('tolerates empty sections', () => {
  fs.writeFileSync(path.join(root, 'src/parent/metadata.json'), '{ "colors": null }');
  assert.deepEqual(readState(root).problems, []);
});

test('refuses to overwrite a color that changed on disk', () => {
  rejects({ file: 'base/vscode-colors.json', path: BACKGROUND, value: '#123456', expected: '#999999' }, 409);
  rejects({ file: 'parent/metadata.json', path: BACKGROUND, value: '#123456', expected: '#222222' }, 409);
  assert.equal(read('base/vscode-colors.json'), BASE);
});

test('rejects anything that is not a known color', () => {
  const valid = { file: 'base/vscode-colors.json', path: BACKGROUND, value: '#123456', expected: '#222222' };
  rejects({ ...valid, value: 'red' }, 400);
  rejects({ ...valid, value: null }, 400);
  rejects({ ...valid, file: '../package.json' }, 400);
  rejects({ ...valid, path: ['colors', 'unknown.key'], expected: null }, 400);
  rejects({ ...valid, file: 'parent/metadata.json', path: ['type'], expected: 'dark' }, 400);
  rejects({ ...valid, file: 'parent/syntax.json', path: ['tokenColors', 1, 'scope', 0], expected: 'keyword' }, 400);
  assert.throws(() => applyEdit(root, null), EditError);
});

test('refuses edits while the sources are invalid', () => {
  fs.appendFileSync(path.join(root, 'src/child/syntax.json'), '}');
  rejects({ file: 'base/vscode-colors.json', path: BACKGROUND, value: '#123456', expected: '#222222' }, 409);
});
