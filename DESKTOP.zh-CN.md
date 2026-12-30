# Busy Codex 桌面版

本地分支 `desktop-live` 基于 [RishiGitH/busy-codex](https://github.com/RishiGitH/busy-codex/tree/08566a3b12ee3c02e2a2d64c59982eae51b27b0a)。保留上游的像素云、服饰和团队动画。macOS 版增加了中文界面、晚霞橙云配色、会话锁定和右侧栏避让。

## 使用

首次安装后，在 ChatGPT Desktop 的「设置 → Hooks」或 Codex CLI 的 `/hooks` 中查看 `busy-codex@busy-pets` 的两条命令。确认信任后，新的本地会话或下一次提交消息会启动浮窗。启动器丢弃钩子输入，在本机读取近期会话记录。若已有实例，启动器会复用它。

点按云或小助手可以挥手。拖动云调整相对位置，右键或点按 macOS 菜单栏的终端图标打开菜单。

- **设置 → 衣柜** 可以选择经典蓝云或晚霞橙云，也能分别装扮五位小助手。**动作** 里可以调节助手数量。
- **锁定当前会话** 会锁定此刻宠物正在展示的会话，直到取消或退出。默认优先跟随最近提交了消息且仍在工作的会话。仅切换聊天标签不会产生提交事件。
- **跟随 Codex 窗口** 根据前台窗口边界估算输入框位置。侧栏展开时可勾选 **为右侧栏留出空间**。输入框高度变化时，可拖动微调。
- **仅在 Codex 位于前台时显示** 会在切换应用时隐藏浮窗。菜单栏入口仍然可用。
- **退出 Busy Codex** 后，当前会话的后续消息不会重新启动它。下次新建会话时恢复。想要长期停用，可禁用两条钩子并退出浮窗。

## 数据范围

两个钩子分别为 `SessionStart` 和 `UserPromptSubmit`。插件读取本机 `$CODEX_HOME/sessions` 下最近的 JSONL，其中可能包含对话、源码和命令输出。只向浮窗发送动作类别、临时编号和绘制所需的状态。会话锁定只保留在进程内。服饰、位置和尺寸保存在本机。上游原生宿主无法启动时会尝试本机回环地址的浏览器视图。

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

更新后按客户端提示重新审核有变更的钩子。卸载时先退出悬浮窗，再运行 `codex plugin remove busy-codex@busy-pets`。需要同时移除本地市场时再运行 `codex plugin marketplace remove busy-pets`。上述命令保留本地开发仓库。
