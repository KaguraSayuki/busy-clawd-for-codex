---
name: busy-codex
description: Help set up or troubleshoot the Busy Codex live crew, or add one of seven optional pixel clouds to the native pet picker.
---

For setup or a general request, explain that the plugin starts the crew automatically on the first local prompt once the user reviews and trusts its SessionStart and UserPromptSubmit hooks in Settings → Hooks or `/hooks`. The watcher reads recent local Codex session logs. On Mac it shows a floating overlay. Windows and graphical Linux use a browser and need Node.js 20+ on PATH. If the hooks are missing, recommend reopening the desktop app after current work finishes. Never grant trust for the user. Do not run a separate launcher or change the selected pet.

Helpers appear when real subagents work locally. Suggest a parallel review using two agents to try it. For troubleshooting, check the hook status, the Motion agent limit and whether the chat logs locally. A native pet and the live crew are independent. See the [guide](https://github.com/RishiGitH/busy-codex/blob/main/ADVANCED.md).

Use Classic for a general request to add a native pet. Supported looks are classic, sprout, wizard, headphones, crown, santa and space. A request for a preview can be answered with the [interactive gallery](https://rishigith.github.io/busy-codex/). If the user only asks about the plugin, explain that this is a community pet and leave their picker alone.

When asked to install the pet, run the bundled installer relative to this SKILL.md on macOS or Linux. For example, use `sh scripts/install.sh wizard` for the wizard. Use the requested look only. The installer skips identical installations and refuses to replace different files. Report a conflict instead of overwriting it.

On Windows, use PowerShell to copy the matching directory from the skill's `assets` into the `pets` directory under `$env:CODEX_HOME` or `$HOME/.codex`. The Classic directory is `busy-codex`. The others are `busy-codex-<look>`. Create the destination only when absent. Copy only `pet.json` and `spritesheet.webp`.

Verify the files match the bundled pair. Tell the user to refresh **Settings → Pets**, choose the installed display name and type `/pet` to show it, or use `/pets` in a supported Codex terminal. Selecting the pet stays with the user. The optional native pet works with the crew hooks disabled.
