#!/usr/bin/env node
// Builds themes/gitpaulo_<theme>.json from src/base + src/<theme>/{metadata,syntax}.json.
// Usage: node scripts/build-themes.mjs [--watch]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as jsonc from 'jsonc-parser';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT, 'src');
const THEMES_DIR = path.join(ROOT, 'themes');
const BASE_FILE = path.join(SRC_DIR, 'base', 'vscode-colors.json');

const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const TOP_LEVEL_KEYS = ['$schema', 'extends', 'name', 'type', 'semanticHighlighting', 'colors', 'tokenColors', 'semanticTokenColors'];

class BuildError extends Error {}

// Problems are printed as `file:line:col: severity: message` so the VS Code watch task can surface them.
function report(problems, file, text, offset, severity, message) {
  const { line, character } = text ? lineCol(text, offset) : { line: 0, character: 0 };
  problems.push(`${file}:${line + 1}:${character + 1}: ${severity}: ${message}`);
}

function lineCol(text, offset) {
  const before = text.slice(0, offset).split('\n');
  return { line: before.length - 1, character: before.at(-1).length };
}

function readJsonc(file, problems) {
  const text = fs.readFileSync(file, 'utf8');
  const errors = [];
  const value = jsonc.parse(text, errors, { allowTrailingComma: true });
  for (const e of errors) report(problems, file, text, e.offset, 'error', jsonc.printParseErrorCode(e.error));

  const keyStack = [];
  jsonc.visit(text, {
    onObjectBegin: () => keyStack.push(new Set()),
    onObjectEnd: () => keyStack.pop(),
    onObjectProperty: (key, offset) => {
      const keys = keyStack.at(-1);
      if (keys.has(key)) report(problems, file, text, offset, 'error', `Duplicate key "${key}"`);
      keys.add(key);
    },
  });
  return { value: value ?? {}, text };
}

function checkColor(problems, file, text, jsonPath, value) {
  if (value === null || HEX.test(value)) return;
  const node = jsonc.findNodeAtLocation(jsonc.parseTree(text), jsonPath);
  report(problems, file, text, node?.offset ?? 0, 'error', `Invalid color "${value}" (expected #RGB, #RGBA, #RRGGBB or #RRGGBBAA)`);
}

function validate(theme, sources, problems) {
  const [base, metadata, syntax] = sources;
  for (const [key, value] of Object.entries(theme.colors ?? {})) {
    const src = key in (metadata.value.colors ?? {}) ? metadata : base;
    checkColor(problems, src.file, src.text, ['colors', key], value);
  }
  (theme.tokenColors ?? []).forEach((rule, i) => {
    for (const prop of ['foreground', 'background']) {
      if (rule.settings?.[prop] !== undefined) {
        checkColor(problems, syntax.file, syntax.text, ['tokenColors', i, 'settings', prop], rule.settings[prop]);
      }
    }
  });
  for (const [selector, style] of Object.entries(theme.semanticTokenColors ?? {})) {
    const color = typeof style === 'string' ? style : style?.foreground;
    if (color !== undefined) {
      const jsonPath = typeof style === 'string' ? ['semanticTokenColors', selector] : ['semanticTokenColors', selector, 'foreground'];
      checkColor(problems, syntax.file, syntax.text, jsonPath, color);
    }
  }
  for (const { file, text, value } of sources) {
    for (const key of Object.keys(value)) {
      if (!TOP_LEVEL_KEYS.includes(key)) report(problems, file, text, text.indexOf(`"${key}"`), 'error', `Unknown theme property "${key}"`);
    }
  }
}

function loadContributedThemes() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const byFile = new Map();
  for (const t of pkg.contributes?.themes ?? []) {
    byFile.set(path.resolve(ROOT, t.path), t);
  }
  return byFile;
}

