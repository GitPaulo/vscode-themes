# Development

You need Node (version in `.nvmrc`). Run `npm install` once.

## Edit a theme

Edit the files in `src/`, never `themes/`, which is generated.

```
src/
├── base/vscode-colors.json   # UI colors shared by every theme
└── <theme>/
    ├── metadata.json         # type, and UI colors that differ from the base
    └── syntax.json           # syntax and semantic colors
```

There are two ways to see changes live, and they work together:

- **In the browser:** `npm run editor`. Hover over anything to see what it is, or click it to change its color. The right file is saved for you. For code, it lists every rule that could apply, from the most specific to the broadest, and opens the one in use. If the theme has no rule for exactly what you clicked, choose the one with a **+** and pick a color to add it. **Remove rule** goes back to the broader one. **History** lists your changes since you opened the page; click one to go back or forward to it. With the keyboard, focus the code, move with the left and right arrow keys, and press Enter.
- **In VS Code:** press <kbd>F5</kbd>. This is the only way to check semantic colors, which need a language server.

Every push to `main` publishes the editor to [GitHub Pages](https://gitpaulo.github.io/vscode-themes/) as a demo that cannot save.

## Add or delete a theme

In the editor, press **+** next to the theme picker, or the trash can to delete the theme that is open. Names always start with "GitPaulo". A new theme is a full copy of the one you start from, so it never `extends` another. A theme that others extend cannot be deleted.

To add one by hand:

1. Create `src/<theme>/` with the two files above.
2. Add it to `contributes.themes` in `package.json`. Its `label` is the name shown in VS Code.

To build on another theme, set `"extends": "<theme>"` in `metadata.json`. Changing a color in a theme also changes the themes that extend it.

## Language samples

`test_files/` has one short file per language that shows as much of its syntax as possible. To add a language, add a file. If the editor does not recognize its extension, add it to `LANGUAGE_BY_EXTENSION` in `editor/src/highlight.ts`.

`npm run coverage -w editor -- rs.rs` lists the syntax that a sample does not show. Some names can never appear, because another rule in the grammar always wins.

## Commands

| Command | What it does |
| --- | --- |
| `npm run editor` | Open the theme editor |
| `npm run build` | Validate `src/` and build `themes/` |
| `npm run watch` | Build on every change |
| `npm run dev` | Package and install into your VS Code |
| `npm run package` | Package `dist/*.vsix` |

The install script hides VS Code's untraced `DEP0169` warning from its bundled
CLI. Other diagnostics and installation failures still surface.
| `npm test -w editor` | Test the editor |
| `npm run build -w editor` | Build the demo in `editor/dist/` |
| `npm run check -w editor` | Type check the editor |
| `npm run coverage -w editor` | Show how much syntax the samples cover |
| `npm run update-descriptions -w editor` | Refresh UI color descriptions from the [VS Code reference](https://code.visualstudio.com/api/references/theme-color) (CC BY 3.0 US) |

## Release

Change `version` in `package.json`, then push a matching `v<version>` tag. CI attaches the VSIX and the theme JSON files to a GitHub release.
