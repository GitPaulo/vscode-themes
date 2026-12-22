#!/usr/bin/env node
/// <reference types="node" />
'use strict';

import fs, { readFile as read, default as files } from 'node:fs';
import * as path from 'node:path';
import data from './json.json' with { type: 'json' };
export { path as paths, fs as 'file system' };
export * from 'node:os';

/**
 * Tracks a small inventory, as in [the guide]{@link https://example.com|label}. See {@link Shelf} or {@link https://example.com the docs}.
 * @template T
 * @typedef {{ name: string, price?: number, tags: Array<string> }} Item
 * @param {string} name - The item name
 * @param {number} [price=1.5] - An optional price
 * @param {(string|null)} label A union
 * @param {...*} rest
 * @returns {Promise<Item>} the item
 * @access private
 * @kind function
 * @default 'box'
 * @borrows read as load
 * @author Jane Doe <jane@example.com>
 * @see https://example.com
 * @example <caption>Usage</caption>
 * const item = await create('box');
 */
const create = async (name, price = 1.5, { label = null, ...options } = {}, [first] = [], ...rest) => ({ name, price, label, options, rest });

// @internal Line comments can carry a marker too.
/* Literals: every number, string and regular expression form. */
const numbers = [1_000, 0xff, 0o17, 0b1010, 3.14, 6.02e+23, .5, 5., 10n, 0xffn, 0o7n, 0b1n, NaN, Infinity];
const strings = ['single \' \n \x41 \u00e9 \u{1F600}', "double \" \
continued", `template ${numbers.length + 1} \` ${`nested ${name}`}`];
const tagged = String.raw`C:\new ${strings}`;
const regex = /^(?<year>\d{4})-(?:[a-z\-\]\x41-\x5a]|[^\s\w])+?\b(?=x)(?!y)(?<=z)(?<!w)(a|b)*\1\k<year>\u0041\cA.$/dgimsuy;
const nothing = [null, undefined, true, false];

class Shelf extends Map {
  #items = [];
  static count = 0;
  static #secret;
  static { Shelf.count = 1; }
    // An indented comment.
  'quoted name' = 1;
  [Symbol.toStringTag] = 'Shelf';

  constructor(...items) {
    super();
    this.#items = items;
    new.target.count++;
  }

  get size() { return this.#items.length; }
  set size(value) { this.#items.length = value; }
  static async *load(url) { yield* await fetch(url); }
  *[Symbol.iterator]() { yield this.#items; }
  async save() { return #items in this && super.size; }
}

export default class extends Shelf {}
export const { a, b: { c = 1 } = {}, ...others } = data, [first, , ...remaining] = numbers;
export function* ids(start = 0) { while (true) yield start++; }

function classify(value) {
  switch (typeof value) {
    case 'string':
    case 'number': return value > 0 ? 'positive' : value?.toFixed?.(2) ?? 'none';
    default: break;
  }
  if (value instanceof Shelf || !('name' in value)) throw new TypeError(`Unknown: ${value}`);
  else if (value === arguments[0]) debugger;
  else delete value.name, void 0;
}

outer: for (let i = 0, n = 10; i < n && i !== 5; i += 2) {
  for (const key in { shorthand: 1, 'quoted': 2, 3: 3, [`computed${i}`]: 4, method() {}, get x() { return 1; }, async *all() {} }) {
    if (key == null) continue outer;
    break outer;
  }
}
for (const [key, value] of Object.entries(process.env)) console.log(key, value);
for await (const chunk of process.stdin) console.error('%s', chunk);
do { var old = Math.max(...numbers, Math.PI); } while (old-- >= 1);

let x = 6 & 3 | 8 ^ ~1, y = +x - -x * 2 / 3 % 4 ** 2;
x += 1; x -= 1; x *= 2; x /= 2; x %= 7; x **= 2; x <<= 1; x >>= 1; x >>>= 1;
x &= 1; x |= 2; x ^= 3; x &&= 1; x ||= 2; x ??= 3;
x = x << 1 >> 2 >>> 3; y = x <= y != x >= y !== (x < y);

try {
  const module = await import('./other.js'), url = import.meta.url;
  await Promise.all([create`x`, module.default?.[url]]);
} catch ({ message }) {
  document.querySelector('#app').addEventListener('click', function handler(event) { event.preventDefault(); }, { once: true });
} finally {
  setTimeout(() => window.location.reload(), 1_000);
  Shelf.prototype.size, path.CONSTANTS.first, Number.EPSILON, path.MAX_VALUE, Math.PI, Node.ELEMENT_NODE;
  JSON.stringify(globalThis), new Date().getTime(), require('node:util'), module.exports, exports;
}
