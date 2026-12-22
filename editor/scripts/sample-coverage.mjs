#!/usr/bin/env node
// Reports how much of its grammar each file in test_files/ shows, to help find missing language features.
// Usage: npm run coverage -w editor [-- <file name>...]   With file names, also lists the scopes that are missing.

import { createHighlighter, bundledLanguages } from 'shiki';
import { ROOT } from '../../scripts/lib/themes.mjs';
import { readState } from '../server/state.ts';
import { highlight, languageOf, markerRules } from '../src/highlight.ts';

/** Scopes that valid, modern code cannot show, per file. */
const NOT_APPLICABLE = {
  // The grammar also covers TypeScript and JSX, which ts.ts and tsx.tsx show.
  'js.js': [
    /^storage\.type\.(enum|interface|namespace|type)\.js$/, /^support\.type\.(builtin|primitive)\.js$/, /^support\.class\.component/,
    /^entity\.name\.(tag|type)\.(js|namespace|alias|enum|interface|module)/, /^entity\.other\.attribute-name(\.namespace)?\.js$/,
    /^keyword\.control\.(intrinsic|new|require|satisfies|type)\.js$/, /^keyword\.operator\.(definiteassignment|optional|type)\b/,
    /^keyword\.operator\.expression\.(extends|infer|is|keyof)\.js$/, /^variable\.other\.enummember/, /^constant\.character\.entity/,
    /^punctuation\.(decorator|separator\.namespace)\b/, /^punctuation\.definition\.(entity|tag|typeparameters)\b.*js$/,
  ],
  // One name for the functions of each of about 100 PHP extensions, which always share a color.
  'php.php': [/^support\.function\.[\w-]+\.php$/],
};
/** Replaced or reserved syntax: `assert` imports, `package`, and TypeScript's internal `intrinsic`. */
const LEGACY = /^keyword\.control(\.assert|\.intrinsic)?\.(js|ts|tsx)$/;

const { themes, samples } = readState(ROOT);
const requested = process.argv.slice(2);
const shiki = await createHighlighter({ themes: ['github-dark'], langs: samples.map((s) => languageOf(s.name)) });

/**
 * Scope names a grammar can produce, except errors, names that are computed from the code, and names that say where
 * something is, or which language is embedded, rather than what it is.
 */
function scopeNames(grammar) {
  const names = new Set();
  const visit = (node) => {
    if (typeof node !== 'object' || node === null) return;
    for (const [key, value] of Object.entries(node)) {
      if ((key === 'name' || key === 'contentName') && typeof value === 'string') {
        for (const name of value.split(/\s+/)) if (name && !/\$|^invalid|\.illegal|^(meta|source|text)\.|^punctuation\.(section|whitespace)\./.test(name)) names.add(name);
      } else visit(value);
    }
  };
  visit([grammar.patterns, grammar.repository, grammar.injections]);
  return names;
}

const typescript = scopeNames((await bundledLanguages.typescript()).default.at(-1));

for (const { name, code } of samples) {
  if (requested.length && !requested.includes(name)) continue;
  const lang = languageOf(name);
  const { tokens } = shiki.codeToTokens(code, { lang, theme: 'github-dark', includeExplanation: 'scopeName' });
  const shown = new Set(tokens.flat().flatMap((t) => t.explanation.flatMap((e) => e.scopes.map((s) => s.scopeName))));
  const all = scopeNames((await bundledLanguages[lang]()).default.at(-1));
  for (const scope of all) {
    if (LEGACY.test(scope) || NOT_APPLICABLE[name]?.some((pattern) => pattern.test(scope))) all.delete(scope);
    // Everything that TSX shares with TypeScript is in ts.ts.
    if (name === 'tsx.tsx' && typescript.has(scope.replace(/\.tsx$/, '.ts'))) all.delete(scope);
  }
  const missing = [...all].filter((scope) => !shown.has(scope)).sort();
  const percent = Math.round((100 * (all.size - missing.length)) / all.size);
  console.log(`${name.padEnd(18)}${String(code.trimEnd().split('\n').length).padStart(4)} lines ${String(percent).padStart(4)}% (${missing.length} of ${all.size} missing)`);
  if (requested.length) console.log(missing.map((scope) => `  ${scope}`).join('\n'));
}

if (!requested.length) {
  for (const { label, tokenColors } of themes) {
    const used = new Set();
    for (const { name, code } of samples) {
      for (const token of (await highlight(code, languageOf(name), markerRules(tokenColors))).flat()) used.add(token.rule);
    }
    const unused = tokenColors.filter((rule, i) => rule.settings.foreground && !used.has(i)).map((rule) => [rule.scope].flat()[0]);
    console.log(`\n${label}: ${unused.length} rules not shown by any sample${unused.length ? `: ${unused.join(', ')}` : ''}`);
  }
}
