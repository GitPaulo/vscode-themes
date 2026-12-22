#!/usr/bin/env node
// Regenerates src/uiDescriptions.json from the VS Code theme color reference
// (https://code.visualstudio.com/api/references/theme-color, by Microsoft, CC BY 3.0 US), shortened to one sentence each.

import fs from 'node:fs';

const SOURCE = 'https://raw.githubusercontent.com/microsoft/vscode-docs/main/api/references/theme-color.md';

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`${SOURCE}: ${response.status}`);
const markdown = await response.text();

const descriptions = {};
for (const [, key, text] of markdown.matchAll(/^[-*] `([\w.]+)`:?\s*(.+)$/gm)) {
  const [sentence] = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').trim().split(/(?<=\.)\s+(?=[A-Z])/);
  descriptions[key] = /must not be opaque/.test(text) ? `${sentence} Must be partly transparent.` : sentence;
}
if (Object.keys(descriptions).length < 500) throw new Error('The format of the reference has changed.');

fs.writeFileSync(new URL('../src/uiDescriptions.json', import.meta.url), JSON.stringify(descriptions, null, 2) + '\n');
console.log(`Wrote ${Object.keys(descriptions).length} descriptions`);
