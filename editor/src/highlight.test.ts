import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHighlighter } from 'shiki';
import { ROOT } from '../../scripts/lib/themes.mjs';
import { readState } from '../server/state.ts';
import { highlight, languageOf, markerRules } from './highlight.ts';

const { themes, samples } = readState(ROOT);

test('every sample has a known language', () => {
  assert.deepEqual(samples.filter((s) => languageOf(s.name) === 'text').map((s) => s.name), []);
  assert.equal(languageOf('verilog.v'), 'verilog');
});

test('languages embedded in Markdown are highlighted without having been loaded before', async () => {
  const markers = markerRules([{ scope: 'string', settings: { foreground: '#ffffff' } }]);
  const lines = await highlight('---\na: "b"\n---\n\n```js\n"c"\n```\n', 'md', markers);
  assert.deepEqual(lines.flat().filter((t) => t.rule === 0).map((t) => t.text).join(''), 'a"b""c"');
});

test('rule markers resolve to the same colors as highlighting with the real theme', async () => {
  const shiki = await createHighlighter({ themes: [], langs: samples.map((s) => languageOf(s.name)) });

  for (const theme of themes) {
    const foreground = theme.entries.find((e) => e.id === 'ui:editor.foreground')!.value;
    await shiki.loadTheme({
      name: theme.name,
      type: 'dark',
      colors: { 'editor.foreground': foreground, 'editor.background': '#000000' },
      tokenColors: structuredClone(theme.tokenColors),
    });
    for (const { name, code } of samples) {
      const lang = languageOf(name);
      const expected = shiki.codeToTokens(code, { lang, theme: theme.name }).tokens
        .map((line) => perCharacter(line.map((t) => [t.content, t.color!, t.fontStyle ?? 0])));
      const actual = (await highlight(code, lang, markerRules(theme.tokenColors)))
        .map((line) => perCharacter(line.map((t) => [
          t.text,
          t.rule === null ? foreground : theme.tokenColors[t.rule].settings.foreground!,
          Number(t.italic) + 2 * Number(t.bold) + 4 * Number(t.underline) + 8 * Number(t.strikethrough),
        ])));
      assert.deepEqual(actual, expected, `${theme.name} / ${name}`);
    }
  }
});

// Token boundaries may differ, and whitespace color is invisible, so compare visible characters.
function perCharacter(tokens: [text: string, color: string, fontStyle: number][]) {
  return tokens.flatMap(([text, color, fontStyle]) =>
    [...text].filter((c) => c.trim()).map((c) => `${c} ${color.toLowerCase()} ${fontStyle}`));
}
