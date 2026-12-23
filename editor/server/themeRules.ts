import type { Theme } from './state.ts';

/** Every theme name starts with this. */
export const PREFIX = 'GitPaulo';

const MAX_LENGTH = 40;

type Known = Pick<Theme, 'name' | 'label'>;

/** Turns what the user typed into a label and a folder name, or explains why it cannot be used. */
export function nameTheme(input: string, themes: Known[]): Known | { error: string } {
  const title = input.replace(/\s+/g, ' ').trim().replace(/^gitpaulo( |$)/i, '');
  if (!title) return { error: 'Enter a name.' };
  if (title.length > MAX_LENGTH) return { error: `Use at most ${MAX_LENGTH} characters.` };

  const name = title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!name) return { error: 'Use at least one letter from A to Z or a number.' };
  if (name === 'base') return { error: 'This name is reserved. Choose another one.' };

  const label = `${PREFIX} ${title}`;
  const same = themes.find((t) => t.label.toLowerCase() === label.toLowerCase());
  if (same) return { error: `${same.label} already exists.` };
  const similar = themes.find((t) => t.name === name);
  if (similar) return { error: `This is too similar to ${similar.label}.` };
  return { name, label };
}

/** Why a theme cannot be deleted, if so. */
export function deletionBlocker(name: string, themes: Pick<Theme, 'name' | 'label' | 'extends'>[]): string | undefined {
  const children = themes.filter((t) => t.extends === name).map((t) => t.label);
  if (children.length) return `${children.join(' and ')} ${children.length > 1 ? 'build' : 'builds'} on this theme.`;
  if (themes.length === 1) return 'This is the only theme.';
}
