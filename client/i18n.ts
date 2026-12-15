import { useMemo, useSyncExternalStore } from "react";

export type Language = "en" | "zh";
export type MessageVars = Record<string, string | number>;
type Message = string | ((vars: MessageVars) => string);

const en = {
  "panel.title": "Session Diff",
  "scope.lastTurn": "Last turn",
  "scope.session": "Session",
  "panel.fileCount": (v: MessageVars) => `${v.n} ${Number(v.n) === 1 ? "file" : "files"}`,
  "panel.turnIndex": "Turn {k}/{n}",
  "panel.editCount": (v: MessageVars) => `${v.n} ${Number(v.n) === 1 ? "edit" : "edits"}`,
  "panel.newBadge": "NEW",
  "panel.netDiff": "Net diff",
  "panel.perEdit": "Per edit",
  "panel.editHeading": "Edit #{i} · Turn {t}",
  "panel.writeHeading": "Write #{i} · Turn {t}",
  "panel.copy": "Copy diff",
  "panel.copyAll": "Copy all",
  "panel.copied": "Copied diff",
  "panel.copyFailed": "Couldn't copy diff",
  "panel.wrap": "Wrap",
  "panel.scroll": "Scroll",
  "panel.hideTestFiles": "Hide tests",
  "panel.showTestFiles": "Show tests",
  "panel.allFilesFiltered": "All changed files are hidden by the test filter.",
  "panel.refresh": "Refresh",
  "panel.loadOlder": "Load earlier turns",
  "panel.loadingOlder": "Loading earlier turns…",
  "panel.emptySessionTitle": "No edits in this session",
  "panel.emptySessionHint": "Files modified via edit or write tools in this conversation appear here.",
  "panel.emptyTurn": "No file edits in the selected turn.",
  "panel.selectFile": "Select a file to inspect its diff.",
  "panel.footerNote": "Only includes edit / write tool changes in this session.",
  "panel.errorLoad": "Couldn't load session timeline.",
  "panel.prevTurn": "Previous turn",
  "panel.nextTurn": "Next turn",
  "panel.viewTree": "Tree",
  "panel.viewList": "List",
  "card.openPanel": "Open in tab",
  "card.showMore": (v: MessageVars) => `Show ${v.n} more ${Number(v.n) === 1 ? "file" : "files"}`,
  "card.showFewer": (v: MessageVars) => `Show first ${v.n}`,
  "card.turnPromptFallback": "Last edited turn",
  "pill.title": "Open Session Diff",
  "pill.label": "Diff",
  "pill.labelWithCount": "Diff · {n}",
  "command.open": "Open Session Diff",
  "command.openSession": "Open Full Session Diff",
  "slash.description": "Inspect this session or last turn diff in a workspace tab",
  "settings.section.title": "Session Diff",
  "settings.section.turnCard": "Chat turn card",
  "settings.section.panel": "Diff tab",
  "settings.showTurnCard.label": "Show per-turn file card",
  "settings.showTurnCard.hint": "Appends a clickable file list at the end of each turn that modifies files. If Chat Polish is active, turn off its turn recap or disable this toggle to avoid duplicate cards.",
  "settings.turnCardDefaultCollapsed.label": "Collapse file card by default",
  "settings.turnCardDefaultCollapsed.hint": "Keep per-turn file cards collapsed in chat until clicked.",
  "settings.turnCardMaxRows.label": "Max visible rows when expanded",
  "settings.turnCardMaxRows.hint": "Limits how many files show immediately in chat so large turns don't stretch the conversation.",
  "settings.turnCardMaxRows.rows": (v: MessageVars) => `${v.n} rows`,
  "settings.turnCardMaxRows.all": "All files",
  "settings.defaultScope.label": "Default panel scope",
  "settings.defaultScope.hint": "Used when opening from the composer pill, Command Center, or /diff. Clicking a turn card always opens that turn.",
  "settings.defaultScope.lastTurn": "Last turn",
  "settings.defaultScope.session": "Full session",
  "settings.diffWrap.label": "Wrap long diff lines",
  "settings.diffWrap.hint": "Keep off to scroll long lines horizontally.",
} satisfies Record<string, Message>;

export type MessageKey = keyof typeof en;

