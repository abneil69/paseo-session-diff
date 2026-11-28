# paseo-session-diff

A [Paseo](https://paseo.sh) plugin for inspecting code changes made during an agent session or a single turn in a dedicated workspace tab, isolated from unrelated modifications elsewhere in the repository.

## Features

- **Workspace Tab Diff Viewer**: Opens alongside your conversation in the center workspace area (responsive side-by-side layout on wide panes, clearly separated stacked layout on narrow panes).
- **Tree & List File Browser**: Switch between a compacted directory tree (with collapsible folders) and a flat file list.
- **Per-Turn & Full-Session Scopes**: Browse changes turn by turn or inspect aggregated changes across the entire session, with lossless **Net diff** and **Per edit** modes.
- **Auto-Synced Syntax Highlighting**: Highlights diff hunks using Paseo's own **Settings → Appearance → Syntax Theme** (`GitHub`, `Catppuccin`, `Dracula`, `Tokyo Night`, `One`, `Nord`, `Gruvbox`, `Solarized`) and automatically adapts to light/dark appearance.
- **Collapsible Per-Turn Chat Card**: Appends a compact, default-collapsed file summary card at the end of turns that modify files, with a configurable visible-row limit so large turns don't stretch the chat timeline.
- **Quick Entry Points**: Open via the composer `Diff` pill, `/diff [session|turn]`, Command Center (`⌘K` / `Ctrl+K`), or any per-turn file card.

## 一键让 AI 从源码安装

将下面这段提示词直接发送给你的 AI 助手（Paseo / Claude Code / Codex / Antigravity 等），即可自动从 GitHub 源码克隆并安装到本地 Paseo（不通过 Paseo 官方插件市场）：

```text
请帮我从源码安装 Paseo 插件 paseo-session-diff（不要使用 Paseo 官方插件市场 registry 安装）：

1. 仓库地址：https://github.com/abneil69/paseo-session-diff.git
2. 先检查本机 Paseo daemon 状态（`paseo daemon status --json`），查看 `<home>/config.json` 中的 `pluginsEnabled` 是否为 `true`；如果未开启，先向我确认并提示插件为非沙箱可信代码，经我同意后再开启并执行 `paseo reload --json`。
3. 将仓库克隆到本地目录（默认 `~/paseo-plugins/paseo-session-diff`，如目录已存在则拉取最新代码）。
4. 进入该目录安装依赖并运行检查：`npm install && npm run typecheck && npm test`。
5. 使用本地源码目录安装插件：`paseo plugin install /绝对路径/paseo-session-diff`（若已安装同名插件则执行 `paseo plugin reload paseo-session-diff`）。
6. 执行 `paseo plugin ls paseo-session-diff` 确认插件状态为 `running` 且无报错，然后告诉我安装结果。
```

## 手动从源码安装

### 方式一：本地源码目录安装（推荐，便于后续开发与更新）

```bash
git clone https://github.com/abneil69/paseo-session-diff.git ~/paseo-plugins/paseo-session-diff
cd ~/paseo-plugins/paseo-session-diff
npm install
npm run typecheck
npm test
paseo plugin install "$PWD"
paseo plugin ls paseo-session-diff
```

后续更新：

```bash
cd ~/paseo-plugins/paseo-session-diff
git pull
npm install
paseo plugin reload paseo-session-diff
```

### 方式二：直接通过 Git URL 源码安装

```bash
paseo plugin install git:https://github.com/abneil69/paseo-session-diff.git
paseo plugin ls paseo-session-diff
```

## Settings

Configure under **Settings → Plugins → Session Diff**:

- **Show per-turn file card**: Toggle clickable file summary cards in the chat timeline.
- **Collapse file card by default**: Keep cards collapsed until clicked (default: on).
- **Max visible rows when expanded**: Cap initial visible rows (`3` / `5` / `8` / `12` / `All`, default: `5`).
- **Default panel scope**: Open to `Last turn` or `Full session` by default.
- **Wrap long diff lines**: Wrap long lines instead of scrolling horizontally.

## Requirements

- Paseo `>=0.17.3`
- Node.js (for running typecheck and tests during local source installation)

## Limitations

Changes are reconstructed from `edit` and `write` tool calls recorded in the agent's canonical timeline; file modifications performed indirectly via shell commands are not included.
