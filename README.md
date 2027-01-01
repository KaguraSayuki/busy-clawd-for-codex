<p align="center">
  <img src="docs/looks.gif" width="100%" alt="Busy Clawd for Codex · 戴着莫比乌斯光环的 Clawd 在键盘上敲代码，四只小助手分坐两边">
</p>

<p align="center">
  <strong>每个对话一只小螃蟹。忙完了，就带着红点等你回来。</strong>
</p>

<p align="center">
  <a href="https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/latest">下载正式版</a> · <a href="#install">安装桌面版</a> · <a href="#actions">动作图鉴</a> · <a href="#pets">下载独立宠物</a> · <a href="DESKTOP.zh-CN.md">中文设置指南</a> · <a href="ADVANCED.md">English guide</a>
</p>

装上 **Busy Clawd for Codex**，Clawd 就会坐在 Mac 或 Windows 的 Codex 输入框上沿。一个对话在读代码，另一个在跑测试，两只 Clawd 就各忙各的。叫来子代理时，小助手也会搬着电脑加入。等你读完所有回复，桌边就留下一只待机的 Clawd。

![Clawd 从思考到执行命令、改代码、协同和完成的桌面浮窗演示](docs/response.gif)

**想换个角色？** 右键点桌宠，打开 **设置 → 衣柜 → 角色**，可以在 **Clawd、经典蓝云、晚霞橙云** 之间随时切换。主角和小助手还能分别换装。[看看衣柜](docs/wardrobe.png)

<a name="actions"></a>
## 看懂 Clawd 的动作

### 从收到消息到写完回复

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/ponder.gif" alt="开始思考" width="100%"><br><b>开始思考</b><br>站着冒出气泡，正在琢磨新消息。</td>
<td align="center" width="33%"><img src="docs/command.gif" alt="运行命令" width="100%"><br><b>运行命令</b><br>跳上大键盘，终端开始滚动。</td>
<td align="center" width="33%"><img src="docs/read.gif" alt="读取与查找" width="100%"><br><b>读取与查找</b><br>高亮逐行移动，正在看文件或搜索结果。</td>
</tr>
<tr>
<td align="center"><img src="docs/edit.gif" alt="编辑文件" width="100%"><br><b>编辑文件</b><br>红行删去，绿行写入，正在改文件。</td>
<td align="center"><img src="docs/web.gif" alt="浏览网页" width="100%"><br><b>浏览网页</b><br>页面滚动，正在搜索或浏览网页。</td>
<td align="center"><img src="docs/actions/think.gif" alt="继续思考" width="100%"><br><b>继续思考</b><br>留在电脑前，结合刚才的结果继续想。</td>
</tr>
<tr>
<td align="center"><img src="docs/reply.gif" alt="撰写回复" width="100%"><br><b>撰写回复</b><br>纸上逐行出现文字，正在写进展或回答。</td>
<td align="center"><img src="docs/compact.gif" alt="压缩上下文" width="100%"><br><b>压缩上下文</b><br>拉下压杆，把长纸带折成摘要，完成时打勾。</td>
<td align="center"><img src="docs/done.gif" alt="本轮结束" width="100%"><br><b>本轮结束</b><br>跳起来庆祝。具体结果请看回复。</td>
</tr>
</table>

压缩开始时，Clawd 会一张张折纸，直到收到结束通知。只有完成记录的客户端会在结束时补播一次。想跟随整个过程，请启用 `PreCompact` 和 `PostCompact`。

<details>
<summary><b>Clawd 的桌边动作 · 26 种</b></summary>

这组动作已加入 `main` 分支的 Mac 和 Windows 浮窗。右键点桌宠，在 **设置 → 动作 → Clawd 的桌边动作** 里可以逐项开关。关掉某项后，Clawd 继续用原来的姿势工作。桌边动作沿用它的小短手，鼠标放在桌上，放大镜绕着手心转。

