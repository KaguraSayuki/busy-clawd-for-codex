#!/bin/sh
# Use the desktop app's own Node when available, including when launched
# from Finder with a minimal PATH. Never run code from the chat directory.
set -eu
cd "${PLUGIN_ROOT:?}/runtime"
unset NODE_OPTIONS NODE_PATH
for node in /Applications/ChatGPT.app/Contents/Resources/node /Applications/Codex.app/Contents/Resources/node "$HOME/Applications/ChatGPT.app/Contents/Resources/node" "$HOME/Applications/Codex.app/Contents/Resources/node" /opt/homebrew/bin/node /usr/local/bin/node /usr/bin/node; do
  if [ -x "$node" ]; then exec "$node" ./live.mjs "$1"; fi
done
exec node ./live.mjs "$1"
