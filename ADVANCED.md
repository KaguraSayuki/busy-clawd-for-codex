# Busy Clawd for Codex

On macOS, Clawd sits on the top edge of the Codex composer. Open two local conversations and each gets its own companion. Helpers bring their own laptops, and a red dot stays with a finished conversation until you read it.

![Clawd and three helpers following a simulated Codex turn](docs/response.gif)

## Install the Codex plugin

With Git and the Codex CLI installed, run the following commands. If you already have the `clawd-pets` marketplace, check its source with `codex plugin marketplace list` first.

```sh
codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex
codex plugin add busy-clawd-for-codex@clawd-pets
```

Review **SessionStart** and **UserPromptSubmit** under **Settings → Hooks** or `/hooks`. If you trust them, send a message in a local chat. Right-click the Mac companion and open **Settings → Wardrobe → Character** (设置 → 衣柜 → 角色) to switch between Clawd, Blue cloud and Peach cloud.

For a standalone pet without hooks, [download Clawd](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex.zip). Extract the `busy-clawd-for-codex` folder under `~/.codex/pets/` or `$CODEX_HOME/pets/`. Refresh **Settings → Pets**, choose **Busy Clawd for Codex** and use `/pet`. [Seven cloud pets](README.md#pets) remain available.

## Automatic startup

The plugin includes [two command hooks](plugins/busy-clawd-for-codex/hooks/hooks.json). Each one starts a short check in the background. They discard the hook input, including any prompt text. The first check starts one local watcher per plugin data directory. Further checks reuse that watcher. There is no login item, shell configuration or scheduled job.

- **Nothing appeared?** Open **Settings → Hooks** or `/hooks`. Both Busy Clawd for Codex entries should be enabled and trusted. After a CLI install, you may need to reopen the desktop app. Send a message in a fresh local chat. Command hooks need a supported local client and a workspace that permits them.
- **Only one companion?** The native pet picker and gallery install only a single pet. To see the crew, install the plugin, review the hooks and ask Codex to use subagents. Under **Motion**, check the agent limit and reduced motion. The crew follows work recorded on this machine, including local persistent chats. Look for little laptops on either side of the central progress indicator. A helper with a recent open tool call stays visible across parent turns. When it finishes, it leaves even if the main chat keeps working.
- **Mac** uses a bundled, ad hoc signed universal WebKit host built from [Swift source](native/BusyClawdForCodex.swift). It is not Apple-notarized. If macOS blocks launch, leave the security settings in place. The plugin stays hidden if the host cannot start. Set `BUSY_CLAWD_FOR_CODEX_DISPLAY=browser` in the launching environment to opt into the local browser view.
- **Windows and Linux** use a local browser and require Node.js 20+ on PATH. Linux needs a graphical session with `xdg-open`. The browser view was tested in Chrome on macOS. Native Windows and Linux launchers have not been verified on those systems.
- **Parallel conversations on Mac** get separate main companions by default. The right-click menu and Motion settings share this option. Pinning takes priority. The Mac watcher checks local read receipts in `state_5.sqlite` in read-only mode. Unread companions stay until read or archived. See the [desktop guide](DESKTOP.zh-CN.md) for details.
- **Persistent Clawd** wears a floating Möbius halo on Mac. Toggle it in Motion. A timed `clock.sleep` of at least five seconds puts that companion to sleep. Its violet halo turns gray and glows more slowly until the wait ends. It stays visible through the wait, up to twelve hours. Tapping to wave does not interrupt the timer. The Mac watcher falls back to the local thread’s reasoning effort if the latest log tail lacks the turn context.
- **Pause or remove** with **Quit Busy Clawd for Codex** in the Mac menu or close the browser view. A closed tab times out after about two minutes. Quit pauses prompt launches until a new session. The watcher stops after 30 minutes without state changes unless it still has active or unread parallel desks or a pending Persistent sleep. To prevent future launches disable both hooks, or run `codex plugin remove busy-clawd-for-codex@clawd-pets`. Quit any open crew as well. Your native pets stay installed.

## Standalone development and terminal mode

Use [Node.js](https://nodejs.org/) 22.12 or newer. The overlay also requires macOS and Apple's Swift compiler. Run `xcode-select --install` if you need the Command Line Tools.

```sh
git clone https://github.com/KaguraSayuki/busy-clawd-for-codex.git
cd busy-clawd-for-codex
npm ci
node dist/cli.mjs
```

For a one-step launch on a Mac with the tools above, double-click **Busy Clawd for Codex.command** in the cloned folder. The launcher builds the project on first use. On Linux and Windows, `node dist/cli.mjs` starts the terminal version.

**Try it without opening a session.** Run `node dist/cli.mjs --demo` for simulated activity, or `node dist/cli.mjs preview` for an interactive wardrobe demo in your browser. Neither mode reads your sessions.

The terminal uses the original cloud. Try `--crew classic`, `--crew workshop` or `--crew space`. The original [Classic](docs/demos/Cloud-Classic.gif), [Santa](docs/demos/Cloud-Santa.gif) and [Space](docs/demos/Cloud-Space.gif) clips remain available.

## Watch it work

<table>
<tr>
<td align="center" width="33%"><img src="docs/command.gif" alt="Typing on a giant keyboard"><br><b>Run commands</b></td>
<td align="center" width="33%"><img src="docs/edit.gif" alt="Removing a red line and adding a green line"><br><b>Edit code</b></td>
<td align="center" width="33%"><img src="docs/read.gif" alt="Scanning a document"><br><b>Read files</b></td>
</tr>
<tr>
<td align="center"><img src="docs/web.gif" alt="Scrolling a page"><br><b>Browse the web</b></td>
<td align="center"><img src="docs/compact.gif" alt="Compressing the conversation"><br><b>Compact context</b></td>
<td align="center"><img src="docs/reply.gif" alt="Filling in a page"><br><b>Write a reply</b></td>
</tr>
<tr>
<td align="center"><img src="docs/idle.gif" alt="A butterfly visits"><br><b>Wait for you</b></td>
<td align="center"><img src="docs/sleep.gif" alt="Sleeping"><br><b>Take a nap</b></td>
<td align="center"><img src="docs/done.gif" alt="Jumping with sparks"><br><b>Celebrate</b></td>
</tr>
</table>

### A crew for parallel work

![Three space-suited helpers join Clawd, receive a paper plane and head home](docs/agents.gif)

Up to five agents appear beside Clawd. An agent's own helpers can perch on its laptop. The crew can wave, deliver mail and react to a failed task. Available events vary with the Codex version and what it records locally.

### Mac controls

- The main character sits along the top edge of the input stack. It hides outside the active Codex window. Grant Busy Clawd for Codex Accessibility in System Settings to follow dynamic input bounds. Without an exposed control, choose a split or stacked layout estimate from the menu.
- **Click** Clawd or a helper to say hello.
- **Right-click** or use the terminal icon in the menu bar to open settings, control input tracking, choose a preferred size from 1× to 4× or quit.
- **Wardrobe** includes 59 hats, 55 outfits and 38 extras for Clawd. Dress each agent individually or try one of 23 crews. Save up to 24 favorites and schedule outfit changes by time and day group.
- **Motion** controls the helper limit, reduced motion, nine entrances, 26 idle activities and more.

![The macOS wardrobe with Clawd selected](docs/wardrobe.png)

### Terminal controls

Start Codex in one pane and run this in a second pane, at least 24 columns by 6 rows. The companion keeps its drawing separate from Codex's input and scrollback.

```sh
node dist/cli.mjs terminal --crew space --limit 3
```

| Key | Action |
| --- | --- |
| `w` | Wave when the cloud is in reach |
| `c` | Cycle crews |
| `m` | Toggle motion |
| `q` | Quit and restore the terminal |

Choose `--style blocks` for terminals with Unicode octants or `--style quarters` for older fonts. Use `--still` to reduce motion. The terminal respects `NO_COLOR`. Run `node dist/cli.mjs --help` for crew names and options.

## How live activity works

The plugin and standalone companions read recent local JSONL session logs under `$CODEX_HOME/sessions` (normally `~/.codex/sessions`). They prioritize active groups of agents over unrelated solo chats and keep a working group together while different windows receive updates. The newest active chat wins when no agents are running. In standalone mode, pass `--cwd /path/to/project` or `--session THREAD_ID`. Use `--home PATH` for a different Codex home.

Session records can contain prompts, code and tool output. Busy Clawd for Codex parses recent records locally and sends only animation state to the renderer. It stores no transcript and leaves Codex configuration and logs untouched. The plugin keeps a process ID, live action category, helper counts, placement mode and optional pause marker in its private data directory. The Mac plugin exchanges animation state over a private single-use Unix socket. The browser view binds only to `127.0.0.1` on a random port, with a per-launch random URL. It serves only the four UI assets and animation state. Neither renderer uploads session content. The overlay uses window bounds and optionally queries the role, parent and bounds of Codex controls. It never requests text or performs actions via Accessibility. Geometry stays in memory.

Logs are a best-effort signal. The watcher reads up to 512 KiB at a time, considers the 48 most recently modified session files within ten minutes, and drops stale activity. A spawn without child events expires after 30 seconds. A helper with no fresh activity disappears after two minutes. Remote-only sessions, disabled logging, long quiet operations and very short events may leave a companion idle or skip an animation. Try `--demo` to check rendering independently.

## Update, remove or develop

- Update a clone with `git pull --ff-only`, then `npm ci` and restart the companion.
- To remove it, quit the companion and delete the clone. See the [pet guide](README.md) for the native install.
- Run `npm run build`, `npm run check` and `npm test` for bundling, type checking and tests. Commit the regenerated plugin runtime alongside source changes. Rebuild the universal host on macOS with `sh scripts/build-mac.sh`. Run `node scripts/plugin-check.mjs` on a Mac and `node --import tsx scripts/live-check.mjs` with Chrome to check automatic startup and the live browser view. `npm run assets` regenerates the sprite atlases, ZIP files and animated examples. `node scripts/browser-check.mjs` checks the built preview in a local Chrome installation. Use `node scripts/page-check.mjs` to check the installer and `npm run banner` to render the README cover and social card. With FFmpeg installed, `npm run demos` exports the three scripted 36.6-second GIFs and silent MP4s to `dist/demos/`. These optional demos use the original cloud artwork.

| Area | Source |
| --- | --- |
| Plugin startup and local browser | [plugin.ts](src/plugin.ts), [live-view.ts](src/live-view.ts) |
| Activity and timing | [events.ts](src/events.ts), [engine.ts](src/engine.ts) |
| Artwork, scenes and wardrobe | [Clawd](vendor/busy-clawd/README.md), [clouds](src/art) |
| Desktop and preferences | [BusyClawdForCodex.swift](native/BusyClawdForCodex.swift), [web.ts](src/web.ts) |
| CLI and terminal | [cli.ts](src/cli.ts), [terminal.ts](src/terminal.ts) |
| Pet and README animations | [render.ts](scripts/render.ts) |
