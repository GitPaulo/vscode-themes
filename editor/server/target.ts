/** A color in a theme source file. `file` is relative to `src/`. */
export interface Target {
  file: string;
  path: (string | number)[];
  /**
   * For a syntax color, the scopes of its rule. They identify the rule, because its position in `path` changes when
   * others are added or removed.
   */
  rule?: string;
}

export const samePath = (a: Target, b: Target) => a.file === b.file && JSON.stringify(a.path) === JSON.stringify(b.path);

export const sameTarget = (a: Target, b: Target) =>
  (a.rule === undefined || b.rule === undefined ? samePath(a, b) : a.file === b.file && a.rule === b.rule);

/** Finds a color. If a theme has several rules for the same scopes, the one at the expected position wins. */
export function findTarget<T extends Target>(candidates: T[], target: Target): T | undefined {
  const matches = candidates.filter((c) => sameTarget(c, target));
  return matches.find((c) => samePath(c, target)) ?? matches[0];
}