| 什么时候 | 小螃蟹在做什么 |
| --- | --- |
| 读文件、搜内容、列目录 | **翻书速读**、举起放大镜当**大侦探**、拉开**文件柜** |
| 看图片、浏览网页、操作桌面或浏览器 | **鉴赏家**把倒着的照片转正，**拨动地球**，按住鼠标来一场**鼠标拔河** |
| 改文件、发进度、给出最终答复 | **代码裁缝**裁去旧行、接上新行，递出**进度便签**，最后**装订报告** |
| 需要你选择、回复流重试 | **等你拍板**会按铃，**网络维修工**拔出接头吹一吹，收到新输出才亮绿灯 |
| 调用没有专属动作的 MCP 工具 | **MCP 接线员**插好数据线，等光点回传。并行调用时集线器会亮起多盏灯。成功时亮绿勾，失败时插头弹出来，Clawd 往后一躲 |
| 后台命令开始、整批成功 | **终端烤面包机**吞下命令卡，整批成功才弹出吐司 |
| 估算的上下文占用达到 50%、75%、90% | **上下文纸堆**逐级变高，收到压缩开始通知才转入折纸 |
| 多只助手加入、助手明确完成、助手再派助手 | **分发任务**、**交作业**、**套娃办公** |
| 接连收到多封来信、明确等待助手、助手执行失败 | **收件箱爆满**、看表**等小助手**、**救火队长**扑灭小电脑上的烟 |
| Persistent 长时间思考或工作 | **莫比乌斯跑步机**和**永动机过热**。吹风扇是彩蛋，与设备温度无关 |
| Persistent 定时等待、等待至少一分钟、到点唤醒 | **以环为枕**、**时间过得好慢**、**起床困难户**。沙漏只显示本次等待经过的时间 |
| 并行模式下收到同一轮回复的已读回执 | **摘红点**，像糖一样吃掉。归档或回执缺失不会触发 |

MCP 工具已有专属动作时，Clawd 会继续翻书、拿放大镜或玩鼠标拔河。只收到结束记录时，直接演示结果。取消、超时或没有明确结果时不会亮绿勾。集线器最多显示四路信号。

跑步机和枕头需要开启 Persistent 光环。客户端没有给出具体操作类型时，Clawd 沿用常规动作。想一次看完，可以在装好开发依赖后运行 `node scripts/workbench/build.mjs`，打开 `dist/clawd-workbench.html`。离线图鉴支持慢放、逐帧和切换光环，无需连接会话。

</details>

### 一条命令没跑通时

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/oops.gif" alt="命令失败" width="100%"><br><b>命令失败</b><br>红叉从屏幕旋转飞出，砸扁小螃蟹，再弹到键盘上。</td>
<td align="center" width="33%"><img src="docs/actions/shield.gif" alt="又失败了" width="100%"><br><b>又失败了</b><br>这次它举起 Esc 键，把红叉弹回屏幕。</td>
<td align="center" width="33%"><img src="docs/actions/fixed.gif" alt="重试成功" width="100%"><br><b>重试成功</b><br>屏幕亮起绿勾，Clawd 跳起来撒彩纸。</td>
</tr>
</table>

前台命令和后台小终端都能触发这组动作。连续失败，或同一条命令再次失败时，Clawd 会举起 Esc。重试成功要求同一轮、同一目录和相同的命令。取消或拒绝执行不会触发红叉。

### 并行对话与 Persistent

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/parallel.gif" alt="并行对话" width="100%"><br><b>并行对话</b><br>每个正在工作的本地对话各有一只主角。</td>
<td align="center" width="33%"><img src="docs/actions/halo.gif" alt="Persistent 模式" width="100%"><br><b>Persistent 模式</b><br>单色紫环悬在头顶，思考气泡浮在环上方。</td>
<td align="center" width="33%"><img src="docs/actions/timer.gif" alt="定时打盹" width="100%"><br><b>定时打盹</b><br>光环变灰，飘出 Z。计时结束就醒来。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/unread.gif" alt="有未读回复" width="100%"><br><b>有未读回复</b><br>读完对应对话后，红点随已读回执消失。</td>
<td align="center"><img src="docs/idle.gif" alt="空闲待机" width="100%"><br><b>空闲待机</b><br>暂时没活儿，偶尔会有蝴蝶来访。</td>
<td align="center"><img src="docs/sleep.gif" alt="犯困打盹" width="100%"><br><b>犯困打盹</b><br>闲久了闭眼休息，等新任务叫醒它。</td>
</tr>
</table>

在 Mac 和 Windows 浮窗里，本轮结束时，Clawd 可以一边庆祝一边带着未读红点。庆祝结束后，未读的 Clawd 会留下来，直到对应对话已读或归档。重启后恢复红点时不会重播庆祝。所有工作结束、回复读完后，桌边留一只 Clawd 待机。