const zh: Record<MessageKey, Message> = {
  "panel.title": "会话变更",
  "scope.lastTurn": "按轮次",
  "scope.session": "本会话",
  "panel.fileCount": (v: MessageVars) => `${v.n} 个文件`,
  "panel.turnIndex": "第 {k}/{n} 轮",
  "panel.editCount": (v: MessageVars) => `${v.n} 次编辑`,
  "panel.newBadge": "新建",
  "panel.netDiff": "净变更",
  "panel.perEdit": "逐次编辑",
  "panel.editHeading": "编辑 #{i} · 第 {t} 轮",
  "panel.writeHeading": "写入 #{i} · 第 {t} 轮",
  "panel.copy": "复制 diff",
  "panel.copyAll": "复制全部",
  "panel.copied": "已复制 diff",
  "panel.copyFailed": "复制 diff 失败",
  "panel.wrap": "自动换行",
  "panel.scroll": "横向滚动",
  "panel.hideTestFiles": "隐藏测试文件",
  "panel.showTestFiles": "显示测试文件",
  "panel.allFilesFiltered": "当前范围内的变更都是测试文件，已隐藏。",
  "panel.refresh": "刷新",
  "panel.loadOlder": "加载更早轮次",
  "panel.loadingOlder": "正在加载更早轮次…",
  "panel.emptySessionTitle": "本会话暂无代码变更",
  "panel.emptySessionHint": "当前会话通过 edit / write 工具编辑或新建的文件会显示在这里，不混入仓库其他改动。",
  "panel.emptyTurn": "当前选中的轮次没有文件变更。",
  "panel.selectFile": "选择一个文件查看变更详情。",
  "panel.footerNote": "仅统计本会话 edit / write 工具变更，不混入工作区其他改动。",
  "panel.errorLoad": "无法加载会话时间线。",
  "panel.prevTurn": "上一轮",
  "panel.nextTurn": "下一轮",
  "panel.viewTree": "树形",
  "panel.viewList": "列表",
  "card.openPanel": "在标签页打开",
  "card.showMore": (v: MessageVars) => `展开其余 ${v.n} 个文件`,
  "card.showFewer": (v: MessageVars) => `收起，仅显示前 ${v.n} 个`,
  "card.turnPromptFallback": "最近编辑轮次",
  "pill.title": "打开会话变更",
  "pill.label": "变更",
  "pill.labelWithCount": "变更 · {n}",
  "command.open": "打开会话变更 (Session Diff)",
  "command.openSession": "打开本会话全部变更 (Session Diff)",
  "slash.description": "在中间工作区标签页查看本会话或本轮代码变更",
  "settings.section.title": "会话变更 (Session Diff)",
  "settings.section.turnCard": "聊天区轮次文件卡片",
  "settings.section.panel": "Diff 标签页",
  "settings.showTurnCard.label": "在聊天区显示每轮文件卡片",
  "settings.showTurnCard.hint": "每轮修改文件后，在对话底部追加可点击的文件列表。若同时使用 Chat Polish，建议按需关闭其中一方的回合回顾以避免重复。",
  "settings.turnCardDefaultCollapsed.label": "每轮文件卡片默认折叠",
  "settings.turnCardDefaultCollapsed.hint": "开启后，聊天区的每轮文件列表默认保持收起状态，点击再展开。",
  "settings.turnCardMaxRows.label": "展开时默认显示行数",
  "settings.turnCardMaxRows.hint": "限制单次展开显示的文件数，避免改动文件较多时撑长会话内容；超出部分可按需点击展开。",
  "settings.turnCardMaxRows.rows": (v: MessageVars) => `${v.n} 行`,
  "settings.turnCardMaxRows.all": "全部显示",
  "settings.defaultScope.label": "打开面板默认视角",
  "settings.defaultScope.hint": "从输入框按钮、⌘K 或 /diff 打开时默认显示范围；点击轮次卡片里的文件时会自动定位到该轮。",
  "settings.defaultScope.lastTurn": "最新一轮",
  "settings.defaultScope.session": "本会话",
  "settings.diffWrap.label": "Diff 长行自动换行",
  "settings.diffWrap.hint": "关闭时保持单行，支持横向滚动查看完整代码行。",
};

type LocaleSource = { readonly locale: string; subscribe?(listener: () => void): () => void };

let source: LocaleSource | undefined;
const listeners = new Set<() => void>();

export const languageFor = (locale: string | undefined): Language =>
  locale?.toLowerCase().startsWith("zh") ? "zh" : "en";

export const currentLanguage = (): Language => languageFor(source?.locale);

export function followLocale(next: LocaleSource | undefined, onChange?: () => void) {
  source = next;
  const notify = () => {
    onChange?.();
    listeners.forEach((l) => l());
  };
  return next?.subscribe?.(notify) ?? (() => {});
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function translate(lang: Language, key: MessageKey, vars?: MessageVars): string {
  const dict = lang === "zh" ? zh : en;
  const msg = dict[key] ?? en[key];
  if (typeof msg === "function") return msg(vars ?? {});
  return vars
    ? msg.replace(/\{(\w+)\}/g, (whole, name: string) =>
        vars[name] === undefined ? whole : String(vars[name]),
      )
    : msg;
}

export const t = (key: MessageKey, vars?: MessageVars) => translate(currentLanguage(), key, vars);

export function useT() {
  const lang = useSyncExternalStore(subscribe, currentLanguage);
  return useMemo(() => (key: MessageKey, vars?: MessageVars) => translate(lang, key, vars), [lang]);
}
