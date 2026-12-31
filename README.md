<p align="center">
  <img src="docs/looks.gif" width="100%" alt="Busy Clawd for Codex · 戴着莫比乌斯光环的 Clawd 在键盘上敲代码，四只小助手分坐两边">
</p>

<p align="center">
  <strong>每个对话一只小章鱼。忙完了，就带着红点等你回来。</strong>
</p>

<p align="center">
  <a href="#install">安装桌面版</a> · <a href="#pets">下载独立宠物</a> · <a href="DESKTOP.zh-CN.md">中文设置指南</a> · <a href="ADVANCED.md">English guide</a>
</p>

**Busy Clawd for Codex** 让小章鱼坐在 Mac 上的 Codex 输入框边。一个对话在读代码，另一个在跑测试，两只 Clawd 就各忙各的。叫来子代理时，小助手也会搬着电脑加入。等你读完所有回复，桌边就留下一只待机的 Clawd。

![Clawd 从思考到执行命令、改代码、协同和完成的桌面浮窗演示](docs/response.gif)

**想换个角色？** 在 Mac 上右键点小章鱼，打开 **设置 → 衣柜 → 角色**，可以在 **Clawd、经典蓝云、晚霞橙云** 之间随时切换。主角和小助手还能分别换装。[看看衣柜](docs/wardrobe.png)

### 看懂它在忙什么

| 看到的动作 | 对话的状态 |
| --- | --- |
| 多只主角各自工作 | 多个本地对话并行。想只看一组，可以右键锁定当前会话。 |
| 小助手坐在电脑前 | 子代理正在工作。每组最多显示五只，自动给中间的计时框留位置。 |
| 紫色莫比乌斯环 | Clawd 正在运行 Persistent 任务。思考时，气泡从光环上方冒出来。 |
| 银灰色光环和 Z | Persistent 进入至少 5 秒的定时等待。点一下会挥手，计时照常继续。 |
| 红点 | 对话已完成，还有未读回复。打开对应对话、回执更新后，红点才会消失。 |

![Persistent 模式下的执行、思考和定时打盹](docs/clawd-states.png)

右键菜单提供 **1×、1.5×、2×、3× 和 4×**。输入框放得下时保持所选大小，空间不足才一起缩小。切到其他应用时浮窗会收起。

<a name="install"></a>
## 安装桌面版

想看并行对话、子代理和 Persistent 光环，安装这个插件。如果只想养一只小章鱼，可以直接跳到 [Pets](#pets)。

准备好 Git 和 Codex CLI，在终端执行以下命令。Mac 版已包含 Apple Silicon 和 Intel 两种构建。

```sh
codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex
codex plugin add busy-clawd-for-codex@clawd-pets
```

1. 打开 **设置 → Hooks**（Settings → Hooks），也可以在 CLI 中输入 `/hooks`。
2. 在 Busy Clawd for Codex 下查看 [SessionStart 和 UserPromptSubmit](plugins/busy-clawd-for-codex/hooks/hooks.json)。了解[本地数据的使用范围](DESKTOP.zh-CN.md#数据范围)后，由你决定是否信任这两条命令。
3. 回到本地 Codex 对话，发送一条消息。想试试小助手，可以让 Codex 派两个子代理分别读项目说明和测试目录。

插件读取近期本机会话日志。Mac 并行模式还会只读查询本机的已读回执。日志可能含有提示词、源码和命令输出，动画在本机处理。可选的辅助功能权限用于定位输入框。云端独有的会话可能无法显示。

<details>
<summary>已有 clawd-pets 市场，怎样更新？</summary>

先运行 `codex plugin marketplace list` 核对来源，确认指向 `KaguraSayuki/busy-clawd-for-codex` 后再更新。

```sh
codex plugin marketplace upgrade clawd-pets
codex plugin add busy-clawd-for-codex@clawd-pets
```

更新后如果显示 `modified`，请重新查看两条钩子。[定位、权限和卸载说明](DESKTOP.zh-CN.md)

</details>

<details>
<summary>也可以让本地 Codex 帮忙安装</summary>

```text
Install the Busy Clawd for Codex live crew from KaguraSayuki/busy-clawd-for-codex using the Codex CLI.
Add or update the clawd-pets marketplace from that repository and install busy-clawd-for-codex@clawd-pets.
Leave my pets and hook approvals unchanged.
Show me where to review both hooks.
```

</details>

Windows 和图形化 Linux 使用浏览器里的小云，需要 Node.js 20+。终端版也保留小云。输入框贴靠、并行主角、三种角色切换和光环属于 macOS 浮窗。[其他平台与开发说明](ADVANCED.md)

## Pets

<img align="right" width="144" src="docs/pet.gif" alt="Clawd 挥手、敲键盘、翻书和跳跃的原生宠物预览">

**[下载 Busy Clawd for Codex（ZIP）](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex.zip)**

独立宠物默认提供 Clawd，包含 9 组动作、57 帧。它可以单独使用，无需开启 Hooks，也不会读取会话日志。桌面浮窗和 Pets 可以分别选择角色。

解压后把 `busy-clawd-for-codex` 文件夹放进 `~/.codex/pets/`。在 **设置 → Pets** 刷新，选中 **Busy Clawd for Codex**，输入 `/pet` 显示。使用自定义目录时改放到 `$CODEX_HOME/pets/`，Windows 默认目录是 `%USERPROFILE%\.codex\pets\`。

已有插件时，也可以直接对 Codex 说「帮我用 Busy Clawd for Codex 安装 Clawd」。从源码安装时，在仓库根目录执行以下命令。

```sh
sh plugins/busy-clawd-for-codex/skills/busy-clawd-for-codex/scripts/install.sh
```

还可以下载七种小云，和 Clawd 一起保留，在 Pets 中切换。

[经典](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-classic.zip) · [嫩芽](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-sprout.zip) · [巫师](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-wizard.zip) · [皇冠](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-crown.zip) · [耳机](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-headphones.zip) · [圣诞](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-santa.zip) · [太空](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-space.zip)

## 来源与许可

[KaguraSayuki](https://github.com/KaguraSayuki) 在 [RishiGitH / Busy Codex](https://github.com/RishiGitH/busy-codex) 的基础上继续开发并独立维护本项目。这个版本加入了 macOS 输入框贴靠、并行对话与未读提醒、Persistent 光环和定时打盹，并将 Clawd 带到独立 Pets。

Clawd 的像素造型、动作和衣柜来自 [samyin999 / Busy Clawd](https://github.com/samyin999/busy-clawd)。感谢 [azidancorp](https://github.com/azidancorp/busy-clawd) 的终端改进和 [sgvirtzman-ux](https://github.com/sgvirtzman-ux/busy-clawd) 的动作贡献。小云角色与原版安装页由 RishiGitH 提供。

本项目按 [MIT 许可证](LICENSE) 发布，保留[原始渲染器的许可](vendor/busy-clawd/LICENSE)和[来源记录](vendor/busy-clawd/README.md)。这是独立社区项目，与 OpenAI 和 Anthropic 无官方关联。
