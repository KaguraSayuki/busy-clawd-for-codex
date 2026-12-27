#!/bin/zsh
set -e
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'process.exit(parseInt(process.versions.node) < 22 || (parseInt(process.versions.node) === 22 && Number(process.versions.node.split(".")[1]) < 12) ? 1 : 0)'; then
  echo "Please install Node.js 22.12 or newer from https://nodejs.org/ and open Busy Codex again."
  exit 1
fi
if [[ ! -f dist/cli.mjs || package-lock.json -nt dist/cli.mjs ]]; then
  npm ci
fi
echo "Busy Codex is following local activity. Right-click the cloud for settings or to quit."
exec node dist/cli.mjs desktop
