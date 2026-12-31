# Busy Codex · Clawd for macOS

在 Mac 上，每个并行的 Codex 对话都有一只 Clawd。小助手会带着自己的电脑加入，完成后离开。还有未读回复时，主角会带着红点等你回来。

![Persistent Clawd 执行、思考与定时打盹时的三种状态](docs/clawd-states.png)

This macOS fork of [RishiGitH/busy-codex](https://github.com/RishiGitH/busy-codex) uses [Busy Clawd](https://github.com/samyin999/busy-clawd) for the desktop overlay. Each active conversation gets a companion. In Persistent mode, the halo sits below the thought bubble and turns silver during a timed wait. The seven original cloud pets are still available separately.

[中文安装与设置](DESKTOP.zh-CN.md) · [Install the plugin](#install-the-codex-plugin) · [Mac controls](ADVANCED.md#mac-controls) · [Privacy](ADVANCED.md#how-live-activity-works)

## Install the Codex plugin

Use Git and the Codex CLI to install the desktop build from this fork.

```sh
codex plugin marketplace add KaguraSayuki/busy-codex
codex plugin add busy-codex@busy-pets
```

This fork shares the `busy-pets` marketplace name with the original. If you already have it, check the source with `codex plugin marketplace list` before updating. Once it points to this fork, use `codex plugin marketplace upgrade busy-pets` and run the second command again.

1. Open **Settings → Hooks** or type `/hooks` in the CLI. Check **SessionStart** and **UserPromptSubmit** under `busy-codex@busy-pets`. Review the [local session reader](ADVANCED.md#how-live-activity-works) before trusting the hooks.
2. Send a prompt in a local chat to start the crew. If the hooks are missing, reopen the app after your current work finishes. An update may require another review.
3. On Mac, right-click Clawd to change its size or choose a character. The default view shows concurrent conversations and keeps unread replies visible. See the [desktop guide](DESKTOP.zh-CN.md) for precise placement and permissions.

You can also paste this request into a local Codex chat.

```text
Install the Busy Codex live crew from KaguraSayuki/busy-codex using the Codex CLI.
Add or update the busy-pets marketplace from that repository and install busy-codex@busy-pets.
Leave my pets and hook approvals unchanged.
Show me where to review both hooks.
```

**Try two helpers** in a project.

```text
Use two subagents in parallel. Have one review this project’s README and the other
inspect its tests. Summarize what they find without editing files.
```

Right-click the Mac companion to change **Motion** settings or **Quit Busy Codex**. Disable both hooks to prevent future launches.

<details>
<summary><strong>System requirements and privacy</strong></summary>

| Where you work | What opens automatically |
| --- | --- |
| Mac with the desktop app | A companion at the upper-right edge of the frontmost Codex composer. Optional Accessibility tracks the input bounds. Includes Apple Silicon and Intel builds. |
| Windows or graphical Linux | A live view in the default browser. Requires Node.js 20+ on PATH and a desktop browser. Linux uses `xdg-open`. |
| Mac where the native host can’t start | The companion stays hidden. An explicit browser mode is available separately. |

The crew reads recent local Codex session logs and keeps animation state on your machine. Cloud-only chats, headless systems and workspaces that block [plugin hooks](https://learn.chatgpt.com/docs/hooks#plugin-bundled-hooks) can’t start it. [Troubleshooting, privacy and removal](ADVANCED.md#automatic-startup)

</details>

## Pick a look

[![Seven animated pets, from the Classic cloud to Santa and an astronaut with a tiny passenger](docs/looks.gif)](https://rishigith.github.io/busy-codex/)

[Classic](https://rishigith.github.io/busy-codex/#classic) · [Sprout](https://rishigith.github.io/busy-codex/#sprout) · [Wizard](https://rishigith.github.io/busy-codex/#wizard) · [Crown](https://rishigith.github.io/busy-codex/#crown) · [Headphones](https://rishigith.github.io/busy-codex/#headphones) · [Santa](https://rishigith.github.io/busy-codex/#santa) · [Space](https://rishigith.github.io/busy-codex/#space)

Choose a name above, then click **Add pet to Codex**. Each pet has nine animations and works without hooks or session access. [Pet setup help](#add-a-native-pet)

## Meet the crews

![Classic cloud at work with three helpers](docs/demos/Busy-Codex-Classic.gif)

This demo features the original **Classic** cloud. Right-click the Mac cloud and open **Settings → Crews** to try all 22 teams. The demos show scripted turns above an illustrated composer.

| [Santa’s workshop ↗](docs/demos/Busy-Codex-Santa.gif) | [Space mission ↗](docs/demos/Busy-Codex-Space.gif) |
| :---: | :---: |
| ![Santa and his helpers at their laptops](docs/demos/Busy-Codex-Santa.gif) | ![An astronaut and a tiny space crew](docs/demos/Busy-Codex-Space.gif) |

## Add a native pet

You can keep your current native pet while using the live crew. [Pet settings and supported clients](https://learn.chatgpt.com/docs/pets)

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

## More live animations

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

The macOS desktop edition is a fork of [Busy Codex by RishiGitH](https://github.com/RishiGitH/busy-codex). Its Clawd artwork and motion come from [samyin999/busy-clawd](https://github.com/samyin999/busy-clawd), with [source notes](vendor/busy-clawd/README.md) and the [original MIT license](vendor/busy-clawd/LICENSE).

Adapted from [samyin999/busy-clawd](https://github.com/samyin999/busy-clawd/tree/1b24a4048997bb7916dde8b11c4fc29436404312) under the [MIT license](LICENSE), including terminal work credited upstream to [azidancorp](https://github.com/azidancorp/busy-clawd) and motion contributions by [sgvirtzman-ux](https://github.com/sgvirtzman-ux/busy-clawd). The blue cloud mascot and pixel artwork are custom to this port. OpenAI and Codex names and marks belong to OpenAI. This project is independent and has no official endorsement.
