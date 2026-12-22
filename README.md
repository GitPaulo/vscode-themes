# `gitpaulo-*` themes

These are my vscode themes that i've used and changed over the years 🫡

<img width="1506" height="935" alt="image" src="https://github.com/user-attachments/assets/762a5f18-ceb2-4780-960d-567759e01f20" />

<img width="960" height="118" alt="image" src="https://github.com/user-attachments/assets/6d37a2a0-7d6f-4245-9085-fd6f369db125" />

## Install or update

```sh
curl -fsSL https://raw.githubusercontent.com/GitPaulo/vscode-themes/main/scripts/install.sh | bash
```

This installs the latest release into VS Code and VS Code Insiders. Then pick a theme with **Preferences: Color Theme**: Default, Minimal, Github, Gruvbox, Original or Tsoding.

After an update, run **Developer: Reload Window** in windows that were already open.

<details>
<summary>Other options</summary>

Put these before `bash` in the command above:

- `VERSION=v0.0.7` installs a specific release.
- `CODE=code-insiders` installs into one editor only.

For Codespaces, install the themes in a VS Code profile from outside the codespace.

</details>

## Development

[Try the themes in your browser](https://gitpaulo.github.io/vscode-themes/), where you can change any color without saving it.

To edit them for real, run `npm install`, then `npm run editor`. See [DEVELOPMENT.md](DEVELOPMENT.md) for the rest.

The editor uses Microsoft's [Codicons](https://github.com/microsoft/vscode-codicons) (CC BY 4.0) and [theme color reference](https://code.visualstudio.com/api/references/theme-color) (CC BY 3.0 US).
