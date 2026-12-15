Session Diff lets you inspect code changes made during the active agent session or a single turn in a workspace tab, isolated from unrelated edits elsewhere in the repository.

After a turn edits or writes files, an optional clickable summary row appears in the chat timeline. Selecting any file opens the Session Diff workspace tab on that turn and file. You can also open the panel from the composer pill, the Command Center, or the `/diff` slash command, switch between Last turn and Full session views, browse earlier turns, copy unified diffs, and switch between per-edit hunks and net diffs when full-file edit chains are available.

On narrow panes, expand or collapse each file to read its diff directly beneath the file header. Use **Hide tests** in the toolbar to filter Go and Node test files from the panel.

Settings under **Settings → Plugins → Session Diff** control whether per-turn file cards are appended to timelines, whether the panel opens to the last turn or full session by default, and whether long diff lines wrap.

Limit: changes are reconstructed from `edit` and `write` tool calls in the agent's canonical timeline, so modifications performed indirectly by shell commands are not included.