function build() {
  const problems = [];
  const contributed = loadContributedThemes();
  const themeNames = fs.readdirSync(SRC_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'base')
    .map((d) => d.name)
    .sort();

  const base = { file: BASE_FILE, ...readJsonc(BASE_FILE, problems) };
  const own = new Map();

  for (const name of themeNames) {
    const sources = [
      base,
      ...['metadata.json', 'syntax.json'].map((f) => {
        const file = path.join(SRC_DIR, name, f);
        return { file, ...readJsonc(file, problems) };
      }),
    ];
    const [, metadata, syntax] = sources;
    const outFile = path.join(THEMES_DIR, `gitpaulo_${name}.json`);
    const contribution = contributed.get(outFile);
    if (!contribution) {
      report(problems, metadata.file, null, 0, 'error', `No contributes.themes entry in package.json for ${path.relative(ROOT, outFile)}`);
      continue;
    }
    contributed.delete(outFile);

    const { extends: parent, colors = {}, ...meta } = metadata.value;
    if (parent !== undefined && !themeNames.includes(parent)) {
      report(problems, metadata.file, metadata.text, metadata.text.indexOf('"extends"'), 'error', `"extends" refers to unknown theme "${parent}"`);
    }
    const theme = {
      meta,
      colors,
      tokenColors: syntax.value.tokenColors ?? [],
      semanticTokenColors: syntax.value.semanticTokenColors ?? {},
    };
    validate({ ...theme, colors: { ...base.value.colors, ...colors } }, sources, problems);
    own.set(name, { theme, parent, metadata, outFile, label: contribution.label });
  }

  // A theme that `extends` another inherits its settings and appends its own token rules,
  // so they win over the parent's rules of equal specificity.
  const resolved = new Map();
  const resolve = (name, chain) => {
    if (resolved.has(name)) return resolved.get(name);
    const { theme, parent, metadata } = own.get(name);
    let result = { ...theme, colors: { ...base.value.colors, ...theme.colors } };
    if (chain.includes(name)) {
      report(problems, metadata.file, metadata.text, metadata.text.indexOf('"extends"'), 'error', `Circular "extends": ${[...chain, name].join(' -> ')}`);
    } else if (own.has(parent)) {
      const p = resolve(parent, [...chain, name]);
      result = {
        meta: { ...p.meta, ...theme.meta },
        colors: { ...p.colors, ...theme.colors },
        tokenColors: [...p.tokenColors, ...theme.tokenColors],
        semanticTokenColors: { ...p.semanticTokenColors, ...theme.semanticTokenColors },
      };
    }
    resolved.set(name, result);
    return result;
  };

  const outputs = [...own].map(([name, { outFile, label }]) => {
    const { meta, colors, tokenColors, semanticTokenColors } = resolve(name, []);
    return [outFile, {
      $schema: 'vscode://schemas/color-theme',
      name: label,
      ...meta,
      colors,
      tokenColors,
      ...(Object.keys(semanticTokenColors).length && { semanticTokenColors }),
    }];
  });

  for (const [file] of contributed) {
    report(problems, path.join(ROOT, 'package.json'), null, 0, 'error', `contributes.themes path ${path.relative(ROOT, file)} has no src/ directory`);
  }

  if (problems.length) {
    throw new BuildError([...new Set(problems)].join('\n'));
  }

  fs.mkdirSync(THEMES_DIR, { recursive: true });
  for (const [file, theme] of outputs) {
    fs.writeFileSync(file, JSON.stringify(theme, null, 2) + '\n');
  }
  return outputs.length;
}

function run() {
  console.log('Building themes...');
  try {
    console.log(`Built ${build()} theme(s)`);
    return true;
  } catch (e) {
    console.error(e instanceof BuildError ? e.message : e.stack);
    console.log('Build failed');
    return false;
  }
}

if (process.argv.includes('--watch')) {
  run();
  let timer;
  const rebuild = () => {
    clearTimeout(timer);
    timer = setTimeout(run, 100);
  };
  fs.watch(SRC_DIR, { recursive: true }, rebuild);
  fs.watch(path.join(ROOT, 'package.json'), rebuild);
  console.log(`Watching ${path.relative(ROOT, SRC_DIR)}/ for changes...`);
} else if (!run()) {
  process.exit(1);
}
