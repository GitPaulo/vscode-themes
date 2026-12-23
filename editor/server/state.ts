import fs from 'node:fs';
import path from 'node:path';
import { loadThemes, type Origin, type ResolvedTheme, type TokenRule } from '../../scripts/lib/themes.mjs';
import type { Target } from './target.ts';

/** One editable color of a theme, together with where it is defined. */
export interface Entry extends Target {
  id: string;
  kind: 'ui' | 'syntax' | 'semantic';
  label: string;
  value: string;
  /** Set for a syntax rule that the theme does not have yet. */
  isNew?: true;
}

export interface Theme {
  name: string;
  label: string;
  /** Name of the theme that this one builds on. */
  extends?: string;
  tokenColors: TokenRule[];
  entries: Entry[];
  /** Where the next syntax rule of this theme goes. */
  newRule: Target;
}

export interface Sample {
  name: string;
  code: string;
}

export interface EditorState {
  themes: Theme[];
  samples: Sample[];
  /** Validation errors in `src/`. When there are any, `themes` may be incomplete. */
  problems: string[];
}

export function readState(root: string): EditorState {
  let samples: Sample[] = [];
  try {
    samples = readSamples(path.join(root, 'test_files'));
    const { themes, problems } = loadThemes(root);
    const relative = problems.map((p) => p.replace(root + path.sep, ''));
    return { themes: problems.length ? [] : themes.map((t) => toTheme(t, root)), samples, problems: relative };
  } catch (e) {
    return { themes: [], samples, problems: [String(e)] };
  }
}

/** Identifies a syntax rule. */
export const scopesOf = (rule: TokenRule) => [rule.scope ?? []].flat().join(', ');

function toTheme({ name, label, extends: parent, colors, tokenColors, semanticTokenColors, origins }: ResolvedTheme, root: string): Theme {
  const entries: Entry[] = [];
  const relative = (file: string) => path.relative(path.join(root, 'src'), file).split(path.sep).join('/');
  const add = (kind: Entry['kind'], key: string | number, label: string, value: unknown, origin: Origin, ...subPath: string[]) => {
    if (typeof value !== 'string') return;
    entries.push({ id: `${kind}:${key}`, kind, label, value, file: relative(origin.file), path: [...origin.path, ...subPath] });
  };

  tokenColors.forEach((rule, i) => {
    const scopes = scopesOf(rule);
    const count = entries.length;
    add('syntax', i, rule.name ?? scopes, rule.settings?.foreground, origins.tokenColors[i], 'settings', 'foreground');
    if (entries.length > count) entries[count].rule = scopes;
  });
  for (const [selector, style] of Object.entries(semanticTokenColors)) {
    const origin = origins.semanticTokenColors[selector];
    if (typeof style === 'string') add('semantic', selector, selector, style, origin);
    else add('semantic', selector, selector, style.foreground, origin, 'foreground');
  }
  for (const [key, value] of Object.entries(colors)) {
    add('ui', key, key, value, origins.colors[key]);
  }
  const file = `${name}/syntax.json`;
  const count = origins.tokenColors.filter((o) => relative(o.file) === file).length;
  return { name, label, ...(parent && { extends: parent }), tokenColors, entries, newRule: { file, path: ['tokenColors', count, 'settings', 'foreground'] } };
}

function readSamples(dir: string): Sample[] {
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && !f.name.startsWith('.'))
    .map((f) => ({ name: f.name, code: fs.readFileSync(path.join(dir, f.name), 'utf8') }));
}
