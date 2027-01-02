<p align="center">
  <img src="docs/looks.gif" width="100%" alt="Busy Clawd for Codex · 戴着莫比乌斯光环的 Clawd 在键盘上敲代码，四只小助手分坐两边">
</p>

<p align="center">
  <a href="https://github.com/KaguraSayuki/busy-clawd-for-codex/actions/workflows/ci.yml"><img src="https://github.com/KaguraSayuki/busy-clawd-for-codex/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a><br>
  <strong>每个对话一只小螃蟹。忙完了，就带着红点等你回来。</strong>
</p>

<p align="center">
  <a href="https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/latest">下载正式版</a> · <a href="#install">安装桌面版</a> · <a href="#desk">26 种桌边动作</a> · <a href="#classic">常规动作</a> · <a href="#pets">下载独立宠物</a> · <a href="DESKTOP.zh-CN.md">中文设置指南</a> · <a href="ADVANCED.md">English guide</a>
</p>

装上 **Busy Clawd for Codex**，Clawd 就会坐在 Mac 或 Windows 的 Codex 输入框上沿。一个对话在读代码，另一个在跑测试，两只 Clawd 就各忙各的。叫来子代理时，小助手也会搬着电脑加入。等你读完所有回复，桌边就留下一只待机的 Clawd。

![Clawd 从思考到执行命令、改代码、协同和完成的桌面浮窗演示](docs/response.gif)

**想换个角色？** 右键点桌宠，打开 **设置 → 衣柜 → 角色**，可以在 **Clawd、经典蓝云、晚霞橙云** 之间随时切换。主角和小助手还能分别换装。[看看衣柜](docs/wardrobe.png)

## v2.3.0 · 外援来帮忙

