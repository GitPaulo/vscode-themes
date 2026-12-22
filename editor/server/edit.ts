import fs from 'node:fs';
import path from 'node:path';
import * as jsonc from 'jsonc-parser';
import { isHexColor } from '../../scripts/lib/themes.mjs';
import { readState, type Target, type Theme } from './state.ts';

export interface Edit extends Target {
  /** New color, or `null` to remove a per-theme override or an added syntax rule. */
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

  if (edit.scope !== undefined && (edit.expected === null || edit.value === null)) {
    addOrRemoveRule(root, themes, edit);
    return;
  }

  const override = isOverride(themes, edit);
  if (!override && !themes.some((t) => t.entries.some((e) => sameTarget(e, edit)))) {
    throw new EditError(400, `Not an editable color: ${edit.file} ${edit.path.join(' > ')}`);
  }
  if (edit.value === null && !override) throw new EditError(400, 'Only per-theme overrides can be removed.');

  const file = path.join(root, 'src', edit.file);
  const text = fs.readFileSync(file, 'utf8');
  if (valueAt(text, edit.path) !== edit.expected) {
    throw changedOnDisk(edit.file);
  }

  let next = setValue(text, edit.path, edit.value ?? undefined);
  if (edit.value === null) next = dropEmptyColors(next);
  if (next !== text) fs.writeFileSync(file, next);
}

function parseEdit(input: unknown): Edit {
  const { file, path, scope, value, expected } = (input ?? {}) as Partial<Edit>;
  const validPath = Array.isArray(path) && path.every((p) => typeof p === 'string' || typeof p === 'number');
  if (typeof file !== 'string' || !validPath || (expected !== null && typeof expected !== 'string')) {
    throw new EditError(400, 'Malformed edit.');
  }
  if (scope !== undefined && (typeof scope !== 'string' || !/^[\w+-]+(\.[\w+-]+)*$/.test(scope))) {
    throw new EditError(400, `Invalid scope: ${scope}`);
  }
  if (value !== null && !isHexColor(value)) throw new EditError(400, `Invalid color: ${value}`);
  return { file, path, scope, value: value as string | null, expected };
}

/** Adds a syntax rule for one scope, or removes it again. Rules with more scopes or settings are left alone. */
function addOrRemoveRule(root: string, themes: Theme[], { scope, value, ...edit }: Edit) {
  const index = Number(edit.path[1]);
  if (!themes.some((t) => t.newRule.file === edit.file) || !sameTarget(edit, { ...edit, path: ['tokenColors', index, 'settings', 'foreground'] })) {
    throw new EditError(400, `Not a syntax rule: ${edit.file} ${edit.path.join(' > ')}`);
  }

  const file = path.join(root, 'src', edit.file);
  const text = fs.readFileSync(file, 'utf8');
  const node = ruleNodes(text)[index];
  const existing = node && jsonc.getNodeValue(node);
  if (value !== null) {
    if (existing?.scope === scope) throw changedOnDisk(edit.file);
    fs.writeFileSync(file, insertRule(text, index, { scope, settings: { foreground: value } }));
  } else {
    if (JSON.stringify(existing) !== JSON.stringify({ scope, settings: { foreground: edit.expected } })) throw changedOnDisk(edit.file);
    fs.writeFileSync(file, removeRule(text, index));
  }
}

const changedOnDisk = (file: string) => new EditError(409, `${file} changed on disk. The latest colors have been loaded.`);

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

function ruleNodes(text: string): jsonc.Node[] {
  const root = jsonc.parseTree(text, [], { allowTrailingComma: true });
  return (root && jsonc.findNodeAtLocation(root, ['tokenColors'])?.children) ?? [];
}

const endOf = (node: jsonc.Node) => node.offset + node.length;

// jsonc.modify reformats the neighboring items of an array and drops their comments, so these two only touch the text
// of one rule and its comma.

function insertRule(text: string, index: number, rule: object) {
  const nodes = ruleNodes(text);
  const last = nodes.at(-1);
  if (!last) return setValue(text, ['tokenColors'], [rule]);

  const added = JSON.stringify(rule, null, 2).replaceAll('\n', '\n    ');
  const next = nodes[index];
  if (next) return `${text.slice(0, next.offset)}${added},\n    ${text.slice(next.offset)}`;

  const endOfArray = endOf(last.parent!) - 1;
  const between = text.slice(endOf(last), endOfArray);
  const hasComma = jsonc.stripComments(between).includes(',');
  const kept = between.trimEnd();
  return `${text.slice(0, endOf(last))}${hasComma ? '' : ','}${kept}\n    ${added}${between.slice(kept.length)}${text.slice(endOfArray)}`;
}

function removeRule(text: string, index: number) {
  const nodes = ruleNodes(text);
  const [previous, node, next] = [nodes[index - 1], nodes[index], nodes[index + 1]];
  if (next) {
    // Comments between the rules may belong to the next one, so keep them.
    const between = text.slice(endOf(node), next.offset).replace(',', '').trimStart();
    return text.slice(0, node.offset) + between + text.slice(next.offset);
  }
  if (!previous) return setValue(text, ['tokenColors'], []);

  const between = text.slice(endOf(previous), node.offset).trimEnd();
  return text.slice(0, endOf(previous)) + (between.startsWith(',') ? between.slice(1) : between) + text.slice(endOf(node));
}

function setValue(text: string, jsonPath: jsonc.JSONPath, value: unknown) {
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
