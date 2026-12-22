# `gitpaulo-*` themes

These are my vscode themes that i've used and changed over the years 🫡

<img width="1506" height="935" alt="image" src="https://github.com/user-attachments/assets/762a5f18-ceb2-4780-960d-567759e01f20" />

<img width="960" height="118" alt="image" src="https://github.com/user-attachments/assets/6d37a2a0-7d6f-4245-9085-fd6f369db125" />


### Install or update

```sh
curl -fsSL https://raw.githubusercontent.com/GitPaulo/vscode-themes/main/scripts/install.sh | bash
```

This installs the latest release into every VS Code CLI it finds (`code`, `code-insiders`). Run it again at any time to update; it replaces whatever version is already installed. Options:

```sh
curl -fsSL .../install.sh | VERSION=v0.0.7 bash       # a specific release
curl -fsSL .../install.sh | CODE=code-insiders bash   # a specific editor CLI
```

Open windows may need **Developer: Reload Window** to pick up an update.

### For codespaces consider

> [!NOTE]
> Probably just install in a profile (from outside a codespace workspace)

For example, structure it like this:

```
my-project/
├── .devcontainer/
├── gpthemes/
│   ├── package.json
│   └── themes/
│       └── gitpaulo_*.json   # from `npm run build` or a release .vsix
├── ...
```

### Local Dev

Requires Node (see `.nvmrc`). Run `npm install` once.

Themes are generated: edit the JSONC sources in `src/`, never `themes/`.

```
src/
├── base/vscode-colors.json   # workbench colors shared by every theme
└── <theme>/
    ├── metadata.json         # type, semanticHighlighting, optional per-theme "colors" overrides
    └── syntax.json           # tokenColors + semanticTokenColors
```

A theme can build on another with `"extends": "<theme>"` in its `metadata.json`. It inherits everything from that theme, and its own token rules are applied on top. For example, `default` is `minimal` plus Tsoding's keyword color.

Each `src/<theme>/` must have a matching `contributes.themes` entry in `package.json`; its `label` becomes the theme name.

**Inner loop:** press <kbd>F5</kbd> ("Preview Themes"). This starts `npm run watch` and opens `test_files/` in an Extension Development Host. Saving any file in `src/` rebuilds the themes, and the preview window updates live. Build errors show up in the Problems panel.

**Theme editor:** run `npm run editor` to edit colors in the browser. Hover over any code or UI element in the preview to see what it is and where else its color is used, and click it to change the color. With the keyboard, focus the code, move with the left and right arrow keys, and press Enter. The preview updates immediately and the change is saved to the file in `src/` that defines it.

- The color editor shows where a color is defined and which themes it affects. For example, editing an inherited color in `default` changes `minimal` too. UI colors can be overridden in one theme (themes that extend it inherit the override).
- Edits keep comments and formatting. Changes made to `src/` or `test_files/` elsewhere show up automatically.
- Semantic token colors are editable but not previewed, because they need a language server. To check them, run the <kbd>F5</kbd> preview at the same time; it picks up every saved edit.
- To add a sample, put a file in `test_files/`. If its extension is not recognized, add it to `LANGUAGE_BY_EXTENSION` in `editor/src/highlight.ts`.
- UI color descriptions come from the [VS Code theme color reference](https://code.visualstudio.com/api/references/theme-color) (CC BY 3.0 US). Refresh them with `npm run update-descriptions -w editor`.

| Command | What it does |
| --- | --- |
| `npm run build` | Build and validate `themes/*.json` (JSONC syntax, duplicate keys, color formats, unknown properties) |
| `npm run watch` | Rebuild whenever `src/` or `package.json` changes |
| `npm run editor` | Open the theme editor |
| `npm run check -w editor` | Type check the theme editor |
| `npm test -w editor` | Test the theme editor |
| `npm run package` | Build and package `dist/*.vsix` |
| `npm run dev` | Package and install into your local VS Code via `scripts/install.sh` (replaces any installed version) |

**Release:** bump `version` in `package.json`, then push a matching `v<version>` tag. CI builds the VSIX and attaches it to a GitHub release.
