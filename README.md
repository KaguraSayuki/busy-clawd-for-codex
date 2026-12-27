<h1><img src="src/mark.svg" width="32" align="top" alt=""> Busy Codex</h1>

A little blue cloud sits above your composer and acts out what Codex is doing. It hops across a keyboard, scans files, edits code, and sends paper planes to its helpers.

![Animated preview of a Codex turn, including a terminal, edits, three helpers, a paper plane and a celebration](docs/response.gif)

<sub>Illustrated composer preview. The floating companion uses these same animation frames.</sub>

An independent port of [Busy Clawd](https://github.com/samyin999/busy-clawd) for Codex. Unofficial and unaffiliated with OpenAI.

## Choose where it lives

| Version | What you get | Start from the project folder |
| --- | --- | --- |
| **Mac overlay** | Draggable cloud, live activity, helpers, clicks and a wardrobe | `npm start` |
| **Terminal** | Live animations in a second terminal or split pane | `npm start -- terminal` |
| **Native pet** | A lightweight, nine-state sprite driven by the Codex pet picker | `npm start -- install-pet` |

### Quick start

Use [Node.js](https://nodejs.org/) 22.12 or newer. The overlay also requires macOS and Apple's Swift compiler. Run `xcode-select --install` if you need the Command Line Tools.

```sh
git clone https://github.com/RishiGitH/busy-codex.git
cd busy-codex
npm ci
npm start
```

On a Mac you can also double-click **Busy Codex.command** in the cloned folder. The launcher builds the project on first use. On Linux and Windows, `npm start` starts the terminal version.

**Try it without opening a session.** Run `npm run demo` for simulated activity, or `npm start -- preview` for an interactive wardrobe demo in your browser. Neither mode reads your sessions.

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

![Three space-suited helpers join the cloud, receive a paper plane and head home](docs/agents.gif)

Up to five agents appear beside the cloud. An agent's own helpers can perch on its laptop. The crew can wave, deliver mail and react to a failed task. Available events vary with the Codex version and what it records locally.

### Mac controls

- **Drag** the cloud into place. It estimates the position of the composer from the frontmost Codex window and remembers your adjustment. The overlay is a separate transparent window, so it can float over other apps too.
- **Click** the cloud or a helper to say hello.
- **Right-click** or use the terminal icon in the menu bar to open settings, turn window following on or off, reset position, resize from 1× to 4× or quit.
- **Wardrobe** has 56 hats, 44 outfits and 33 extras. Dress each agent individually or try one of 21 crews. Save up to 24 favorites and schedule outfit changes by time and day group.
- **Motion** controls the helper limit, reduced motion, nine entrances, 26 idle activities and more.

![A chef-hat cloud on its giant keyboard above the wardrobe and schedule controls](docs/wardrobe.png)

### Terminal controls

Start Codex in one pane and run this in a second pane, at least 24 columns by 6 rows. The companion keeps its drawing separate from Codex's input and scrollback.

```sh
npm start -- terminal --crew space --limit 3
```

| Key | Action |
| --- | --- |
| `w` | Wave when the cloud is in reach |
| `c` | Cycle crews |
| `m` | Toggle motion |
| `q` | Quit and restore the terminal |

Choose `--style blocks` for terminals with Unicode octants or `--style quarters` for older fonts. Use `--still` to reduce motion. The terminal respects `NO_COLOR`. Run `npm start -- --help` for crew names and options.

### Native Codex pet

```sh
npm start -- install-pet
```

Open the pet picker in a Codex client that supports local custom pets, restart it if needed, and choose **Busy Codex**. The installer adds [two files](pet) under `${CODEX_HOME:-$HOME/.codex}/pets/busy-codex/` and leaves existing installations alone. You can also copy that folder manually without installing Node. The [Codex pet format](https://github.com/openai/skills/blob/main/skills/.curated/hatch-pet/references/codex-pet-contract.md) uses 57 active frames in a transparent 8 × 9 grid. The client chooses when to display each state. The native pet runs independently of the live watcher, wardrobe and helper crew.

## How live activity works

The Mac and terminal companions read recent local JSONL session logs under `$CODEX_HOME/sessions` (normally `~/.codex/sessions`). They follow the most recently active top-level session. To narrow the view, pass `--cwd /path/to/project` or `--session THREAD_ID`. Use `--home PATH` for a different Codex home.

Session records can contain prompts, code and tool output. Busy Codex parses recent records locally and sends only animation state to the renderer. It makes no network requests at runtime, stores no session transcript, and leaves Codex configuration and logs untouched. The overlay uses window bounds for positioning. Preferences and position stay on your Mac.

Logs are a best-effort signal. The watcher reads up to 512 KiB at a time, considers the 48 most recently modified session files within ten minutes, and drops stale activity. Remote-only sessions, disabled logging, long quiet operations and very short events may leave the cloud idle or skip an animation. Try `--demo` to check rendering independently.

## Update, remove or develop

- Update a clone with `git pull --ff-only`, then `npm ci` and restart the companion.
- To remove it, quit the companion and delete the clone. For the native pet, select a different pet and remove only the `pets/busy-codex` folder you installed.
- Run `npm run check`, `npm test` and `npm run build` for type checking, tests and bundling. `npm run assets` regenerates the sprite atlas and animated examples. `node scripts/browser-check.mjs` checks the built preview in a local Chrome installation.

| Area | Source |
| --- | --- |
| Activity and timing | [events.ts](src/events.ts), [engine.ts](src/engine.ts) |
| Artwork, scenes and wardrobe | [src/art](src/art) |
| Desktop and preferences | [BusyCodex.swift](native/BusyCodex.swift), [web.ts](src/web.ts) |
| CLI and terminal | [cli.ts](src/cli.ts), [terminal.ts](src/terminal.ts) |
| Pet and README animations | [render.ts](scripts/render.ts) |

## Credits

Adapted from [samyin999/busy-clawd](https://github.com/samyin999/busy-clawd/tree/1b24a4048997bb7916dde8b11c4fc29436404312) under the [MIT license](LICENSE), including terminal work credited upstream to [azidancorp](https://github.com/azidancorp/busy-clawd) and motion contributions by [sgvirtzman-ux](https://github.com/sgvirtzman-ux/busy-clawd). The blue cloud mascot and pixel artwork are custom to this port. OpenAI and Codex names and marks belong to OpenAI. This project is independent and has no official endorsement.
