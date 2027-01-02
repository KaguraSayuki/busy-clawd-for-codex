# Busy Clawd for Codex

## 中文

解压整个文件夹。双击 `clawd-workbench.html` 离线查看 32 个场景，其中「外援」分类包含 6 个新场景。`previews` 里另有助手轮换、队形和原生计划模式的演示。这些演示使用模拟数据。

**Windows 手动启动**　安装 Node.js 22.12 或更高版本及 npm，然后双击 `Busy Clawd for Codex.cmd`。首次运行会下载 Electron 和 Koffi。升级时先从系统托盘退出旧版，再启动新版。

**Mac 和 Windows 插件安装**　保留隐藏的 `.agents` 文件夹。在本目录打开终端，使用支持插件的 Codex CLI 运行以下命令。作为本地市场使用时，请保留解压目录。

```sh
codex plugin marketplace add .
codex plugin add busy-clawd-for-codex@clawd-pets
```

在「设置 → Hooks → Busy Clawd for Codex」审核 SessionStart、UserPromptSubmit、PreCompact 和 PostCompact。前两条启动桌宠，后两条播放上下文压缩动画。Windows 插件版还需在已安装插件的 `runtime/windows` 目录运行一次 `npm run setup`。Mac 版同时支持 Apple Silicon 与 Intel，使用本地临时签名，未经 Apple 公证。

已有安装请阅读[升级指南](https://github.com/KaguraSayuki/busy-clawd-for-codex/blob/main/DESKTOP.zh-CN.md#upgrade)。桌宠通过近期本地会话记录判断动作，独立 Pets 版可另行下载。

## English

Extract the entire folder. Open `clawd-workbench.html` to explore 32 scenes offline, including six guest and background scenes. The `previews` folder contains simulated helper rotations, layouts and native Plan mode examples.

**Manual Windows launch** requires Node.js 22.12+ and npm. Double-click `Busy Clawd for Codex.cmd`. The first launch downloads Electron and Koffi. Quit a previous crew from the tray before upgrading.

**Codex plugin on Mac and Windows**. Keep the hidden `.agents` folder. Run the two commands above from this folder with a plugin-capable Codex CLI. Keep the extracted directory in place for local marketplace updates. On Windows, also run `npm run setup` once in the installed plugin's `runtime/windows` folder. The universal Mac app is ad hoc signed and has no Apple notarization.

Review SessionStart, UserPromptSubmit, PreCompact and PostCompact in **Settings → Hooks → Busy Clawd for Codex**. The first two start the crew. The others animate context compaction. The crew follows recent local session logs. See the [English guide](https://github.com/KaguraSayuki/busy-clawd-for-codex/blob/main/ADVANCED.md) for upgrades, permissions and the separate standalone pet.
