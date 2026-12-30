# Busy Codex 桌面版

本地分支 `desktop-live` 基于 [RishiGitH/busy-codex](https://github.com/RishiGitH/busy-codex/tree/08566a3b12ee3c02e2a2d64c59982eae51b27b0a)。macOS 浮窗默认使用 [busy-clawd](vendor/busy-clawd/README.md) 的橙色 Clawd。动作由本地 Codex 的任务状态驱动。网页预览、终端和独立安装的原生 Pets 继续使用原来的小云。

## 使用

首次安装后，在 ChatGPT Desktop 的「设置 → Hooks」或 Codex CLI 的 `/hooks` 中查看 `busy-codex@busy-pets` 的两条命令。确认信任后，新的本地会话或下一次提交消息会启动浮窗。启动器丢弃钩子输入，在本机读取近期会话记录。若已有实例，启动器会复用它。

桌宠固定在对话框右上角，脚底贴住输入框上沿。问答卡展开时，桌宠升到卡片右上方。Persistent、Plan、Goal 等模式留在原生底栏。点按 Clawd 或小助手可以挥手，右键或点按 macOS 菜单栏的终端图标打开菜单。

**首次使用实时定位**时，macOS 27.3 及以上可在桌宠菜单中选择「仅请求 ChatGPT 定位权限…」。在 System Settings → Privacy & Security → System & App Protection Override 中，为 Busy Codex 选择 ChatGPT。可用「在访达中显示 Busy Codex」找到当前运行的应用。旧系统可在「授权辅助功能…」后前往系统设置的「隐私与安全性 → 辅助功能」。授权由你手动完成，无需录屏权限。更新后若系统要求确认，请选择当前版本的 Busy Codex.app。

- **设置 → 衣柜 → 角色** 可以在 Clawd、经典蓝云和晚霞橙云之间切换。Clawd 有 59 顶帽子、55 套服装、38 件配饰和 23 套团队装扮。可分别装扮主角与五位小助手。**动作** 里可以调节助手数量。
- **锁定当前会话** 会锁定此刻宠物正在展示的会话，直到取消或退出。默认优先跟随最近提交了消息且仍在工作的会话。仅切换聊天标签不会产生提交事件。
- **实时跟随输入框** 优先跟踪整个输入框，包含编辑区、附件和底栏。菜单显示「实时贴靠」表示当前有实测边界。输入法或页面重排导致暂时失去控件时，菜单显示「保持上次实测位置」。输入框边界恢复后自动跟上。切换前台窗口或桌面时会清除旧窗口的测量结果。
- **等待授权** 表示系统尚未允许读取控件边界。首次定位时若没有可用边界，菜单显示「未找到输入框」。这两种情况和手动关闭实时跟随时均采用窗口估算。此时可用「估算布局 · 右侧分栏」近似对半分栏，或用「估算布局 · 双排输入框」适配展开状态。非标准分栏、缩放、多行文本或不同高度的卡片仍可能偏移。
- **显示范围** 限于当前空间里位于前台的 Codex 窗口。切走、切换桌面或最小化时会收起，并保留菜单栏入口。小窗口或多人协作时会自动缩小，给中间的进度指示留出空间。
- **退出 Busy Codex** 后，当前会话的后续消息不会重新启动它。下次新建会话时恢复。想要长期停用，可禁用两条钩子并退出浮窗。

## 数据范围

两个钩子分别为 `SessionStart` 和 `UserPromptSubmit`。插件读取本机 `$CODEX_HOME/sessions` 下最近的 JSONL，其中可能包含对话、源码和命令输出。通过本机一次性 Unix 套接字向浮窗发送动作类别、临时编号和绘制所需的状态，包括是否有待答问题。会话锁定只保留在进程内。服饰和布局偏好保存在本机。macOS 原生宿主无法启动时不会自动弹出其他窗口。

定位仅对前台 `com.openai.codex` 使用辅助功能接口，查询焦点所在控件、控件类型、父级关系、位置和大小。定位代码不读取输入值、选区或窗口标题，不截图，不模拟按键或点击。辅助功能权限由用户在系统设置中管理。插件的状态文件仅增加 `placement`，可取 `hidden`、`permission`、`estimated`、`measured`、`holding` 或 `settings`，不写入控件坐标。

有未结束的工具调用或命令时，桌面插件最多保留 30 分钟静默状态。普通助手仍在静默两分钟后退出。云端会话、没有本地日志的工作、已离开 Codex 的远程作业不能可靠追踪。浮窗独立于内置 Pets，不会切换原生宠物。

## 从本地源码更新

在本仓库根目录运行以下命令。首次可从配置本地市场开始，已配置时跳过该行。修改代码后同步递增清单与 npm 包版本，以便区分已安装的缓存版本。

```sh
npm ci --ignore-scripts
npm run build
sh scripts/build-mac.sh
npm run check
npm test
node scripts/plugin-check.mjs
codex plugin marketplace add "$PWD"
codex plugin add busy-codex@busy-pets
```

即使启动命令与目录不变，更新绘制代码后客户端也可能把钩子标为 `modified`。请按提示重新审核。卸载时先退出悬浮窗，再运行 `codex plugin remove busy-codex@busy-pets`。需要同时移除本地市场时再运行 `codex plugin marketplace remove busy-pets`。上述命令保留本地开发仓库。
