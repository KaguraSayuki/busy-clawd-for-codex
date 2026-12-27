[![Busy Codex · Six animated pixel pets, including an astronaut with a tiny passenger](docs/looks.gif)](https://rishigith.github.io/busy-codex/)

# Busy Codex

A community pixel pet for Codex. It taps away on a laptop, flips through a book to review its work and waves hello. Look closely at the Space helmet while it types.

**[Choose your pet →](https://rishigith.github.io/busy-codex/)** &nbsp; [Classic](https://rishigith.github.io/busy-codex/#classic) · [Sprout](https://rishigith.github.io/busy-codex/#sprout) · [Wizard](https://rishigith.github.io/busy-codex/#wizard) · [Headphones](https://rishigith.github.io/busy-codex/#headphones) · [Crown](https://rishigith.github.io/busy-codex/#crown) · [Space](https://rishigith.github.io/busy-codex/#space)

## Add it to Codex

1. [Open the gallery](https://rishigith.github.io/busy-codex/) on the computer where you use Codex.
2. Pick a look, click **Add to Codex** and confirm in the desktop app.
3. If needed, choose **Busy Codex** or your chosen look under **Settings → Pets**. Type `/pet` to show it.

No terminal, Node.js, plugin or separate app needed. The [desktop installer](https://learn.chatgpt.com/docs/app/commands) requires pet links to be enabled. If the button doesn't open, use **Other ways to install → Copy prompt** and paste it into a local Codex chat.

Codex runs the nine built-in animation states. The pet contains only a manifest and a transparent sprite sheet. It never reads your sessions. See [pet settings and supported clients](https://learn.chatgpt.com/docs/pets).

<details>
<summary><strong>Install from a ZIP or use the Codex CLI pet picker</strong></summary>

Download [Classic](docs/pets/busy-codex.zip), [Space](docs/pets/busy-codex-space.zip) or your preferred ZIP under **Other ways to install** in the gallery. Unzip it and move the folder containing `pet.json` and `spritesheet.webp` into the appropriate pets directory.

| System | Pets directory |
| --- | --- |
| macOS and Linux | `~/.codex/pets/` |
| Windows | `%USERPROFILE%\.codex\pets\` |
| Custom Codex home | `$CODEX_HOME/pets/` |

Create the pets directory if necessary. Refresh **Settings → Pets** and choose your new pet. In a supported Codex CLI session, type `/pets`. To remove a manually installed pet, switch to another pet and delete only the folder you added.

</details>

<details>
<summary><strong>Optional community plugin for installing looks from chat</strong></summary>

Use the current Codex CLI and Git to add this repository as a community marketplace and install the [Busy Codex skill](plugins/busy-codex/skills/busy-codex).

```sh
codex plugin marketplace add RishiGitH/busy-codex
codex plugin add busy-codex@busy-pets
```

Start a new local Codex chat and ask **“Use the Busy Codex plugin to add the Space pet.”** Refresh **Settings → Pets** and select **Busy Codex Space**. The plugin adds the requested look and leaves existing pets and your selection alone.

</details>

## Want the whole crew?

![Astronaut helpers at their laptops, passing a paper plane](docs/agents.gif)

The [optional Mac overlay and terminal companion](ADVANCED.md) can show up to five helpers, pass paper planes and react to work recorded in local session logs. The Mac overlay can sit above the composer. The native Space pet has a tiny animated passenger of its own. It doesn't track individual agents or attach to the composer.

## Credits

Adapted from [samyin999/busy-clawd](https://github.com/samyin999/busy-clawd/tree/1b24a4048997bb7916dde8b11c4fc29436404312) under the [MIT license](LICENSE), including terminal work credited upstream to [azidancorp](https://github.com/azidancorp/busy-clawd) and motion contributions by [sgvirtzman-ux](https://github.com/sgvirtzman-ux/busy-clawd). The blue cloud mascot and pixel artwork are custom to this port. OpenAI and Codex names and marks belong to OpenAI. This project is independent and has no official endorsement.
