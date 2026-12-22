import fs from 'node:fs';
import path from 'node:path';
import * as jsonc from 'jsonc-parser';
import { isHexColor } from '../../scripts/lib/themes.mjs';
import { readState, type Target, type Theme } from './state.ts';

export interface Edit extends Target {
  /** New color, or `null` to remove a per-theme override. */
  value: string | null;
  /** Color the client believes is in the file (`null` if absent), so that newer changes are never overwritten. */
  expected: string | null;
}

export class EditError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Applies one color change to a file in `src/`, preserving comments and formatting. */
export function applyEdit(root: string, input: unknown): void {
  const edit = parseEdit(input);
  const { themes, problems } = readState(root);
  if (problems.length) throw new EditError(409, 'Fix the errors in src/ before editing colors.');

  const override = isOverride(themes, edit);
  if (!override && !themes.some((t) => t.entries.some((e) => sameTarget(e, edit)))) {
    throw new EditError(400, `Not an editable color: ${edit.file} ${edit.path.join(' > ')}`);
  }
  if (edit.value === null && !override) throw new EditError(400, 'Only per-theme overrides can be removed.');

  const file = path.join(root, 'src', edit.file);
  const text = fs.readFileSync(file, 'utf8');
  if (valueAt(text, edit.path) !== edit.expected) {
    throw new EditError(409, `${edit.file} changed on disk. The latest colors have been loaded.`);
  }

  let next = setValue(text, edit.path, edit.value ?? undefined);
  if (edit.value === null) next = dropEmptyColors(next);
  if (next !== text) fs.writeFileSync(file, next);
}

function parseEdit(input: unknown): Edit {
  const { file, path, value, expected } = (input ?? {}) as Partial<Edit>;
  const validPath = Array.isArray(path) && path.every((p) => typeof p === 'string' || typeof p === 'number');
  if (typeof file !== 'string' || !validPath || (expected !== null && typeof expected !== 'string')) {
    throw new EditError(400, 'Malformed edit.');
  }
  if (value !== null && !isHexColor(value)) throw new EditError(400, `Invalid color: ${value}`);
  return { file, path, value: value as string | null, expected };
}

/** Any UI color can be overridden in a theme's metadata.json, even if it is not there yet. */
function isOverride(themes: Theme[], { file, path: [section, key, ...rest] }: Target) {
  const isMetadata = themes.some((t) => file === `${t.name}/metadata.json`);
  return isMetadata && section === 'colors' && typeof key === 'string' && rest.length === 0;
}

const sameTarget = (a: Target, b: Target) => a.file === b.file && JSON.stringify(a.path) === JSON.stringify(b.path);

function valueAt(text: string, jsonPath: jsonc.JSONPath): unknown {
  const root = jsonc.parseTree(text, [], { allowTrailingComma: true });
  return (root && jsonc.findNodeAtLocation(root, jsonPath)?.value) ?? null;
}

function setValue(text: string, jsonPath: jsonc.JSONPath, value: string | undefined) {
  const formattingOptions = { insertSpaces: true, tabSize: 2, eol: '\n' };
  return jsonc.applyEdits(text, jsonc.modify(text, jsonPath, value, { formattingOptions }));
}

/** Removes a `colors` object left empty by a removed override, unless it still holds comments. */
function dropEmptyColors(text: string) {
  const root = jsonc.parseTree(text, [], { allowTrailingComma: true });
  const colors = root && jsonc.findNodeAtLocation(root, ['colors']);
  const isEmpty = colors && /^\{\s*\}$/.test(text.slice(colors.offset, colors.offset + colors.length));
  return isEmpty ? setValue(text, ['colors'], undefined) : text;
}
