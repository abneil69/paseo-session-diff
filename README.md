# paseo-session-diff

A [Paseo](https://paseo.sh) plugin for inspecting code changes made during an agent session or a single turn in a dedicated workspace tab, isolated from unrelated modifications elsewhere in the repository.

## Features

- **Workspace Tab Diff Viewer**: Opens alongside your conversation in the center workspace area (side-by-side layout on wide panes, independently collapsible diffs beneath each file header on narrow panes).
- **Tree & List File Browser**: On wide panes, switch between a compacted directory tree (with collapsible folders) and a flat file list.
- **Per-Turn & Full-Session Scopes**: Browse changes turn by turn or inspect aggregated changes across the entire session, with lossless **Net diff** and **Per edit** modes.
- **Hide Tests**: Toggle Go and Node test files using Git Review Filter's default rules. File counts and **Copy all** follow the visible files.
- **Auto-Synced Syntax Highlighting**: Highlights diff hunks using Paseo's own **Settings → Appearance → Syntax Theme** (`GitHub`, `Catppuccin`, `Dracula`, `Tokyo Night`, `One`, `Nord`, `Gruvbox`, `Solarized`) and automatically adapts to light/dark appearance.
- **Collapsible Per-Turn Chat Card**: Appends a compact, default-collapsed file summary card at the end of turns that modify files, with a configurable visible-row limit so large turns don't stretch the chat timeline.
- **Quick Entry Points**: Open via the composer `Diff` pill, `/diff [session|turn]`, Command Center (`⌘K` / `Ctrl+K`), or any per-turn file card.

## Install from Source with an AI Assistant

Copy the prompt below into your AI assistant (Paseo, Claude Code, Codex, Antigravity, or similar) to clone the GitHub repository and install the plugin in your local Paseo instance.

```text
Please install the Paseo plugin paseo-session-diff from source, without using the official Paseo plugin registry.

1. Use the repository at https://github.com/abneil69/paseo-session-diff.git.
2. Check the local Paseo daemon with `paseo daemon status --json` and verify that `pluginsEnabled` is `true` in `<home>/config.json`. If plugins are disabled, explain that plugins run as trusted code without a sandbox and ask for my approval before enabling them and running `paseo reload --json`.
3. Clone the repository into `~/paseo-plugins/paseo-session-diff` by default. If the checkout already exists, pull the latest changes.
4. From the checkout, install the dependencies and run the checks with `npm install && npm run typecheck && npm test`.
5. Install the plugin from the local checkout with `paseo plugin install /absolute/path/to/paseo-session-diff`. If the plugin is already installed, run `paseo plugin reload paseo-session-diff`.
6. Run `paseo plugin ls paseo-session-diff` to confirm that the plugin is `running` with no errors, then report the installation result.
```

## Install from Source Manually

### Option 1. Install from a Local Checkout (Recommended for Development and Updates)

```bash
git clone https://github.com/abneil69/paseo-session-diff.git ~/paseo-plugins/paseo-session-diff
cd ~/paseo-plugins/paseo-session-diff
npm install
npm run typecheck
npm test
paseo plugin install "$PWD"
paseo plugin ls paseo-session-diff
```

To update the local installation, run these commands.

```bash
cd ~/paseo-plugins/paseo-session-diff
git pull
npm install
paseo plugin reload paseo-session-diff
```

### Option 2. Install Directly from a Git URL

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
