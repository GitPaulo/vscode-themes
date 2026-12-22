import { bundledLanguages, createHighlighter, guessEmbeddedLanguages, type BundledLanguage, type Highlighter } from 'shiki';
import type { TokenRule } from '../../scripts/lib/themes.mjs';

export interface Token {
  text: string;
  /** Index of the tokenColors rule that colors this token, or `null` for the default foreground. */
  rule: number | null;
  italic: boolean;
  bold: boolean;
  underline: boolean;
  strikethrough: boolean;
  scopes: string[];
}

const DEFAULT_MARKER = 0xffffff;

// Extensions that are not already the right Shiki language id or alias. Shiki uses `v` for the V language.
const LANGUAGE_BY_EXTENSION: Record<string, BundledLanguage> = { v: 'verilog' };

export function languageOf(fileName: string): BundledLanguage | 'text' {
  const extension = fileName.split('.').pop() ?? '';
  return LANGUAGE_BY_EXTENSION[extension] ?? (extension in bundledLanguages ? (extension as BundledLanguage) : 'text');
}

/**
 * Replaces each rule's color with a marker that encodes its index, so that a highlighted token reveals which rule
 * won. Returned as a string because it only changes when highlighting must be redone, not when a color is edited.
 */
export function markerRules(tokenColors: TokenRule[]): string {
  return JSON.stringify(tokenColors.map(({ scope, settings }, i) => ({
    scope,
    settings: {
      fontStyle: settings?.fontStyle,
      foreground: settings?.foreground && toHex(i),
    },
  })));
}

const toHex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

let highlighter: Promise<Highlighter> | undefined;
// Shiki caches themes by name, so every distinct set of rules needs its own name.
const loadedThemes = new Map<string, Promise<string>>();

export async function highlight(code: string, lang: BundledLanguage | 'text', markers: string): Promise<Token[][]> {
  const shiki = await (highlighter ??= createHighlighter({ themes: [], langs: [] }));
  await shiki.loadLanguage(lang, ...embeddedLanguages(code, lang));

  let loading = loadedThemes.get(markers);
  if (!loading) {
    loading = loadMarkerTheme(shiki, `markers-${loadedThemes.size}`, markers);
    loadedThemes.set(markers, loading);
  }
  const theme = await loading;

  const { tokens } = shiki.codeToTokens(code, { lang, theme, includeExplanation: 'scopeName' });
  return tokens.map((line) => line.flatMap(({ content, color, fontStyle = 0, explanation }) => {
    const marker = color ? parseInt(color.slice(1), 16) : DEFAULT_MARKER;
    const style = {
      rule: marker === DEFAULT_MARKER ? null : marker,
      italic: (fontStyle & 1) !== 0,
      bold: (fontStyle & 2) !== 0,
      underline: (fontStyle & 4) !== 0,
      strikethrough: (fontStyle & 8) !== 0,
    };
    const parts = explanation ?? [{ content, scopes: [] }];
    return parts.map((part) => ({ ...style, text: part.content, scopes: part.scopes.map((s) => s.scopeName) }));
  }));
}

async function loadMarkerTheme(shiki: Highlighter, name: string, markers: string) {
  await shiki.loadTheme({
    name,
    type: 'dark',
    colors: { 'editor.foreground': toHex(DEFAULT_MARKER), 'editor.background': '#000000' },
    tokenColors: JSON.parse(markers),
  });
  return name;
}

/** Shiki does not load these by itself, and would leave front matter and code blocks without colors. */
function embeddedLanguages(code: string, lang: BundledLanguage | 'text') {
  return guessEmbeddedLanguages(code, lang).filter((name): name is BundledLanguage => name in bundledLanguages);
}
