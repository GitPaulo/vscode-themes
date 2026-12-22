#!/usr/bin/env node
// Builds themes/gitpaulo_<theme>.json from src/base + src/<theme>/{metadata,syntax}.json.
// Usage: node scripts/build-themes.mjs [--watch]

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadThemes } from './lib/themes.mjs';

class BuildError extends Error {}

function build() {
  const { themes, problems } = loadThemes();
  if (problems.length) throw new BuildError(problems.join('\n'));

  fs.mkdirSync(path.join(ROOT, 'themes'), { recursive: true });
  for (const { label, outFile, meta, colors, tokenColors, semanticTokenColors } of themes) {
    const theme = {
      $schema: 'vscode://schemas/color-theme',
      name: label,
      ...meta,
      colors,
      tokenColors,
      ...(Object.keys(semanticTokenColors).length && { semanticTokenColors }),
    };
    fs.writeFileSync(outFile, JSON.stringify(theme, null, 2) + '\n');
  }
  return themes.length;
}

function run() {
  console.log('Building themes...');
  try {
    console.log(`Built ${build()} theme(s)`);
    return true;
  } catch (e) {
    console.error(e instanceof BuildError ? e.message : e.stack);
    console.log('Build failed');
    return false;
  }
}

if (process.argv.includes('--watch')) {
  run();
  let timer;
  const rebuild = () => {
    clearTimeout(timer);
    timer = setTimeout(run, 100);
  };
  fs.watch(path.join(ROOT, 'src'), { recursive: true }, rebuild);
  fs.watch(path.join(ROOT, 'package.json'), rebuild);
  console.log('Watching src/ for changes...');
} else if (!run()) {
  process.exit(1);
}
