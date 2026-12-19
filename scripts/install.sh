#!/usr/bin/env bash
# Installs GitPaulo VS Code Themes, replacing any version that is already installed.
#
#   curl -fsSL https://raw.githubusercontent.com/GitPaulo/vscode-themes/main/scripts/install.sh | bash
#
# Options (environment variables / arguments):
#   VERSION=v0.0.7         install a specific release instead of the latest
#   CODE=code-insiders     editor CLI(s) to install into (default: every one of code, code-insiders found)
#   install.sh <file.vsix> install a local package instead of downloading a release
set -euo pipefail

REPO="GitPaulo/vscode-themes"
VERSION="${VERSION:-latest}"

if [ -n "${CODE:-}" ]; then
  read -r -a clis <<< "$CODE"
else
  clis=()
  for cli in code code-insiders; do
    if command -v "$cli" > /dev/null; then clis+=("$cli"); fi
  done
fi
if [ "${#clis[@]}" -eq 0 ]; then
  echo "error: VS Code CLI not found. In VS Code run 'Shell Command: Install 'code' command in PATH', or set CODE=<cli>." >&2
  exit 1
fi

if [ $# -gt 0 ]; then
  vsix="$1"
else
  if [ "$VERSION" = "latest" ]; then
    api="https://api.github.com/repos/$REPO/releases/latest"
  else
    api="https://api.github.com/repos/$REPO/releases/tags/$VERSION"
  fi
  url="$(curl -fsSL "$api" | grep -o 'https://[^"]*\.vsix' | head -n 1 || true)"
  if [ -z "$url" ]; then
    echo "error: no .vsix asset found for release '$VERSION' of $REPO" >&2
    exit 1
  fi
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  vsix="$tmp/${url##*/}"
  echo "Downloading $url"
  curl -fsSL "$url" -o "$vsix"
fi

for cli in "${clis[@]}"; do
  echo "Installing $(basename "$vsix") with $cli"
  # --force replaces an installed copy even when the version is the same or older.
  "$cli" --install-extension "$vsix" --force
done

echo "Done. Already-open VS Code windows may need 'Developer: Reload Window' to pick up the update."
