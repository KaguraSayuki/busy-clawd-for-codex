#!/bin/sh
# Only copy the two bundled files into a new directory. No hooks or startup changes.
set -eu
look="${1:-clawd}"
case "$look" in
  clawd) id=busy-clawd-for-codex ;;
  classic|sprout|wizard|headphones|crown|santa|space) id="busy-clawd-for-codex-$look" ;;
  *) echo "Choose clawd, classic, sprout, wizard, headphones, crown, santa or space." >&2; exit 2 ;;
esac
source_dir=$(CDPATH='' cd -P "$(dirname "$0")/../assets/$id" && pwd)
dest="${CODEX_HOME:-$HOME/.codex}/pets/$id"
if [ -e "$dest" ] || [ -L "$dest" ]; then
  if [ ! -L "$dest" ] && [ -f "$dest/pet.json" ] && [ -f "$dest/spritesheet.webp" ] &&
     cmp -s "$source_dir/pet.json" "$dest/pet.json" && cmp -s "$source_dir/spritesheet.webp" "$dest/spritesheet.webp"; then
    printf 'Already installed in %s\n' "$dest"
    exit 0
  fi
  printf 'Existing pet left unchanged at %s\n' "$dest" >&2
  exit 1
fi
mkdir -p "$(dirname "$dest")"
mkdir "$dest"
cp "$source_dir/spritesheet.webp" "$source_dir/pet.json" "$dest/"
display_name=$(sed -n 's/^[[:space:]]*"displayName":[[:space:]]*"\([^"]*\)".*/\1/p' "$source_dir/pet.json")
printf 'Installed %s. Refresh Settings > Pets, then choose %s.\n' "$dest" "${display_name:-$id}"