让 Codex 把一件事交给 DSH、Claude Code 或其他外部 AI 时，Clawd 身边会多一张小桌。主角查进度时会探头偷看，外援顺利交回任务后，两只小螃蟹会贴贴。[看六个新场景和支持的命令](#visitors)

### 小助手跟着主角坐

小助手先在主角身边落座，坐满了才去计时框另一边。下面这组有 10 只助手、6 个工位。显示器上的 `+4` 表示还有 4 只在排队。每组每 6 秒换一位，等候期间交稿或失败的助手下一轮优先出场。

![模拟一组助手在窄输入框上排队，等候中的助手交稿后在下一轮优先入座](docs/actions/crew-replay.gif)

[对照三种队形](docs/actions/crew-layout.png) · [看小助手的 25 种动作](docs/actions/helper-actions.gif) · [看原生计划模式下画蓝图、用工具和递交方案](docs/actions/plan-and-tools.gif)

<a name="actions"></a>
## 看懂 Clawd 的动作

<a name="desk"></a>
### 26 种桌边动作

在 Mac 或 Windows 上右键点 Clawd，打开 **设置 → 动作 → Clawd 的桌边动作**，就能逐项开关。切换任务时，小螃蟹会放下手里的道具再接下一件。想仔细看，解压[桌面版 ZIP](https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/latest/download/busy-clawd-for-codex-desktop.zip)，直接打开 `clawd-workbench.html`，可以慢放、逐帧看和切换光环。

<table>
<tr>
<td align="center" width="50%"><img src="docs/actions/desk-mcp.gif" alt="Clawd 接线、亮绿勾、躲开弹出的插头" width="100%"><br><b>MCP 接线员</b><br>调用通用 MCP 工具时插上数据线。成功时绿光传回，失败时插头弹出。</td>
<td align="center" width="50%"><img src="docs/actions/desk-cursor.gif" alt="Clawd 按住鼠标，两枚指针拉扯一个文件夹" width="100%"><br><b>鼠标拔河</b><br>操作桌面或浏览器时，两枚指针抢起了文件夹。Clawd 蹬住脚把它夺回来。</td>
</tr>
</table>

MCP 工具有专属动作时，Clawd 会优先翻书、举放大镜或玩鼠标拔河。其他调用会点亮集线器，最多同时显示四路。图中依次演示接线、并行、成功和另一次失败。只收到结束记录时直接演示结果，取消、超时或结果不明都不会亮绿勾。

#### 读取、查找与编辑

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/desk-book.gif" alt="翻书速读" width="100%"><br><b>翻书速读</b><br>读取文件时，小短手翻得飞快。</td>
<td align="center" width="33%"><img src="docs/actions/desk-lens.gif" alt="大侦探" width="100%"><br><b>大侦探</b><br>搜索本地内容时，放大镜扫过代码，也放大了自己的一只眼睛。</td>
<td align="center" width="33%"><img src="docs/actions/desk-drawer.gif" alt="文件柜" width="100%"><br><b>文件柜</b><br>列出目录时，彩色文件夹从抽屉里弹出来。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/desk-photo.gif" alt="鉴赏家" width="100%"><br><b>鉴赏家</b><br>查看图片时，Clawd 发现照片拿倒了，赶紧转正。</td>
<td align="center"><img src="docs/actions/desk-globe.gif" alt="拨动地球" width="100%"><br><b>拨动地球</b><br>搜索或浏览网页时，用小短手拨动地球仪。</td>
<td align="center"><img src="docs/actions/desk-tailor.gif" alt="代码裁缝" width="100%"><br><b>代码裁缝</b><br>编辑文件时，剪下旧代码，把新行接上去。</td>
</tr>
</table>

#### 回复、命令与上下文

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/desk-bell.gif" alt="等你拍板" width="100%"><br><b>等你拍板</b><br>需要你选择或补充信息时，Clawd 按铃等你。</td>
<td align="center" width="33%"><img src="docs/actions/desk-note.gif" alt="进度便签" width="100%"><br><b>进度便签</b><br>中途汇报进度时，递出一张小便签。</td>
<td align="center" width="33%"><img src="docs/actions/desk-bind.gif" alt="装订报告" width="100%"><br><b>装订报告</b><br>给出最终答复时，拍齐纸页，装订好再递给你。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/desk-toaster.gif" alt="终端烤面包机" width="100%"><br><b>终端烤面包机</b><br>后台命令开始时放入卡片。整批成功后，带勾的吐司才弹出来。</td>
<td align="center"><img src="docs/actions/desk-repair.gif" alt="网络维修工" width="100%"><br><b>网络维修工</b><br>回复流出错后尝试重新接线。收到新输出才亮绿灯。</td>
<td align="center"><img src="docs/actions/desk-stack.gif" alt="上下文纸堆" width="100%"><br><b>上下文纸堆</b><br>上下文估算占用达到 50%、75%、90% 时，纸越摞越高。开始压缩时才折纸。</td>
</tr>
</table>

#### 与小助手协作

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/desk-deal.gif" alt="分发任务" width="100%"><br><b>分发任务</b><br>多位助手接连加入，任务卡飞向各自的座位。</td>
<td align="center" width="33%"><img src="docs/actions/desk-handin.gif" alt="交作业" width="100%"><br><b>交作业</b><br>收到助手完成任务的通知，小助手跑来投递报告。</td>
<td align="center" width="33%"><img src="docs/actions/desk-nest.gif" alt="套娃办公" width="100%"><br><b>套娃办公</b><br>助手也派出助手时，更小的螃蟹爬上屏幕。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/desk-inbox.gif" alt="收件箱爆满" width="100%"><br><b>收件箱爆满</b><br>接连收到多封助手来信，最后一封贴在了脸上。</td>
<td align="center"><img src="docs/actions/desk-watch.gif" alt="等小助手" width="100%"><br><b>等小助手</b><br>主角调用等待助手的工具时，低头看看表。</td>
<td align="center"><img src="docs/actions/desk-fire.gif" alt="救火队长" width="100%"><br><b>救火队长</b><br>助手执行失败，小电脑冒烟，Clawd 提着灭火器赶来。</td>
</tr>
</table>

#### Persistent 与已读提醒

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/desk-run.gif" alt="莫比乌斯跑步机" width="100%"><br><b>莫比乌斯跑步机</b><br>Persistent 长时间思考时，Clawd 踩着紫环原地跑。</td>
<td align="center" width="33%"><img src="docs/actions/desk-fan.gif" alt="永动机过热" width="100%"><br><b>永动机过热</b><br>Persistent 忙久了，Clawd 打开小风扇。这个彩蛋与设备温度无关。</td>
<td align="center" width="33%"><img src="docs/actions/desk-pillow.gif" alt="以环为枕" width="100%"><br><b>以环为枕</b><br>Persistent 定时打盹时，灰色光环降下来当枕头。</td>
</tr>
<tr>
<td align="center"><img src="docs/actions/desk-sand.gif" alt="时间过得好慢" width="100%"><br><b>时间过得好慢</b><br>定时等待至少一分钟时出现沙漏。它只显示等待时间，图中已加速。</td>
<td align="center"><img src="docs/actions/desk-alarm.gif" alt="起床困难户" width="100%"><br><b>起床困难户</b><br>定时等待结束，Clawd 摸索着关闹钟，最后一个 Z 落到键盘上。</td>
<td align="center"><img src="docs/actions/desk-candy.gif" alt="摘红点" width="100%"><br><b>摘红点</b><br>并行模式收到本轮已读回执后，Clawd 把红点当糖吃掉。</td>
</tr>
</table>

跑步机和枕头需要开启 Persistent 光环。归档对话或暂时读不到回执时，Clawd 不会吃掉红点。上面这 26 种动作由本地会话事件触发，[独立 Pets](#pets) 有自己的一套动作。

[安装桌面版](#install) · [中文设置与排查](DESKTOP.zh-CN.md#使用) · [English gallery](ADVANCED.md#desk)

<a name="classic"></a>
<a name="visitors"></a>
### 外援与后台任务

<table>
<tr>
<td align="center" width="33%"><img src="docs/actions/visit-dispatch.gif" alt="递委托单" width="100%"><br><b>递委托单</b><br>小螃蟹把委托单抛进收件盒，外援在小桌旁接单。</td>
<td align="center" width="33%"><img src="docs/actions/visit-nap.gif" alt="守着终端打盹" width="100%"><br><b>守着终端打盹</b><br>本轮结束，后台任务还在运行。小终端亮着，头顶只有 Zzz。</td>
<td align="center" width="33%"><img src="docs/actions/visit-peek.gif" alt="探头偷看" width="100%"><br><b>探头偷看</b><br>查询后台任务时凑近屏幕。被发现了？赶紧跳回来吹口哨。</td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/actions/visit-nuzzle.gif" alt="贴贴" width="100%"><br><b>贴贴</b><br>外援顺利交回结果，两只 Clawd 蹭蹭脸，一起跳起来。</td>
<td align="center" width="33%"><img src="docs/actions/visit-rescue.gif" alt="送急救箱" width="100%"><br><b>送急救箱</b><br>外援任务失败或超时，小螃蟹拎着急救箱赶来。</td>
<td align="center" width="33%"><img src="docs/actions/visit-depart.gif" alt="挥手离场" width="100%"><br><b>挥手离场</b><br>确认取消外援任务后，挥挥小短手，蹦跳着离开。</td>
</tr>
</table>

**试试 DSH**　在 Codex 本地对话里，已有的 DSH 委托可以继续用 `dsh headless …` 或 `dsh --profile headless …`。加上 `--json` 后，如果 Codex 记录了中途返回的事件，小桌会跟着切换思考、读写、运行命令和回复。蓝色标签代表 DSH。桌宠不会安装、启动 CLI，也不会给你的命令添加参数。

还能识别 `agy -p`、`claude -p`、`codex exec`、`codex review`、`codex resume`、`opencode run`、`grok -p`、`gemini -p`、`copilot -p` 和 `cursor-agent -p`。单写 `agent -p` 时用中性标记。Antigravity MCP 通过 `antigravity_start`、`antigravity_result`、`antigravity_cancel` 区分接单、查询和取消。普通 MCP 继续显示接线员。

小桌跟随发起委托的主角，正常大小是主桌的 5/8。外援和小助手共用工位、轮换和人数上限。可在 **设置 → 动作 → 显示外援小桌和任务交接动作** 里关闭。后台打盹依然有效。

只看得到结束记录时，可能直接出现交接动作。只有能归属到外援的零退出码或明确完成的 Antigravity 任务才触发贴贴。帮助、版本、管理命令和结果传给其他程序的管道不会触发。图鉴使用模拟任务。

探头、贴贴和命令解析借鉴了 [M1yahanya-Yu](https://github.com/M1yahanya-Yu) 在 [Busy Clawd for Antigravity #3](https://github.com/KaguraSayuki/busy-clawd-for-antigravity/pull/3) 中的实现，沿用原始 [MIT](plugins/busy-clawd-for-codex/ANTIGRAVITY-LICENSE.txt) 许可。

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

**桌面版 Clawd** 默认让小助手紧挨自己的主角。靠主角的一侧坐满后，才坐到计时框另一侧。两侧都满时，主角屏幕上的 `+N` 表示还有 N 只在排队。每组每 6 秒轮换一个工位，排队时已经交稿或失败的助手优先出场。如果主角占满了整行，各组就在自己的显示器里轮播。彩条反映工作时长，助手完成时填满，不能用来估算完成百分比。

每只助手按自己的本地记录表演，支持原有 26 种桌边动作中的 25 种。摘红点留给有已读回执的主角。只知道助手在执行命令时，它会敲键盘。主角和助手在原生计划模式下构思时画蓝图，调用工具时换道具，收到正式方案完成记录才卷图递交。详见[桌面设置](DESKTOP.zh-CN.md)。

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

[下载桌面版 ZIP](https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/latest/download/busy-clawd-for-codex-desktop.zip) · [更新已有安装](DESKTOP.zh-CN.md#upgrade) · [独立 Pets](#pets)

| 想怎么用 | 从这里开始 |
| --- | --- |
| 先看动作 | 解压桌面版 ZIP，直接打开 `clawd-workbench.html`。它使用模拟事件，不会读取会话。 |
| Windows 手动启动 | 安装 Node.js 22.12+ 和 npm，双击解压目录中的 `Busy Clawd for Codex.cmd`。 |
| Mac 或 Windows 自动启动 | 在下方选择 GitHub 市场或解压后的本地市场，安装插件并审核 Hooks。 |

### Windows 浮窗

安装 Node.js 22.12 或更高版本（含 npm），下载并完整解压[桌面版 ZIP](https://github.com/KaguraSayuki/busy-clawd-for-codex/releases/latest/download/busy-clawd-for-codex-desktop.zip)，也可以用 Git 克隆本仓库。双击根目录的 **[Busy Clawd for Codex.cmd](Busy%20Clawd%20for%20Codex.cmd)**。首次启动会通过 npm 和 Electron 官方下载源安装本地运行依赖，之后直接启动。无需手动编译、修改客户端或启用 Hooks。

- **从旧版更新**　从系统托盘退出旧桌宠。将新版 ZIP 完整解压到新目录，再双击其中的启动器。ChatGPT 可以保持打开。
- 回到 Codex 窗口即可看到 Clawd。支持旧版 Codex.exe 和新版 OpenAI.Codex 包中的 ChatGPT.exe。切到其他应用会自动隐藏。
- 默认开启 **实时跟随输入框**。右键桌宠或系统托盘图标，看到「输入框上沿 · 实时贴靠」即已测得输入框外框。可在同一菜单选择 **大小 1×、1.5×、2×、3× 或 4×**，重启后保留选择。单击托盘图标可打开设置与衣柜。
- 支持并行对话、小助手和 Persistent 光环。读取本机 Codex 会话记录，并在可用时只读查询已读回执。闲置 30 分钟且没有待处理对话时会自动退出，再次双击即可启动。
- 使用市场插件自动启动时，请在已安装插件的 `runtime/windows` 目录运行一次 `npm run setup`，再按下方步骤审核 Hooks。使用双击版可跳过此步。[定位原理和排查方法](DESKTOP.zh-CN.md#使用)

### 桌面插件与自动启动

想看并行对话、子代理和 Persistent 光环，就安装桌面插件。只想养一只 Clawd，可以直接去 [Pets](#pets) 下载独立版。

Mac 版包含 Apple Silicon 和 Intel 两种构建，使用临时签名，未经 Apple 公证。已安装 Codex CLI 后，从以下两种来源中选择一种。已有 `clawd-pets` 市场时请先按[更新说明](DESKTOP.zh-CN.md#upgrade)操作。

**从 GitHub 安装**　需要 Git。在终端执行以下命令。

```sh
codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex
codex plugin add busy-clawd-for-codex@clawd-pets
```

**从桌面版 ZIP 安装**　完整解压，保留隐藏的 `.agents` 目录。在包含 `plugins` 的解压目录中打开终端，运行以下命令。安装后请保留该目录，供本地市场使用。

```sh
codex plugin marketplace add .
codex plugin add busy-clawd-for-codex@clawd-pets
```

**首次启动**

1. Windows 用户先在已安装插件的 `runtime/windows` 目录运行 `npm run setup`。Mac 用户可跳过此步。打开 **设置 → Hooks**（Settings → Hooks），也可以在 CLI 中输入 `/hooks`。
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

以上命令用于跟随默认分支的市场。固定标签或使用本地 ZIP 的用户请参阅[对应更新步骤](DESKTOP.zh-CN.md#upgrade)。退出旧桌宠，检查标为 `modified` 或尚未信任的钩子，审核后再打开本地新对话。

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
