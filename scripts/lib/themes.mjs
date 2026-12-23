// Loads, validates and resolves the theme sources in src/. Shared by the build script and the theme editor.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as jsonc from 'jsonc-parser';

/**
 * Where a resolved value is defined.
 * @typedef {{ file: string, path: (string | number)[] }} Origin
 *
 * @typedef {{ foreground?: string, background?: string, fontStyle?: string }} TokenSettings
 * @typedef {{ name?: string, scope?: string | string[], settings: TokenSettings }} TokenRule
 *
 * @typedef {object} ResolvedTheme
 * @property {string} name Directory name in `src/`.
 * @property {string} label Name shown in VS Code.
 * @property {string} outFile
 * @property {string} [extends] Name of the theme that this one builds on.
 * @property {Record<string, unknown>} meta
 * @property {Record<string, string | null>} colors
 * @property {TokenRule[]} tokenColors
 * @property {Record<string, string | TokenSettings>} semanticTokenColors
 * @property {{ colors: Record<string, Origin>, tokenColors: Origin[], semanticTokenColors: Record<string, Origin> }} origins
 */

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const TOP_LEVEL_KEYS = ['$schema', 'extends', 'name', 'type', 'semanticHighlighting', 'colors', 'tokenColors', 'semanticTokenColors'];

/** @param {unknown} value */
export const isHexColor = (value) => typeof value === 'string' && HEX.test(value);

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
  if (value === null || isHexColor(value)) return;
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

function loadContributedThemes(root) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const byFile = new Map();
  for (const t of pkg.contributes?.themes ?? []) {
    byFile.set(path.resolve(root, t.path), t);
  }
  return byFile;
}

function originsOf(values, file, section) {
  return Object.fromEntries(Object.keys(values ?? {}).map((key) => [key, { file, path: [section, key] }]));
}

/**
 * Loads, validates and resolves every theme in `src/`. `themes` is only complete when `problems` is empty.
 * @param {string} [root] Repository root.
 * @returns {{ themes: ResolvedTheme[], problems: string[] }}
 */
export function loadThemes(root = ROOT) {
  const srcDir = path.join(root, 'src');
  const baseFile = path.join(srcDir, 'base', 'vscode-colors.json');
  const problems = [];
  const contributed = loadContributedThemes(root);
  const themeNames = fs.readdirSync(srcDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'base')
    .map((d) => d.name)
    .sort();

  const base = { file: baseFile, ...readJsonc(baseFile, problems) };
  const baseOrigins = originsOf(base.value.colors, base.file, 'colors');
  const own = new Map();

  for (const name of themeNames) {
    const sources = [
      base,
      ...['metadata.json', 'syntax.json'].map((f) => {
        const file = path.join(srcDir, name, f);
        return { file, ...readJsonc(file, problems) };
      }),
    ];
    const [, metadata, syntax] = sources;
    const outFile = path.join(root, 'themes', `gitpaulo_${name}.json`);
    const contribution = contributed.get(outFile);
    if (!contribution) {
      report(problems, metadata.file, null, 0, 'error', `No contributes.themes entry in package.json for ${path.relative(root, outFile)}`);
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
    const origins = {
      colors: originsOf(colors, metadata.file, 'colors'),
      tokenColors: theme.tokenColors.map((_, i) => ({ file: syntax.file, path: ['tokenColors', i] })),
      semanticTokenColors: originsOf(theme.semanticTokenColors, syntax.file, 'semanticTokenColors'),
    };
    validate({ ...theme, colors: { ...base.value.colors, ...colors } }, sources, problems);
    own.set(name, { theme, origins, parent, metadata, outFile, label: contribution.label });
  }

  // A theme that `extends` another inherits its settings and appends its own token rules,
  // so they win over the parent's rules of equal specificity.
  const resolved = new Map();
  const resolve = (name, chain) => {
    if (resolved.has(name)) return resolved.get(name);
    const { theme, origins, parent, metadata } = own.get(name);
    let result = {
      ...theme,
      colors: { ...base.value.colors, ...theme.colors },
      origins: { ...origins, colors: { ...baseOrigins, ...origins.colors } },
    };
    if (chain.includes(name)) {
      report(problems, metadata.file, metadata.text, metadata.text.indexOf('"extends"'), 'error', `Circular "extends": ${[...chain, name].join(' -> ')}`);
    } else if (own.has(parent)) {
      const p = resolve(parent, [...chain, name]);
      result = {
        meta: { ...p.meta, ...theme.meta },
        colors: { ...p.colors, ...theme.colors },
        tokenColors: [...p.tokenColors, ...theme.tokenColors],
        semanticTokenColors: { ...p.semanticTokenColors, ...theme.semanticTokenColors },
        origins: {
          colors: { ...p.origins.colors, ...origins.colors },
          tokenColors: [...p.origins.tokenColors, ...origins.tokenColors],
          semanticTokenColors: { ...p.origins.semanticTokenColors, ...origins.semanticTokenColors },
        },
      };
    }
    resolved.set(name, result);
    return result;
  };

  const themes = [...own].map(([name, { outFile, label, parent }]) => ({ name, label, outFile, extends: parent, ...resolve(name, []) }));

  for (const [file] of contributed) {
    report(problems, path.join(root, 'package.json'), null, 0, 'error', `contributes.themes path ${path.relative(root, file)} has no src/ directory`);
  }

  return { themes, problems: [...new Set(problems)] };
}
