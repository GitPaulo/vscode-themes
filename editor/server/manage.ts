import fs from 'node:fs';
import path from 'node:path';
import { loadThemes, type ResolvedTheme } from '../../scripts/lib/themes.mjs';
import { EditError, setValue } from './edit.ts';
import { deletionBlocker, nameTheme } from './themeRules.ts';

export interface NewTheme {
  /** What the user typed, with or without the prefix. */
  name: string;
  /** Name of the theme to copy. */
  from: string;
}

/**
 * Adds a theme that looks like an existing one. If that one extends another theme, the copy includes the inherited
 * rules instead of extending it too, so that changing the copy never changes another theme.
 */
export function createTheme(root: string, input: unknown): void {
  const { name: typed, from } = (input ?? {}) as Partial<NewTheme>;
  if (typeof typed !== 'string' || typeof from !== 'string') throw new EditError(400, 'Malformed request.');
  const themes = load(root);
  const source = find(themes, from);
  const named = nameTheme(typed, themes);
  if ('error' in named) throw new EditError(400, named.error);

  const packageJson = readPackage(root);
  const { uiTheme } = packageJson.themes[packageJson.indexOf(source)];
  const contribution = { label: named.label, uiTheme, path: `./themes/gitpaulo_${named.name}.json` };

  const dir = path.join(root, 'src', named.name);
  fs.mkdirSync(dir);
  try {
    fs.writeFileSync(path.join(dir, 'metadata.json'), metadataOf(source, root));
    fs.writeFileSync(path.join(dir, 'syntax.json'), syntaxOf(source, root));
    fs.writeFileSync(packageJson.file, setValue(packageJson.text, ['contributes', 'themes', -1], contribution));
  } catch (e) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw e;
  }
}

/** Deletes a theme's sources, its entry in package.json, and its built file, which would otherwise still be packaged. */
export function deleteTheme(root: string, input: unknown): void {
  const { name } = (input ?? {}) as { name?: unknown };
  if (typeof name !== 'string') throw new EditError(400, 'Malformed request.');
  const themes = load(root);
  const theme = find(themes, name);
  const blocker = deletionBlocker(name, themes);
  if (blocker) throw new EditError(409, blocker);

  const packageJson = readPackage(root);
  fs.writeFileSync(packageJson.file, setValue(packageJson.text, ['contributes', 'themes', packageJson.indexOf(theme)], undefined));
  fs.rmSync(path.join(root, 'src', name), { recursive: true });
  fs.rmSync(theme.outFile, { force: true });
}

function load(root: string) {
  const { themes, problems } = loadThemes(root);
  if (problems.length) throw new EditError(409, 'Fix the errors in src/ before adding or deleting themes.');
  return themes;
}

function find(themes: ResolvedTheme[], name: string) {
  const theme = themes.find((t) => t.name === name);
  if (!theme) throw new EditError(404, 'This theme no longer exists.');
  return theme;
}

function readPackage(root: string) {
  const file = path.join(root, 'package.json');
  const text = fs.readFileSync(file, 'utf8');
  const themes: { uiTheme: string; path: string }[] = JSON.parse(text).contributes.themes;
  return { file, text, themes, indexOf: (theme: ResolvedTheme) => themes.findIndex((t) => path.resolve(root, t.path) === theme.outFile) };
}

const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

function metadataOf({ meta: { name: _, ...meta }, colors, origins }: ResolvedTheme, root: string) {
  const base = path.join(root, 'src', 'base', 'vscode-colors.json');
  const overrides = Object.entries(colors).filter(([key]) => origins.colors[key].file !== base);
  return toJson({ ...meta, ...(overrides.length && { colors: Object.fromEntries(overrides) }) });
}

function syntaxOf({ name, tokenColors, semanticTokenColors, origins }: ResolvedTheme, root: string) {
  const file = path.join(root, 'src', name, 'syntax.json');
  const isInherited = [...origins.tokenColors, ...Object.values(origins.semanticTokenColors)].some((o) => o.file !== file);
  // Copying the text keeps its comments.
  if (!isInherited) return fs.readFileSync(file, 'utf8');
  return toJson({ tokenColors, ...(Object.keys(semanticTokenColors).length && { semanticTokenColors }) });
}
