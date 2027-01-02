---
name: busy-clawd-for-codex
description: Help set up or troubleshoot the Busy Clawd for Codex live crew, or add Clawd or one of seven pixel clouds to the native pet picker.
---

For setup or a general request, explain that the plugin starts the crew automatically on the first local prompt once the user reviews and trusts its SessionStart and UserPromptSubmit hooks in Settings → Hooks or `/hooks`. PreCompact and PostCompact are two additional asynchronous hooks for the paper-folding animation. Invite the user to review them for start and finish notifications. When only the completion appears in local logs, Clawd can play a single finishing cycle. The watcher reads recent local Codex session logs. The Mac and Windows overlays follow the top edge of the composer. Windows requires Node.js 22.12+ with npm and a one-time `npm run setup` inside the installed plugin's `runtime/windows` folder. Alternatively, users can double-click Busy Clawd for Codex.cmd in the standalone checkout without hooks. Windows without overlay dependencies and graphical Linux use a browser and need Node.js 20+ on PATH. If the hooks are missing, recommend reopening the desktop app after current work finishes. Never grant trust for the user. Do not run a separate launcher or change the selected pet.

Helpers appear when real subagents work locally. Suggest a parallel review using two agents to try it. For troubleshooting, check the hook status, the Motion agent limit and whether the chat logs locally. A native pet and the live crew are independent. See the [guide](https://github.com/KaguraSayuki/busy-clawd-for-codex/blob/main/ADVANCED.md).

Guest desks appear when the local Codex log shows a supported external AI job. DSH supports both headless entry points. Optional JSON stream events can add activity detail. The Motion setting “显示外援小桌和任务交接动作” controls visitors and handoffs. A plain Zzz means a background task remains after the turn. A silver halo indicates a Persistent timer. The offline workbench uses simulated jobs.

Use Clawd by default for a general request to add a native pet. Supported looks are clawd, classic, sprout, wizard, headphones, crown, santa and space. The [preview and downloads](https://github.com/KaguraSayuki/busy-clawd-for-codex#pets) show the default Clawd and the optional clouds. The desktop overlay has a separate character selector in Settings → Wardrobe → Character (设置 → 衣柜 → 角色). If the user only asks about the plugin, explain that this is a community pet and leave their picker alone.

When asked to install the pet, run the bundled installer relative to this SKILL.md on macOS or Linux. Run `sh scripts/install.sh` for the default Clawd, or `sh scripts/install.sh wizard` for the wizard. Use the requested look only. The installer skips identical installations and refuses to replace different files. Report a conflict instead of overwriting it.

On Windows, use PowerShell to copy the matching directory from the skill's `assets` into the `pets` directory under `$env:CODEX_HOME` or `$HOME/.codex`. Clawd uses `busy-clawd-for-codex`. The seven cloud directories are `busy-clawd-for-codex-<look>`. Create the destination only when absent. Copy only `pet.json` and `spritesheet.webp`.

Verify the files match the bundled pair. Tell the user to refresh **Settings → Pets**, choose the installed display name and type `/pet` to show it, or use `/pets` in a supported Codex terminal. Selecting the pet stays with the user. The optional native pet works with the crew hooks disabled.
