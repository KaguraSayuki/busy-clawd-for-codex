---
name: busy-codex
description: Preview or install the Busy Codex pixel cloud in the local Codex pet picker when someone asks for this companion or one of its seven looks.
---

Use Classic for a general request to add Busy Codex. Supported looks are classic, sprout, wizard, headphones, crown, santa and space. A request for a preview can be answered with the [interactive gallery](https://rishigith.github.io/busy-codex/). If the user only asks about the plugin, explain that this is a community pet and leave their picker alone.

When asked to install the pet, run the bundled installer relative to this SKILL.md on macOS or Linux. For example, use `sh scripts/install.sh wizard` for the wizard. Use the requested look only. The installer skips identical installations and refuses to replace different files. Report a conflict instead of overwriting it.

On Windows, use PowerShell to copy the matching directory from the skill's `assets` into the `pets` directory under `$env:CODEX_HOME` or `$HOME/.codex`. The Classic directory is `busy-codex`. The others are `busy-codex-<look>`. Create the destination only when absent. Copy only `pet.json` and `spritesheet.webp`.

Verify the files match the bundled pair. Tell the user to refresh **Settings → Pets**, choose the installed display name and type `/pet` to show it, or use `/pets` in a supported Codex terminal. Selecting the pet stays with the user. No app, session logs, hooks or extra dependencies are needed.
