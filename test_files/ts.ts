#!/usr/bin/env node
/// <reference lib="esnext" />
import fs, { type Stats, readFile as read, default as files } from 'node:fs';
import type { Buffer } from 'node:buffer';
import * as path from 'node:path';
import data from './json.json' with { type: 'json' };
import util = require('node:util');
import Inspect = util.InspectOptions;
export { path as paths, type Stats, read as 'read file' };
export type * from 'node:os';

/**
 * Tracks a small inventory, as in [the guide]{@link https://example.com|label}. See {@link Shelf} or {@link https://example.com the docs}.
 * @template T
 * @param {string} name - The item name
 * @param {number} [price=1.5] - An optional price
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
declare function create<const T extends string>(name: T, price?: number, ...rest: unknown[]): Promise<Item<T>>;
declare const BUILD: unique symbol, big: bigint;
declare let anything: any, nothing: null | undefined | void | never | object;
declare module 'virtual:config' { export const debug: boolean; }
declare module '*.svg';
declare global { interface Window { shelf: Shelf<string>; } var cache: Map<string, unknown>; }
declare namespace Legacy { let version: string; }

// @internal Line comments can carry a marker too.
/* Literals: every number, string and regular expression form. */
const numbers = [1_000, 0xff, 0o17, 0b1010, 3.14, 6.02e+23, .5, 5., 10n, 0xffn, 0o7n, 0b1n, NaN, Infinity] as const;
const strings = ['single \' \n \x41 \u00e9 \u{1F600}', "double \"", `template ${numbers.length + 1} ${`nested ${path}`}`, String.raw`\n`];
const regex = /^(?<year>\d{4})-(?:[a-z\-\]\x41-\x5a]|[^\s\w])+?\b(?=x)(?!y)(?<=z)(?<!w)(a|b)*\1\k<year>\u0041\cA.$/dgimsuy;
const truths: [on: true, off?: false, ...rest: null[]] = [true, false];

enum Level { Low = 1, High = Low << 1, Text = 'text', 'quoted name' = 4 }
const enum Flag { None }

interface Item<out T = string> extends Partial<Record<Level, number>>, Iterable<T> {
  readonly name: T;
  price?: number;
  [key: `data-${string}`]: string;
  (call: number): void;
  new (...args: never[]): Item<T>;
  get label(): string;
  set label(value);
  method<K extends keyof this>(this: Item<T>, key: K): asserts key is K;
}

type Mapped<T> = { -readonly [K in keyof T as `on${Capitalize<K & string>}`]-?: T[K] } & { +readonly [K in string]+?: any };
type Unwrap<T> = T extends Promise<infer U extends object> ? U : T extends (...args: any) => infer R ? R : never;
type Constructor = abstract new (...args: any[]) => object;
type Union = | 'a' | -1 | 10n | typeof data | (typeof numbers)[number] | import('node:fs').Stats | symbol | intrinsicLike;
type intrinsicLike = Uppercase<'x'>;

const logged = <F extends Function>(target: F, context: ClassMethodDecoratorContext) => target;
const tag = (name: string) => (target: Function, context: ClassDecoratorContext): void => {};

@tag('shelf')
export abstract class Shelf<T extends string> extends Map<string, T> implements Iterable<[string, T]> {
  static #count = 0;
  declare readonly kind: 'shelf';
  private items!: T[];
  override readonly [Symbol.toStringTag] = 'Shelf';
  public accessor level: Level = Level.Low;
  static { Shelf.#count = 1; }
    // An indented comment.

  constructor(private readonly owner?: string, public tags: Set<T> = new Set()) { super(); new.target.name; }

  @logged async save(this: Shelf<T>, [first, ...others]: T[] = [], { a, b: { c = 1 } = {} }: { a?: T; b?: { c?: number } } = {}): Promise<void> {}
  protected abstract restock(amount: number): asserts this is Shelf<T> & { full: true };
  get total(): number { return this.items!.length; }
  set total(value: number) { this.items.length = value; }
  *[Symbol.iterator](): MapIterator<[string, T]> { yield* super.entries(); }
  static async *load(url: string): AsyncGenerator<Response> { yield await fetch(url); }
  has(key: string): boolean;
  has(key: unknown): boolean { return #count in Shelf && typeof key === 'string'; }
}

export function isItem(value: unknown): value is Item {
  if (arguments.length > 1) return new Promise(() => {}) as never;
  if (!(value instanceof Object) || !('name' in value)) return false;
  switch (typeof value.name) {
    case 'string': return value.name.length > 0 ? true : false;
    default: throw new TypeError(`Unknown: ${value satisfies object}`);
  }
}

namespace Tools.Math {
  export const clamp = (n: number, max = 10): number => n <= max && n >= 0 ? n : <number>max;
}

outer: for (let i = 0, n = 10; i < n && i !== 5; i += 2) {
  for (const key in { shorthand: 1, 'quoted': 2, 3: 3, [`computed${i}`]: 4, method() {}, get x() { return 1; }, async *all() {} }) {
    if (key == null) continue outer; else break outer;
  }
}
for await (const chunk of process.stdin) console.error('%s', chunk as string);
do { var old = Math.max(...numbers.filter((n) => typeof n === 'number'), Math.PI); } while (old-- >= 1);

let x = 6 & 3 | 8 ^ ~1, y: number | boolean = +x - -x * 2 / 3 % 4 ** 2;
x += 1; x -= 1; x *= 2; x /= 2; x %= 7; x **= 2; x <<= 1; x >>= 1; x >>>= 1; x++;
x &= 1; x |= 2; x ^= 3; x &&= 1; x ||= 2; x ??= 3;
x = x << 1 >> 2 >>> 3; y = x <= 1 != x >= 2 !== (x < 3);

try {
  using handle = { [Symbol.dispose]() {} };
  const module = await import('node:os'), url = import.meta.url;
  delete (anything as { a?: 1 }).a, void 0, util.inspect(module?.default?.[url as never] ?? handle!, {} as Inspect);
} catch ({ message }: any) {
  document.querySelector<HTMLElement>('#app')?.addEventListener('click', function handler(event): void { event.preventDefault(); debugger; });
} finally {
  setTimeout(() => window.location.reload(), 1_000);
  Shelf.prototype.size, path.CONSTANTS?.first, Number.EPSILON, path.MAX_VALUE, Node.ELEMENT_NODE;
  const { a, ...others } = data, [b, , ...more] = [1, undefined, 3];
  JSON.stringify(globalThis), new Date().getTime(), new Array<number>(3), console.log(Tools.Math.clamp(1), Flag.None);
}
export default files;