开启光环时，Persistent 对话进入至少 5 秒的定时等待，光环就会变灰。新消息也能让它提前醒来。[查看三种光环状态的静态对照](docs/clawd-states.png)

<details>
<summary><b>小助手、消息和后台命令 · 9 种动作</b></summary>

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/team.gif" alt="子代理开工" width="100%"><br><b>子代理开工</b><br>小助手带着电脑入座，各忙各的。</td>
<td align="center" width="33%"><img src="docs/actions/nested.gif" alt="助手也有助手" width="100%"><br><b>助手也有助手</b><br>更小的一只趴在它上级的电脑上。</td>
<td align="center" width="33%"><img src="docs/actions/bars.gif" alt="任务多于座位" width="100%"><br><b>任务多于座位</b><br>主屏上的彩条也会显示没坐到桌边的助手。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/plane.gif" alt="传纸飞机" width="100%"><br><b>传纸飞机</b><br>主角给指定的小助手发消息。</td>
<td align="center"><img src="docs/actions/call.gif" alt="屏幕通话" width="100%"><br><b>屏幕通话</b><br>给助手发消息时，也可能用这套动作。</td>
<td align="center"><img src="docs/actions/letter.gif" alt="收到来信" width="100%"><br><b>收到来信</b><br>收到代理消息时，信封从屏幕里递出来。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/failed.gif" alt="助手执行失败" width="100%"><br><b>助手执行失败</b><br>小屏亮红叉、冒烟，助手合上电脑。</td>
<td align="center"><img src="docs/actions/stopped.gif" alt="助手被停止" width="100%"><br><b>助手被停止</b><br>屏幕熄灭，助手合上电脑离开。</td>
<td align="center"><img src="docs/actions/background.gif" alt="后台命令" width="100%"><br><b>后台命令</b><br>小终端亮起。绿勾表示成功，红叉表示失败。</td>
</tr>
</table>

每组最多展示五只小助手，计时框两边都能坐。彩条随助手工作时间增长，助手完成时填满，不能用来估算任务完成百分比。

信封要等客户端记录子代理来信才会出现。助手完成工作时，不一定会发来信件。命令转到后台并返回可追踪的进程编号后，Clawd 站起来时会在旁边打开小终端。同一批后台命令共用一台小终端，全部成功才打勾。

</details>

<details>
<summary><b>中断、重试和用量限制 · 6 种动作</b></summary>

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/pause.gif" alt="本轮被中断" width="100%"><br><b>本轮被中断</b><br>停下手里的动作，保留刚才的画面。</td>
<td align="center" width="33%"><img src="docs/actions/stuck.gif" alt="连接重试" width="100%"><br><b>连接重试</b><br>信号反复闪动，表示回复流遇到错误。</td>
<td align="center" width="33%"><img src="docs/actions/lost.gif" alt="连接或任务出错" width="100%"><br><b>连接或任务出错</b><br>信号暗下并留着红叉。具体原因看对话。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/slump.gif" alt="用量受限" width="100%"><br><b>用量受限</b><br>趴在键盘上睡着，屏幕上写满了 Z。</td>
<td align="center"><img src="docs/actions/nightcap.gif" alt="戴睡帽喝热饮" width="100%"><br><b>戴睡帽喝热饮</b><br>用量受限时，Clawd 也可能端起一杯可可。</td>
<td align="center"><img src="docs/actions/bar.gif" alt="和小助手歇一会儿" width="100%"><br><b>和小助手歇一会儿</b><br>在动作设置里可选的另一种用量受限动画。</td>
</tr>
</table>

后三种是同一类用量提示的不同动画。吧台场景默认关闭，可在 **设置 → 动作 → 用量耗尽** 中勾选「坐在吧台旁」。用量限制和恢复时间以客户端提示为准。

</details>

<details>
<summary><b>出场、互动和换装 · 3 种动作</b></summary>

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/arrival.gif" alt="出场" width="100%"><br><b>出场</b><br>桌宠启动时，可能从输入框下方爬上来。</td>
<td align="center" width="33%"><img src="docs/actions/click.gif" alt="挥手打招呼" width="100%"><br><b>挥手打招呼</b><br>点一下就会回应，定时等待仍会继续。</td>
<td align="center" width="33%"><img src="docs/crew.gif" alt="更换装扮" width="100%"><br><b>更换装扮</b><br>在衣柜选一套服饰，或按时间表自动换装。</td>
</tr>
</table>

</details>

