![Busy Codex thinks, ducks behind the composer, starts coding and sends a paper plane to three helpers](docs/demos/Busy-Codex-Classic.gif)

# Busy Codex

A little blue cloud for Codex. It thinks for a moment, ducks behind your message box and pops up at a keyboard. When the agents show up, they each get a laptop.

**[Set up the live crew in Codex ↗](https://rishigith.github.io/busy-codex/#plugin)** · [Manual install](#install-the-codex-plugin) · [Add just a pet](https://rishigith.github.io/busy-codex/) · [Santa and Space GIFs](#meet-the-crews) · [Controls and terminal mode](ADVANCED.md)

## Install the Codex plugin

[Open crew setup](https://rishigith.github.io/busy-codex/#plugin) and click **Set up in Codex**. A local chat opens with the install request ready to review. Press **Send**, then review the two Busy Codex hooks under **Settings → Hooks**. Once trusted, the crew starts on your next local prompt. No separate launch command or terminal to keep open.

**If the app didn’t open**, paste this request into a local Codex chat.

```text
Install the Busy Codex live crew from RishiGitH/busy-codex using the Codex CLI.
Add or update the busy-pets marketplace from that repository and install busy-codex@busy-pets.
Leave my pets and hook approvals unchanged.
Show me where to review both hooks.
```

**Or run these commands once** with Git and a current Codex CLI.

```sh
codex plugin marketplace add RishiGitH/busy-codex
codex plugin add busy-codex@busy-pets
```

**Already have the pet-only plugin?** Upgrade it once.

```sh
codex plugin marketplace upgrade busy-pets
codex plugin add busy-codex@busy-pets
```

1. In the desktop app, open **Settings → Hooks** or **Review hooks**. In the CLI, type `/hooks`. If the plugin hasn’t appeared yet, restart the app after your current work finishes.
2. Review **SessionStart** and **UserPromptSubmit** from `busy-codex@busy-pets`. Trust them if you’re comfortable with the [local activity reader](ADVANCED.md#how-live-activity-works). Codex may request another review after updates.
3. Send a prompt in a new **local** chat. The cloud starts automatically. To see helpers, try this in a project.

```text
Use two subagents in parallel. Have one review this project’s README and the other
inspect its tests. Summarize what they find without editing files.
```

The GIF shows a scripted turn above an illustrated composer. Live helpers appear only while Codex runs subagents, up to five at once. Persistent mode alone doesn’t create helpers. Right-click the Mac cloud to choose **Crews**, **Motion** or **Quit**. The next session can start it again.

| Where you work | What opens automatically |
| --- | --- |
| Mac with the desktop app | A draggable overlay. Uses the app’s bundled Node when available. Includes Apple Silicon and Intel builds. |
| Windows or graphical Linux | A live view in the default browser. Requires Node.js 20+ on PATH and a desktop browser. Linux uses `xdg-open`. |
| Mac where the native host can’t start | The same local browser view. Mac CLI-only setups need Node.js 20+. |

The crew reads recent local Codex session logs and keeps animation state on your machine. Cloud-only chats, headless systems and workspaces that block [plugin hooks](https://learn.chatgpt.com/docs/hooks#plugin-bundled-hooks) can’t start it. [Troubleshooting, privacy and removal](ADVANCED.md#automatic-startup)

## Pick a look

[![Seven animated pets, from the Classic cloud to Santa and an astronaut with a tiny passenger](docs/looks.gif)](https://rishigith.github.io/busy-codex/)

[Classic](https://rishigith.github.io/busy-codex/#classic) · [Sprout](https://rishigith.github.io/busy-codex/#sprout) · [Wizard](https://rishigith.github.io/busy-codex/#wizard) · [Crown](https://rishigith.github.io/busy-codex/#crown) · [Headphones](https://rishigith.github.io/busy-codex/#headphones) · [Santa](https://rishigith.github.io/busy-codex/#santa) · [Space](https://rishigith.github.io/busy-codex/#space)

**Only want one pet?** Choose a look above and click **Add pet to Codex**. That installs a native pet with nine states, including working, reviewing and waving. It needs no hooks or log access. The live crew is separate, so you can keep your existing pet. [Pet settings and supported clients](https://learn.chatgpt.com/docs/pets)

With the plugin installed, you can also ask for a pet by name.

```text
Use the Busy Codex plugin to add the Classic pet.
```

Replace `Classic` with any look above. Refresh **Settings → Pets**, select it and type `/pet` to show it. In a supported Codex CLI session, type `/pets`.

**If Add pet to Codex doesn't open**, paste this request into a local Codex chat. The [gallery](https://rishigith.github.io/busy-codex/) can also copy a prompt for any other look.

```text
Add Busy Codex to my local pet picker from https://rishigith.github.io/busy-codex/pets/busy-codex.zip.
Copy only pet.json and spritesheet.webp into a new busy-codex folder in my Codex pets directory.
Keep my existing pets and settings unchanged.
```

<details>
<summary><strong>Install from a ZIP or use the Codex CLI pet picker</strong></summary>

Download [Classic](docs/pets/busy-codex.zip), [Space](docs/pets/busy-codex-space.zip) or your preferred ZIP under **Copy a pet prompt or download the ZIP** in the gallery. Unzip it and move the folder containing `pet.json` and `spritesheet.webp` into the appropriate pets directory.

| System | Pets directory |
| --- | --- |
| macOS and Linux | `~/.codex/pets/` |
| Windows | `%USERPROFILE%\.codex\pets\` |
| Custom Codex home | `$CODEX_HOME/pets/` |

Create the pets directory if necessary. Refresh **Settings → Pets** and choose your new pet. In a supported Codex CLI session, type `/pets`. To remove a manually installed pet, switch to another pet and delete only the folder you added.

</details>

## Meet the crews

**Classic** opens this page with a wizard, a sprout and a helper in headphones. The [live companion](ADVANCED.md) follows local Codex session activity and can show up to five agents. In the Mac wardrobe, open **Crews** to switch between 22 teams.

### Santa’s workshop

Two elves and a reindeer help Santa get the tests passing. [Open the Santa GIF](docs/demos/Busy-Codex-Santa.gif) · [Add Santa as a pet](https://rishigith.github.io/busy-codex/#santa)

![Santa thinks, pops up at his desk and sends a paper plane to the workshop crew](docs/demos/Busy-Codex-Santa.gif)

### Space mission

A tiny astronaut, an alien and a crewmate in headphones report for duty. [Open the Space GIF](docs/demos/Busy-Codex-Space.gif) · [Add Space as a pet](https://rishigith.github.io/busy-codex/#space)

![A blue astronaut codes with three helpers, then jumps for joy](docs/demos/Busy-Codex-Space.gif)

### More live animations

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

[Explore the wardrobe, crew settings and terminal controls →](ADVANCED.md)

## Credits

Adapted from [samyin999/busy-clawd](https://github.com/samyin999/busy-clawd/tree/1b24a4048997bb7916dde8b11c4fc29436404312) under the [MIT license](LICENSE), including terminal work credited upstream to [azidancorp](https://github.com/azidancorp/busy-clawd) and motion contributions by [sgvirtzman-ux](https://github.com/sgvirtzman-ux/busy-clawd). The blue cloud mascot and pixel artwork are custom to this port. OpenAI and Codex names and marks belong to OpenAI. This project is independent and has no official endorsement.
