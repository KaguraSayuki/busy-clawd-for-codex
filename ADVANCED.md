# Busy Clawd for Codex

Clawd is a little orange crab that sits on the top edge of the Codex composer on macOS and Windows. Open two local conversations and each gets its own companion. Helpers bring their own laptops, and a red dot stays with a finished conversation until you read it.

![Clawd and three helpers following a simulated Codex turn](docs/response.gif)

## Install the Codex plugin

With Git and the Codex CLI installed, run the following commands. If you already have the `clawd-pets` marketplace, check its source with `codex plugin marketplace list` first.

```sh
codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex
codex plugin add busy-clawd-for-codex@clawd-pets
```

Review **SessionStart**, **UserPromptSubmit**, **PreCompact** and **PostCompact** under **Settings → Hooks** or `/hooks`. If you trust them, send a message in a local chat. Right-click the desktop companion and open **Settings → Wardrobe → Character** (设置 → 衣柜 → 角色) to switch between Clawd, Blue cloud and Peach cloud.

For a standalone pet without hooks, [download Clawd](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex.zip). Extract the `busy-clawd-for-codex` folder under `~/.codex/pets/` or `$CODEX_HOME/pets/`. Refresh **Settings → Pets**, choose **Busy Clawd for Codex** and use `/pet`. [Seven cloud pets](README.md#pets) remain available.

## Automatic startup

The plugin includes [four asynchronous hooks](plugins/busy-clawd-for-codex/hooks/hooks.json). SessionStart and UserPromptSubmit discard their input and start or reuse one watcher per plugin data directory. PreCompact and PostCompact signal that watcher when a manual or automatic compaction starts or ends. Neither launches another window. There is no login item, shell configuration or scheduled job.

- **Nothing appeared?** Open **Settings → Hooks** or `/hooks`. Check that the two startup entries are enabled and trusted. After a CLI install, you may need to reopen the desktop app. Send a message in a fresh local chat. Command hooks need a supported local client and a workspace that permits them.
- **Only one companion?** The native pet picker and gallery install only a single pet. To see the crew, install the plugin, review the hooks and ask Codex to use subagents. Under **Motion**, check the agent limit and reduced motion. The crew follows work recorded on this machine, including local persistent chats. Look for little laptops on either side of the central progress indicator. A helper with a recent open tool call stays visible across parent turns. When it finishes, it leaves even if the main chat keeps working.
- **Mac** uses a bundled, ad hoc signed universal WebKit host built from [Swift source](native/BusyClawdForCodex.swift). It is not Apple-notarized. If macOS blocks launch, leave the security settings in place. The plugin stays hidden if the host cannot start. Set `BUSY_CLAWD_FOR_CODEX_DISPLAY=browser` in the launching environment to opt into the local browser view.
- **Windows** requires Node.js 22.12+ and npm for the overlay. Extract the [desktop ZIP](https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/latest/download/busy-clawd-for-codex-desktop.zip) and double-click **Busy Clawd for Codex.cmd**. The launcher also works from a Git checkout. It installs the locked Electron and Koffi dependencies on first use, then starts the bundled worker. For automatic startup run `npm run setup` in the installed plugin’s `runtime/windows` directory. Without those dependencies the hooks open the local browser. Set `BUSY_CLAWD_FOR_CODEX_DISPLAY=browser` to force browser mode. The overlay uses Windows UI Automation to measure the composer and keeps the baseline aligned at fractional display scales. It builds the helper with the system .NET Framework compiler on first use. Use the tray icon for settings or to quit.
- **Linux** uses the local browser with Node.js 20+ and a graphical session with `xdg-open`.
- **Parallel conversations on Mac and Windows** get separate main companions by default. The right-click menu and Motion settings share this option. Pinning takes priority. The desktop watcher checks local read receipts in `state_5.sqlite` in read-only mode. Unread companions stay until read or archived. See the [desktop guide](DESKTOP.zh-CN.md) for details.
- **Persistent Clawd** wears a floating Möbius halo on both desktop platforms. Toggle it in Motion. A timed `clock.sleep` of at least five seconds puts that companion to sleep. Its violet halo turns gray and floats more slowly until the wait ends. It stays visible through the wait, up to twelve hours. Tapping to wave does not interrupt the timer. The desktop watcher falls back to the local thread’s reasoning effort if the latest log tail lacks the turn context.
- **Pause or remove** with **Quit Busy Clawd for Codex** in the desktop menu or close the browser view. A closed tab times out after about two minutes. Quit pauses prompt launches until a new session. The watcher stops after 30 minutes without state changes unless it still has active or unread parallel desks or a pending Persistent sleep. To prevent future launches disable the startup hooks, or run `codex plugin remove busy-clawd-for-codex@clawd-pets`. Quit any open crew as well. Your native pets stay installed.

## Standalone development and terminal mode

To preview a source change on Windows, run `npm run build`, quit the running tray companion and launch `Busy Clawd for Codex.cmd` from the checkout. The new Electron window loads the rebuilt page. ChatGPT can stay open. The installed marketplace plugin on either platform reads its own versioned copy. To test that copy, update the package and plugin versions together, reinstall, review any changed hooks and restart just the companion.

Use [Node.js](https://nodejs.org/) 22.12 or newer. Building the Mac overlay requires Apple's Swift compiler. Run `xcode-select --install` if you need the Command Line Tools.

```sh
git clone https://github.com/KaguraSayuki/busy-clawd-for-codex.git
cd busy-clawd-for-codex
npm ci
node dist/cli.mjs
```

For a one-step launch on a Mac with the tools above, double-click **Busy Clawd for Codex.command** in the cloned folder. The launcher builds the project on first use. On Windows, run `npm ci` and `npm run setup:windows` before using the development CLI. Run `node dist/cli.mjs desktop` for the overlay or `node dist/cli.mjs terminal` for the terminal. Linux defaults to the terminal. Run `node scripts/windows-check.mjs` on Windows to test the hidden overlay with synthetic sessions. A separate temporary Electron profile checks the rendered MCP signals, the timer gap, visibility changes and saved motion preferences.

**Try it without opening a session.** Run `node dist/cli.mjs --demo` for simulated activity, or `node dist/cli.mjs preview` for an interactive wardrobe demo in your browser. Neither mode reads your sessions.

The terminal uses the original cloud. Try `--crew classic`, `--crew workshop` or `--crew space`. The original [Classic](docs/demos/Cloud-Classic.gif), [Santa](docs/demos/Cloud-Santa.gif) and [Space](docs/demos/Cloud-Space.gif) clips remain available.

## What the animations mean

The Mac and Windows overlays share 26 optional desk gestures. Open **Motion → Clawd 的桌边动作** to adjust them. An MCP call with no dedicated gesture lights up a hub with up to four ports. A successful call sends a green pulse back to Clawd. On failure, the plug pops out. On Windows, returning to Codex reconnects an active call and skips results that arrived while the window was hidden.

### From a new request to a finished turn

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/ponder.gif" alt="Thinking" width="100%"><br><b>Thinking</b><br>A bubble appears as Clawd plans the next step.</td>
<td align="center" width="33%"><img src="docs/command.gif" alt="In the shell" width="100%"><br><b>In the shell</b><br>Clawd taps the keys as output scrolls by.</td>
<td align="center" width="33%"><img src="docs/read.gif" alt="Read or search" width="100%"><br><b>Read or search</b><br>A bright line marks the text as Clawd reads.</td>
</tr>
<tr>
<td align="center"><img src="docs/edit.gif" alt="Editing a file" width="100%"><br><b>Editing a file</b><br>Red lines give way to green ones during an edit.</td>
<td align="center"><img src="docs/web.gif" alt="On the web" width="100%"><br><b>On the web</b><br>A page scrolls as Clawd looks things up.</td>
<td align="center"><img src="docs/actions/think.gif" alt="Thinking at the desk" width="100%"><br><b>Thinking at the desk</b><br>The last task stays on screen as Clawd thinks it over.</td>
</tr>
<tr>
<td align="center"><img src="docs/reply.gif" alt="Writing a reply" width="100%"><br><b>Writing a reply</b><br>Lines fill the page during an update or an answer.</td>
<td align="center"><img src="docs/compact.gif" alt="Making room" width="100%"><br><b>Making room</b><br>Clawd folds a long transcript into a booklet, then stamps it with a check.</td>
<td align="center"><img src="docs/done.gif" alt="Turn finished" width="100%"><br><b>Turn finished</b><br>Clawd cheers. Read the reply to see how it went.</td>
</tr>
</table>

With PreCompact and PostCompact enabled, the press keeps folding until compaction ends. A client that records only the completion shows one finishing cycle.

### When a command goes wrong

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/oops.gif" alt="Command failed" width="100%"><br><b>Command failed</b><br>A spinning red X leaps out of the screen, squashes Clawd and bounces away.</td>
<td align="center" width="33%"><img src="docs/actions/shield.gif" alt="Another failure" width="100%"><br><b>Another failure</b><br>Clawd lifts the Esc key and bats the X back into the screen.</td>
<td align="center" width="33%"><img src="docs/actions/fixed.gif" alt="Retry succeeded" width="100%"><br><b>Retry succeeded</b><br>A green check, a little jump and a shower of confetti.</td>
</tr>
</table>

Foreground commands and the small background terminal share these gestures. Consecutive failures within 30 seconds or another failure of the same command bring out the key. A successful retry must match a failed command and working directory in the same turn. Cancellations and declined commands skip the red X.

### Parallel chats and Persistent mode

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/parallel.gif" alt="Parallel chats" width="100%"><br><b>Parallel chats</b><br>Each active local chat gets its own Clawd.</td>
<td align="center" width="33%"><img src="docs/actions/halo.gif" alt="Persistent mode" width="100%"><br><b>Persistent mode</b><br>A purple Möbius halo floats just below the thought bubble.</td>
<td align="center" width="33%"><img src="docs/actions/timer.gif" alt="Timed nap" width="100%"><br><b>Timed nap</b><br>A silver halo and floating Zs mark a timed wait.</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/unread.gif" alt="Unread reply" width="100%"><br><b>Unread reply</b><br>A red dot keeps that chat’s Clawd around until you read it.</td>
<td align="center"><img src="docs/idle.gif" alt="Standing by" width="100%"><br><b>Standing by</b><br>Clawd waits for work. A butterfly may stop by.</td>
<td align="center"><img src="docs/sleep.gif" alt="Dozing off" width="100%"><br><b>Dozing off</b><br>Clawd nods off after a long wait.</td>
</tr>
</table>

On Mac and Windows, Clawd can celebrate with an unread dot. The dot stays until you read or archive the chat. Restarting restores unread dots without replaying old celebrations. Once all replies are read and all work is done, one idle Clawd remains.

With the halo enabled, a Persistent timer of at least five seconds turns the halo silver. A new message can wake Clawd early.

<details>
<summary><b>Helpers, messages and background commands</b></summary>

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/team.gif" alt="Helpers at work" width="100%"><br><b>Helpers at work</b><br>A helper takes a seat as a new agent joins.</td>
<td align="center" width="33%"><img src="docs/actions/nested.gif" alt="Nested helper" width="100%"><br><b>Nested helper</b><br>A tiny helper sits on the laptop of the agent that called it.</td>
<td align="center" width="33%"><img src="docs/actions/bars.gif" alt="More helpers than seats" width="100%"><br><b>More helpers than seats</b><br>The main screen also tracks helpers with no seat.</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/plane.gif" alt="Paper plane" width="100%"><br><b>Paper plane</b><br>Clawd sends a note to one helper.</td>
<td align="center"><img src="docs/actions/call.gif" alt="Video call" width="100%"><br><b>Video call</b><br>A call can also show a note sent to a helper.</td>
<td align="center"><img src="docs/actions/letter.gif" alt="Mail arrives" width="100%"><br><b>Mail arrives</b><br>An agent sends a letter through the screen.</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/failed.gif" alt="Helper failed" width="100%"><br><b>Helper failed</b><br>A red cross and a puff of smoke appear before the lid closes.</td>
<td align="center"><img src="docs/actions/stopped.gif" alt="Helper stopped" width="100%"><br><b>Helper stopped</b><br>The screen goes dark and the helper closes the laptop.</td>
<td align="center"><img src="docs/actions/background.gif" alt="Side job" width="100%"><br><b>Side job</b><br>The small terminal shows a green check for success or a red X for failure.</td>
</tr>
</table>

Up to five helpers can sit beside each main character. Bars grow with time and fill when a helper finishes. They do not measure percentage complete.

Letters appear when the client records an incoming agent notification. A helper can finish without sending one. When a command returns a trackable background process ID, the small terminal appears beside Clawd while standing. Concurrent jobs share it and only earn a check if they all succeed. New activity can interrupt a short animation.

</details>

<details>
<summary><b>Interruptions, errors and usage limits</b></summary>

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/pause.gif" alt="Paused" width="100%"><br><b>Paused</b><br>Clawd pauses with the last task still on screen.</td>
<td align="center" width="33%"><img src="docs/actions/stuck.gif" alt="Retrying" width="100%"><br><b>Retrying</b><br>The signal pulses as the stream stalls.</td>
<td align="center" width="33%"><img src="docs/actions/lost.gif" alt="Task error" width="100%"><br><b>Task error</b><br>The signal stays dim. Check the chat for details.</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/slump.gif" alt="Usage limit" width="100%"><br><b>Usage limit</b><br>Clawd slumps over the keyboard as Zs fill the screen.</td>
<td align="center"><img src="docs/actions/nightcap.gif" alt="Hot cocoa" width="100%"><br><b>Hot cocoa</b><br>A nightcap and a mug are another way to wait out a limit.</td>
<td align="center"><img src="docs/actions/bar.gif" alt="Taking a break" width="100%"><br><b>Taking a break</b><br>Clawd can wait out a limit with two friends.</td>
</tr>
</table>

The last three are alternative animations for the same limit. To include the optional bar scene, enable **At the bar** under **Settings → Motion → Out of usage**. Check the client for the exact reason and reset time.

</details>

<details>
<summary><b>Arrivals, clicks and outfits</b></summary>

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/arrival.gif" alt="Making an entrance" width="100%"><br><b>Making an entrance</b><br>Clawd may climb onto the composer at startup.</td>
<td align="center" width="33%"><img src="docs/actions/click.gif" alt="Saying hello" width="100%"><br><b>Saying hello</b><br>Click to get a wave. A running timer keeps going.</td>
<td align="center" width="33%"><img src="docs/crew.gif" alt="Changing outfits" width="100%"><br><b>Changing outfits</b><br>Choose a crew in the wardrobe or schedule a change.</td>
</tr>
</table>

</details>

<details>
<summary><b>Standalone pet · 9 animations, 57 frames</b></summary>

These clips come from the downloadable atlas. The client chooses which animation to play. The standalone pet does not read session logs.

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/pet-idle.gif" alt="Idle" width="100%"><br><b>Idle</b><br>A blink and a glance around.</td>
<td align="center" width="33%"><img src="docs/actions/pet-right.gif" alt="Running right" width="100%"><br><b>Running right</b><br>Leaning into a run to the right.</td>
<td align="center" width="33%"><img src="docs/actions/pet-left.gif" alt="Running left" width="100%"><br><b>Running left</b><br>Swinging both arms on a run to the left.</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/pet-wave.gif" alt="Waving" width="100%"><br><b>Waving</b><br>Smiling and waving hello.</td>
<td align="center"><img src="docs/actions/pet-jump.gif" alt="Jumping" width="100%"><br><b>Jumping</b><br>A low dip, a leap and a soft landing.</td>
<td align="center"><img src="docs/actions/pet-blocked.gif" alt="Blocked" width="100%"><br><b>Blocked</b><br>A wobble with both eyes shut.</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/pet-waiting.gif" alt="Waiting" width="100%"><br><b>Waiting</b><br>Looking up for the next step.</td>
<td align="center"><img src="docs/actions/pet-work.gif" alt="Working" width="100%"><br><b>Working</b><br>Both hands tap on the keys.</td>
<td align="center"><img src="docs/actions/pet-review.gif" alt="Reviewing" width="100%"><br><b>Reviewing</b><br>Turning the pages of a little book.</td>
</tr>
</table>

</details>

These examples use synthetic events and the same drawing code as the companion. The [local event mapping](src/events.ts), wardrobe and motion settings determine what appears.

## Desktop controls

- The main character sits along the top edge of the input stack. It hides outside the active Codex window. Windows uses UI Automation by default. On Mac grant Busy Clawd for Codex Accessibility in System Settings to follow dynamic input bounds. Without an exposed control, choose a split or stacked layout estimate from the menu.
- **Click** Clawd or a helper to say hello.
- **Right-click** or use the Mac menu bar or Windows tray icon to open settings, control input tracking, choose 1×, 1.5×, 2×, 3× or 4×, or quit. Your choice is saved. The crew scales down temporarily when space beside a timer is limited.
- **Wardrobe** includes 59 hats, 55 outfits and 38 extras for Clawd. Dress each agent individually or try one of 23 crews. Save up to 24 favorites and schedule outfit changes by time and day group.
- **Motion** controls the helper limit, reduced motion, nine entrances, 26 idle activities and more.

![The macOS wardrobe with Clawd selected](docs/wardrobe.png)

## Terminal controls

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

The watcher matches retries with a bounded set of command fingerprints in memory for the current turn. Compaction hooks create single-use empty markers in the plugin data directory. A filename contains a hash of the session and turn IDs, the phase and the time. The watcher removes the markers on its next poll. It sends only animation cues to the overlay.

Session records can contain prompts, code and tool output. Busy Clawd for Codex parses recent records locally and sends only animation state to the renderer. It stores no transcript and leaves Codex configuration and logs untouched. The plugin keeps a process ID, live action category, helper counts, placement mode and optional pause marker in its private data directory. The Windows worker sends animation state to its child process through an inherited IPC pipe. The Mac plugin exchanges animation state over a private single-use Unix socket. The browser view binds only to `127.0.0.1` on a random port, with a per-launch random URL. It serves only the four UI assets and animation state. Neither renderer uploads session content. The overlay uses window bounds and optionally queries the role, parent and bounds of Codex controls. It never requests text or performs actions via Accessibility. Geometry stays in memory.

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