动图用模拟事件和桌宠自己的绘制代码生成。实际动作由[本地会话事件](src/events.ts)、衣柜和动作设置决定。多个事件紧接着发生时，短动作可能被后续工作打断。右键菜单提供 **1×、1.5×、2×、3× 和 4×**，空间不足时自动缩小。切到其他应用时浮窗会收起。

<a name="install"></a>
## 安装桌面版

### Windows 浮窗

安装 Node.js 22.12 或更高版本（含 npm），下载并完整解压[桌面版 ZIP](https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/latest/download/busy-clawd-for-codex-desktop.zip)，也可以用 Git 克隆本仓库。双击根目录的 **[Busy Clawd for Codex.cmd](Busy%20Clawd%20for%20Codex.cmd)**。首次启动会通过 npm 和 Electron 官方下载源安装本地运行依赖，之后直接启动。无需手动编译、修改客户端或启用 Hooks。

- **体验新动作**　已发布的 v2.0.2 下载包不含这组桌边动作。请使用最新的 `main` 分支，先从托盘退出旧桌宠，再双击仓库里的启动器。无需重启 ChatGPT。
- 回到 Codex 窗口即可看到 Clawd。支持旧版 Codex.exe 和新版 OpenAI.Codex 包中的 ChatGPT.exe。切到其他应用会自动隐藏。
- 默认开启 **实时跟随输入框**。右键桌宠或系统托盘图标，看到「输入框上沿 · 实时贴靠」即已测得输入框外框。可在同一菜单选择 **大小 1×、1.5×、2×、3× 或 4×**，重启后保留选择。单击托盘图标可打开设置与衣柜。
- 支持并行对话、小助手和 Persistent 光环。读取本机 Codex 会话记录，并在可用时只读查询已读回执。闲置 30 分钟且没有待处理对话时会自动退出，再次双击即可启动。
- 使用市场插件自动启动时，请在已安装插件的 `runtime/windows` 目录运行一次 `npm run setup`，再按下方步骤审核 Hooks。使用双击版可跳过此步。[定位原理和排查方法](DESKTOP.zh-CN.md#使用)

### 桌面插件与自动启动

想看并行对话、子代理和 Persistent 光环，就安装桌面插件。只想养一只 Clawd，可以直接去 [Pets](#pets) 下载独立版。

准备好 Git 和 Codex CLI，在终端执行以下命令。Mac 版已包含 Apple Silicon 和 Intel 两种构建。

```sh
codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex
codex plugin add busy-clawd-for-codex@clawd-pets
```

1. 打开 **设置 → Hooks**（Settings → Hooks），也可以在 CLI 中输入 `/hooks`。
2. 在 Busy Clawd for Codex 下查看[四条异步钩子](plugins/busy-clawd-for-codex/hooks/hooks.json)。`SessionStart` 和 `UserPromptSubmit` 负责启动，`PreCompact` 和 `PostCompact` 通知桌宠开始和结束折纸。了解[本地数据的使用范围](DESKTOP.zh-CN.md#数据范围)后，选择你信任的钩子。
3. 回到本地 Codex 对话，发送一条消息。想试试小助手，可以让 Codex 派两个子代理分别读项目说明和测试目录。

插件读取近期本机会话日志。浮窗在并行模式下还会只读查询本机的已读回执。日志可能含有提示词、源码和命令输出，动画在本机处理。可选的辅助功能权限用于定位输入框。云端独有的会话可能无法显示。

<details>
<summary>已有 clawd-pets 市场，怎样更新？</summary>

先运行 `codex plugin marketplace list` 核对来源，确认指向 `KaguraSayuki/busy-clawd-for-codex` 后再更新。

```sh
codex plugin marketplace upgrade clawd-pets
codex plugin add busy-clawd-for-codex@clawd-pets
```

更新后请审核新增的钩子，以及标为 `modified` 的条目。[定位、权限和卸载说明](DESKTOP.zh-CN.md)

</details>

<details>
<summary>也可以让本地 Codex 帮忙安装</summary>

```text
Install the Busy Clawd for Codex live crew from KaguraSayuki/busy-clawd-for-codex using the Codex CLI.
Add or update the clawd-pets marketplace from that repository and install busy-clawd-for-codex@clawd-pets.
Leave my pets and hook approvals unchanged.
Show me where to review the four hooks.
```

</details>

图形化 Linux 和未安装浮窗依赖的 Windows 插件使用浏览器里的小云，需要 Node.js 20+。终端版也保留小云。[其他平台与开发说明](ADVANCED.md)

## Pets

<img align="right" width="144" src="docs/pet.gif" alt="Clawd 挥手、敲键盘、翻书和跳跃的原生宠物预览">

**[下载 Busy Clawd for Codex（ZIP）](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex.zip)**

独立宠物默认提供 Clawd，包含 9 组动作、57 帧。它可以单独使用，无需开启 Hooks，也不会读取会话日志。桌面浮窗和 Pets 可以分别选择角色。

解压后把 `busy-clawd-for-codex` 文件夹放进 `~/.codex/pets/`。在 **设置 → Pets** 刷新，选中 **Busy Clawd for Codex**，输入 `/pet` 显示。使用自定义目录时改放到 `$CODEX_HOME/pets/`，Windows 默认目录是 `%USERPROFILE%\.codex\pets\`。

已有插件时，也可以直接对 Codex 说「帮我用 Busy Clawd for Codex 安装 Clawd」。从源码安装时，在仓库根目录执行以下命令。

```sh
sh plugins/busy-clawd-for-codex/skills/busy-clawd-for-codex/scripts/install.sh
```

<details>
<summary><b>独立 Pets 的 9 组动作 · 共 57 帧</b></summary>

这些动图取自 Clawd 下载包。由客户端选择播放的动作，独立宠物不会读取对话内容。

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/pet-idle.gif" alt="待机" width="100%"><br><b>待机</b><br>眨眨眼，看看四周。</td>
<td align="center" width="33%"><img src="docs/actions/pet-right.gif" alt="向右跑" width="100%"><br><b>向右跑</b><br>身体前倾，迈步向右。</td>
<td align="center" width="33%"><img src="docs/actions/pet-left.gif" alt="向左跑" width="100%"><br><b>向左跑</b><br>转向左边，摆着手跑。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/pet-wave.gif" alt="挥手" width="100%"><br><b>挥手</b><br>眯起眼睛打个招呼。</td>
<td align="center"><img src="docs/actions/pet-jump.gif" alt="跳跃" width="100%"><br><b>跳跃</b><br>先蹲下，再举起双手跳起来。</td>
<td align="center"><img src="docs/actions/pet-blocked.gif" alt="受阻" width="100%"><br><b>受阻</b><br>闭起眼，左右摇晃。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/pet-waiting.gif" alt="等待" width="100%"><br><b>等待</b><br>抬头张望，等下一步。</td>
<td align="center"><img src="docs/actions/pet-work.gif" alt="工作" width="100%"><br><b>工作</b><br>打开小电脑，交替敲键盘。</td>
<td align="center"><img src="docs/actions/pet-review.gif" alt="检查" width="100%"><br><b>检查</b><br>捧着书，一页页翻看。</td>
</tr>
</table>

</details>

还可以下载七种小云，和 Clawd 一起保留，在 Pets 中切换。

[经典](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-classic.zip) · [嫩芽](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-sprout.zip) · [巫师](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-wizard.zip) · [皇冠](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-crown.zip) · [耳机](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-headphones.zip) · [圣诞](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-santa.zip) · [太空](https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/busy-clawd-for-codex-space.zip)

## 来源与许可

[KaguraSayuki](https://github.com/KaguraSayuki) 在 [RishiGitH / Busy Codex](https://github.com/RishiGitH/busy-codex) 的基础上继续开发并独立维护本项目。这个版本加入了 macOS 和 Windows 输入框贴靠、并行对话与未读提醒、Persistent 光环和定时打盹，并将 Clawd 带到独立 Pets。

小螃蟹 Clawd 由 [Sam McAllister](https://smca.io/) 创作。它在本项目中的像素造型、动作和衣柜来自 [samyin999 / Busy Clawd](https://github.com/samyin999/busy-clawd)。感谢 [azidancorp](https://github.com/azidancorp/busy-clawd) 的终端改进和 [sgvirtzman-ux](https://github.com/sgvirtzman-ux/busy-clawd) 的动作贡献。小云角色与原版安装页由 RishiGitH 提供。

本项目按 [MIT 许可证](LICENSE) 发布，保留[原始渲染器的许可](vendor/busy-clawd/LICENSE)和[来源记录](vendor/busy-clawd/README.md)。这是独立社区项目，与 OpenAI 和 Anthropic 无官方关联。
