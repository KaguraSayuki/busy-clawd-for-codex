#!/bin/sh
# Build the plugin's universal macOS host using Apple's command line tools.
set -eu
cd "$(dirname "$0")/.."
build=$(mktemp -d "${TMPDIR:-/tmp}/busy-clawd-for-codex.XXXXXXXX")
trap 'rm -rf "$build"' EXIT
out=plugins/busy-clawd-for-codex/runtime
mkdir -p "$out"

for arch in arm64 x86_64; do
    xcrun --sdk macosx swiftc -swift-version 5 -O -module-name BusyClawdForCodex \
        -target "$arch-apple-macos12.0" native/*.swift -o "$build/$arch"
done
xcrun lipo -create "$build/arm64" "$build/x86_64" -output "$build/BusyClawdForCodex"
case "$(xcrun lipo -archs "$build/BusyClawdForCodex")" in
    "arm64 x86_64"|"x86_64 arm64") ;;
    *) echo "Missing macOS architecture" >&2; exit 1 ;;
esac
app="$out/Busy Clawd for Codex.app"
mkdir -p "$app/Contents/MacOS"
mv "$build/BusyClawdForCodex" "$app/Contents/MacOS/BusyClawdForCodex"
cp native/Info.plist "$app/Contents/Info.plist"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --strict --all-architectures "$app"
