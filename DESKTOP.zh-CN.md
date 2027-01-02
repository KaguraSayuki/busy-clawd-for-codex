# Busy Clawd for Codex 桌面版

[KaguraSayuki/busy-clawd-for-codex](https://github.com/KaguraSayuki/busy-clawd-for-codex) 由 KaguraSayuki 在 [RishiGitH/busy-codex](https://github.com/RishiGitH/busy-codex/tree/08566a3b12ee3c02e2a2d64c59982eae51b27b0a) 的基础上继续开发，使用 [samyin999 的 Busy Clawd](vendor/busy-clawd/README.md) 绘制小螃蟹 Clawd。Mac、Windows 浮窗和[独立 Pets](README.md#pets) 默认使用 Clawd。原先的七款小云都可以单独安装。终端和实时浏览器视图继续使用小云。

![Clawd 在执行、思考和定时打盹时的状态](docs/clawd-states.png)

[26 种桌边动作](README.md#desk) · [6 个外援和后台场景](README.md#visitors) · [更新已有安装](#upgrade) · [English guide](ADVANCED.md)

## 安装桌面版

[三种队形](docs/actions/crew-layout.png) · [工位轮换](docs/actions/crew-replay.gif) · [助手动作](docs/actions/helper-actions.gif) · [计划模式](docs/actions/plan-and-tools.gif)

**先看看新动作**　解压 [v2.3.0 桌面版 ZIP](https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/download/v2.3.0/busy-clawd-for-codex-desktop.zip)，双击 `clawd-workbench.html`。空格暂停，左右方向键逐帧查看，上下方向键切换动作。图鉴使用模拟事件，无需连接 Codex。

**Windows 直接启动**　安装 Node.js 22.12 或更高版本（含 npm），解压[桌面版 ZIP](https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/latest/download/busy-clawd-for-codex-desktop.zip)，双击解压目录里的 [Busy Clawd for Codex.cmd](Busy%20Clawd%20for%20Codex.cmd)。第一次运行会安装 Electron 和 Koffi。桌宠使用 Windows 自带的 .NET Framework 编译定位助手，保存在 `%APPDATA%\Busy Clawd for Codex`。无需运行下方插件命令。

**从 GitHub 安装插件**　安装 Git 和 Codex CLI 后，在终端运行以下命令。Mac 版包含 Apple Silicon 和 Intel 两种构建，采用临时签名，未经 Apple 公证。如果已经有 `clawd-pets` 市场，请先查看[更新说明](#upgrade)。

```sh
codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex
codex plugin add busy-clawd-for-codex@clawd-pets
```

安装后请先了解[插件读取哪些本地数据](#数据范围)，再决定是否信任启动钩子。

**从桌面 ZIP 添加本地市场**　保留完整目录和隐藏的 `.agents` 文件夹。在解压后包含 `plugins` 的目录打开终端，使用下面这组命令。选择此方式后不必再添加 GitHub 市场。

```sh
codex plugin marketplace add .
codex plugin add busy-clawd-for-codex@clawd-pets
```

<a name="upgrade"></a>
## 更新桌面版

先从菜单栏或系统托盘退出旧桌宠，ChatGPT 可以保持打开。Windows 双击启动的用户只需把新 ZIP 解压到新目录，再双击其中的启动器。插件用户先运行 `codex plugin marketplace list` 查看 `clawd-pets` 的来源。

**跟随 GitHub 默认分支**　确认市场指向 `KaguraSayuki/busy-clawd-for-codex` 后运行以下命令。

```sh
codex plugin marketplace upgrade clawd-pets
codex plugin add busy-clawd-for-codex@clawd-pets
```

**曾固定到旧标签**　普通更新会保留原标签。若希望改为固定使用 v2.3.0，核对来源后重新添加该市场。

```sh
codex plugin marketplace remove clawd-pets
codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex --ref v2.3.0
codex plugin add busy-clawd-for-codex@clawd-pets
```

**本地 ZIP 市场**　保留原市场的根目录，用新版 ZIP 中完整的 `plugins/busy-clawd-for-codex` 文件夹更新原位置，再运行 `codex plugin add busy-clawd-for-codex@clawd-pets`。

Windows 插件用户需在新安装的 `runtime/windows` 目录运行 `npm run setup`。检查新增或标为 `modified` 的 Hooks，审核后打开新本地对话。Mac 用户若收到定位权限提示，请按下方说明确认新版本的权限。

## 使用

Windows 支持传统 Codex.exe 和 OpenAI.Codex 包内的 ChatGPT.exe。使用市场插件时，在已安装插件的 `runtime/windows` 文件夹执行一次 `npm run setup`。更新到新的插件目录后需重新安装该目录的依赖。没有浮窗依赖时，插件仍使用本地浏览器视图。

在 ChatGPT Desktop 的「设置 → Hooks」或 Codex CLI 的 `/hooks` 里查看 `busy-clawd-for-codex@clawd-pets` 的四条异步钩子。信任 `SessionStart` 和 `UserPromptSubmit` 后，本地新会话或下一次提交消息会启动浮窗。已有实例时会复用它。想看完整的折纸过程，请同时审核 `PreCompact` 和 `PostCompact`。

桌宠沿输入框上沿排列。主 Clawd 默认靠右，多个主角从两端向内排列。Persistent 的计时框出现时，小助手会利用它两侧的空位，框中央仍可点按。已完成的对话向上滚动时，如果右侧能放下所有桌宠，「回到底部」箭头出现和消失都不会让桌宠换边。问答卡展开时，桌宠升到卡片上方。点按 Clawd 或小助手可以挥手，右键打开菜单。Mac 也可点按菜单栏图标，Windows 可右键系统托盘图标。

**Windows 实时贴靠** 默认开启。右键查看「输入框上沿」的状态。选择大小只会改变桌宠的绘制倍率，脚底仍沿着输入框排列。窗口跨屏或显示缩放改变后会重新测量。倍率和布局选项保存在 `%APPDATA%\Busy Clawd for Codex\desktop.json`。如果长期显示「未找到输入框」，请确认正在前台打开本地对话。系统无法提供控件边界时可选择下方的估算布局。

**首次使用实时定位**时，macOS 27.3 及以上可在桌宠菜单中选择「仅请求 ChatGPT 定位权限…」。在 System Settings → Privacy & Security → System & App Protection Override 中，为 Busy Clawd for Codex 选择 ChatGPT。可用「在访达中显示 Busy Clawd for Codex」找到当前运行的应用。旧系统可在「授权辅助功能…」后前往系统设置的「隐私与安全性 → 辅助功能」。授权由你手动完成，无需录屏权限。更新后若系统要求确认，请选择当前版本的 Busy Clawd for Codex.app。

- **设置 → 衣柜 → 角色** 可以在 Clawd、经典蓝云和晚霞橙云之间切换。Clawd 有 59 顶帽子、55 套服装、38 件配饰和 23 套团队装扮。主角单独换装，小助手共用五套可编辑的装扮。轮换时，装扮跟着助手走。
- **设置 → 动作 → 小助手上限** Mac 和 Windows 浮窗默认「按可用宽度自动安排」。也可以隐藏助手或为每组指定 1–5 位的上限。旧版「隐藏」及 1–4 位的设置会保留，旧版的默认值 5 会转为自动。手动重选 5 后会记住这个上限。
- **工位轮换** 小助手先坐在主角身边，再向计时框另一侧扩展。以宽 737 点、中央留空 180 点、倍率 1.5× 为例，右侧能坐下一位工作中的主角和 2 只助手，左侧再坐 4 只。10 只助手同时工作时，主角屏幕显示 `+4`。每组每 6 秒只换一个工位，排队期间确认的交稿或失败会优先展示一次。没有独立工位时，每位主角的显示器轮播自己的助手，腾出空间后再回到桌边。
- **原生计划模式** 主角和助手各自根据本轮的模式记录画蓝图。调用工具时先做相应动作，继续构思时接着画。只有正式完成的方案才会卷图递交。单独使用 `@Plan` 技能、更新任务清单或中断计划都不会触发递图。绘图和递图分别跟随「进度便签」与「装订报告」的开关。
- **每个并行对话一只主 Clawd** 默认开启，可在右键菜单或「设置 → 动作」切换。每个正在工作的本地对话对应一只主角，分别展示各自的动作和小助手。同一对话继续追问会沿用原来的主角。已完成但未读的对话保留一只带红点的主角，读掉该对话后才撤下。所有工作结束且全部已读后保留一只待机。关闭开关后回到单一会话模式。
- **Persistent 莫比乌斯光环** 默认开启。主角和助手各自判断本轮是否为 Persistent。工作时光环是淡紫色，定时打盹时变成银灰色。主角的思考气泡悬在环上方，未读时光环与红点一起保留。选择静止，或跟随系统并启用「减少动态效果」时，光环会保持静止。可以在「设置 → 动作」取消勾选「为 Persistent 主角和小助手显示莫比乌斯光环」。
- **命令结果** 前台命令或一批后台命令失败时，红叉会旋转着飞出屏幕。30 秒内连续失败或同一条命令再次失败时，Clawd 会举起 Esc 键反弹。相同目录下的同一条命令在本轮重试成功，Clawd 会跳起来庆祝。取消和拒绝执行不会触发红叉。
- **桌边动作** 在「设置 → 动作 → Clawd 的桌边动作」中逐项开关。MCP 工具优先使用对应的专属动作。其他 MCP 调用会触发「MCP 接线员」，最多同时点亮四路。Windows 浮窗重新出现时，仍在等结果的接线会恢复，隐藏期间结束的调用会留在后台。
- **压缩上下文** 自动和手动压缩都能触发折纸机。压缩期间循环折叠纸带，收到完成信号才给摘要打勾。若客户端只记录结束事件，或用 Windows 双击版且未安装钩子，则按本地记录补播一次。中断和新一轮工作会结束当前动作。
- **定时打盹** 当 Persistent 对话调用至少 5 秒的 `clock.sleep`，对应的主角会闭眼呼吸，旁边飘出「Z」。轻点它会醒来挥手，再继续打盹。新消息、等待返回或中断都会结束打盹。点击桌宠不影响对话的实际计时。
- **锁定当前会话** 优先于并行显示，锁定期间只显示此刻选中的一组。默认优先选择最近提交了消息且仍在工作的会话。仅切换聊天标签不会产生提交事件。取消锁定后恢复原来的显示模式。
- **大小** 可选 1×、1.5×、2×、3× 或 4×。无中央控件时可用整条输入框上沿。Clawd 优先保留主角的倍率，多余助手排队轮换。主角本身也放不下时才统一缩小，空间恢复后回到选定倍率。
- **实时跟随输入框** 优先跟踪整个输入框，包含编辑区、附件和底栏。菜单显示「实时贴靠」表示当前有实测边界。输入法或页面重排导致暂时失去控件时，菜单显示「保持上次实测位置」。输入框边界恢复后自动跟上。切换桌面时先收起浮窗，清除旧控件引用。Mac 获得授权后重新定位期间，暂按双排高度估算，并核对底栏上方的编辑区。手动估算仍使用菜单里的布局偏好。
- **等待授权** 在 Mac 上表示系统尚未允许读取控件边界。首次定位时若没有可用边界，菜单显示「未找到输入框」。这两种情况和手动关闭实时跟随时均采用窗口估算。此时可用「估算布局 · 右侧分栏」近似对半分栏，或用「估算布局 · 双排输入框」适配展开状态。非标准分栏、缩放、多行文本或不同高度的卡片仍可能偏移。
- **显示范围** 限于当前空间里位于前台的 Codex 窗口。切走、切换桌面或最小化时会收起，并保留菜单栏或系统托盘入口。
- **退出 Busy Clawd for Codex** 后，当前会话的后续消息不会重新启动它。插件在下次新建会话时恢复。Windows 双击版可再次双击启动。想要长期停用，可禁用两条启动钩子并退出浮窗。

### 外援和后台任务

打开 **设置 → 动作 → 显示外援小桌和任务交接动作**。外援默认开启，最先入座的外援穿小助手 1 的衣服。窄窗口先缩小桌，再和小助手轮换，连一个工位都摆不下时会在主角的显示器内轮播。设为「隐藏小助手」会一起隐藏外援。打开离线工作台的「外援」分类可逐帧查看 6 个场景。

只有 Codex 调起且本地日志记录到的命令才会出现。[支持的入口](README.md#visitors)中，DSH 支持 `dsh headless` 和 `dsh --profile headless`，可带 `--json`、`--session-id` 或从标准输入读取。仅在能看到中间事件时展示具体进度。单独打开另一个终端运行 DSH 不会接入。普通后台命令在对话结束后仍有明确的运行句柄时，主角会在终端旁打盹。对话继续、任务退出或超时后恢复。

## 数据范围

外援识别只解析现有 Codex 日志中的直接命令、运行句柄、Antigravity 任务状态和可选的 DSH、Codex 结构化事件。显式线程编号与本地 CLI 会话类型均匹配时，会把该会话的动作合并到外援小桌。插件不扫描其他工具的会话目录，不查询系统进程列表。浮窗只收到外援类别、临时动画编号和动作状态。

浮窗按约 350 毫秒的间隔检查新事件。并行模式下，已在工作的主角结束、中断或报错时会短暂停留约 4 秒。用量受限的动画较长，会为它保留最多约 12 秒。未读回执单独决定红点和后续驻留时间。连续操作时，下一项工作可能会打断前一个动作。

MCP 动作使用本地日志中的工具类别、调用标识、时间和结构化结果。已有专属动作的工具优先使用对应动作。浮窗收到的接线信号只含临时序号、状态和数量，不含 MCP 工具参数或返回正文。

插件通过客户端记录的通知类型识别子代理来信。后台命令的进程编号仅用于在内存中配对启动和结束事件，多个命令共用一个小终端。插件不会把进程编号、命令输出或来信内容传给浮窗。

两条启动钩子直接丢弃输入。压缩钩子依据事件名、触发方式、会话与轮次编号，在插件数据目录创建一次性空文件。文件名只含会话与轮次编号的组合摘要、阶段和时间。桌宠下次轮询时会删除该文件。命令重试只在本轮内存中比较命令和目录的摘要，不向浮窗传递命令、目录或摘要。

插件读取本机 `$CODEX_HOME/sessions` 下最近的 JSONL，其中可能包含对话、源码和命令输出。Mac 通过本机一次性 Unix 套接字、Windows 通过父子进程管道向浮窗发送动作类别、临时编号和绘制所需的状态，包括是否有待答问题。会话锁定只保留在进程内。服饰和布局偏好保存在本机。macOS 原生宿主无法启动时不会自动弹出其他窗口。

并行显示时，两种浮窗都以只读方式查询本机 `$CODEX_HOME/state_5.sqlite` 的 `thread_read_receipts` 和 `threads`，只用对话与轮次编号、未读状态、会话类型、归档状态和更新时间。插件不会替你标记已读。插件数据目录中的空文件 `parallel-since` 以修改时间记录首次启用时间，供重启后恢复未读状态，不导入此前积累的历史提醒。若旧版客户端或 Node 环境不提供回执，只显示可从会话日志确认的活动。运行中暂时读不到数据库时保留上次可用的未读状态。

光环优先使用本轮 `turn_context.effort`。如果近期日志没有记录本轮模式，浮窗会按对话编号只读查询 `threads.reasoning_effort`。只向绘制层传递是否为 Persistent，无法确定时不显示光环。

定位仅针对前台 Codex 窗口。Mac 使用辅助功能接口，Windows 使用 UI Automation 查询编辑区及相邻控件的类型、层级、可见性和边界。定位代码不读取输入值、选区或窗口标题，不截图，不模拟按键或点击。辅助功能权限由用户在系统设置中管理。插件状态文件 `crew.json` 仅报告进程、动作、显示和定位状态、主角与助手数量、光环数量、打盹数量、未读数量，不写入会话编号、消息内容或控件坐标。

普通工具调用或命令未结束时，桌面插件最多保留 30 分钟静默状态。Persistent 的 `clock.sleep` 按调用时间和 `duration_ms` 计算等待期限，最长 12 小时。重启时，桌面插件会在最近 12 小时内最多 48 份近期日志中检查等待状态，较旧日志只检查末尾 64 KiB 与必要的会话头。缺少模式、计时或结束记录时，桌宠的判断可能和客户端有出入。普通助手仍在静默两分钟后退出。云端会话、没有本地日志的工作、已离开 Codex 的远程作业不能可靠追踪。浮窗独立于内置 Pets，不会切换原生宠物。

## 从本地源码更新

Windows 开发时在仓库根目录运行 `npm ci` 和 `npm run setup:windows`。修改代码后执行 `npm run build`、`npm run check`、`npm test` 和 `node scripts/windows-check.mjs`。更新依赖前请先退出正在使用该目录的浮窗。

Mac 开发时在本仓库根目录运行以下命令。首次可从配置本地市场开始，已配置时跳过该行。修改代码后同步递增清单与 npm 包版本，以便区分已安装的缓存版本。

```sh
npm ci --ignore-scripts
npm run build
sh scripts/build-mac.sh
npm run check
npm test
node scripts/plugin-check.mjs
codex plugin marketplace add "$PWD"
codex plugin add busy-clawd-for-codex@clawd-pets
```

即使启动命令与目录不变，更新绘制代码后客户端也可能把钩子标为 `modified`。请按提示重新审核。卸载时先退出悬浮窗，再运行 `codex plugin remove busy-clawd-for-codex@clawd-pets`。需要同时移除本地市场时再运行 `codex plugin marketplace remove clawd-pets`。上述命令保留本地开发仓库。
