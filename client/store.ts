import type { PluginClientOpenPanelOptions } from "@getpaseo/plugin/client";
import { PANEL_ID, type TurnCardMaxRows } from "../shared/contracts";

export interface FocusRequest {
  scope: "turn" | "session";
  turnId?: string | null;
  anchorCallId?: string;
  turnHint?: string;
  filePath?: string;
  seq: number;
}

export interface TurnCardPrefs {
  defaultCollapsed: boolean;
  maxRows: TurnCardMaxRows;
}

type OpenPanelFn = (id: string, options: PluginClientOpenPanelOptions) => void;

let openPanelFn: OpenPanelFn | undefined;
let defaultScope: "last-turn" | "session" = "last-turn";
let turnCardPrefs: TurnCardPrefs = {
  defaultCollapsed: true,
  maxRows: "5",
};
let seqCounter = 0;

const focusByAgent = new Map<string, FocusRequest>();
const focusListeners = new Map<string, Set<() => void>>();

const fileCountByAgent = new Map<string, number>();
const countListeners = new Set<() => void>();
const prefsListeners = new Set<() => void>();

export function bindOpenPanel(fn: OpenPanelFn): () => void {
  openPanelFn = fn;
  return () => {
    if (openPanelFn === fn) openPanelFn = undefined;
  };
}

export function setConfiguredDefaultScope(scope: "last-turn" | "session") {
  defaultScope = scope;
}

export function getConfiguredDefaultScope(): "last-turn" | "session" {
  return defaultScope;
}

export function setConfiguredTurnCardPrefs(next: Partial<TurnCardPrefs>) {
  const merged: TurnCardPrefs = {
    defaultCollapsed: next.defaultCollapsed ?? turnCardPrefs.defaultCollapsed,
    maxRows: next.maxRows ?? turnCardPrefs.maxRows,
  };
  if (
    merged.defaultCollapsed === turnCardPrefs.defaultCollapsed &&
    merged.maxRows === turnCardPrefs.maxRows
  ) {
    return;
  }
  turnCardPrefs = merged;
  prefsListeners.forEach((l) => l());
}

export function getConfiguredTurnCardPrefs(): TurnCardPrefs {
  return turnCardPrefs;
}

export function subscribeTurnCardPrefs(listener: () => void): () => void {
  prefsListeners.add(listener);
  return () => void prefsListeners.delete(listener);
}

export function openAgentDiff(opts: {
  workspaceId: string | null | undefined;
  agentId: string;
  scope?: "turn" | "session";
  turnId?: string | null;
  anchorCallId?: string;
  turnHint?: string;
  filePath?: string;
}): void {
  if (!opts.workspaceId) return;
  const resolvedScope =
    opts.scope ?? (defaultScope === "session" ? "session" : "turn");
  const next: FocusRequest = {
    scope: resolvedScope,
    turnId: opts.turnId,
    anchorCallId: opts.anchorCallId,
    turnHint: opts.turnHint,
    filePath: opts.filePath,
    seq: ++seqCounter,
  };
  focusByAgent.set(opts.agentId, next);
  focusListeners.get(opts.agentId)?.forEach((l) => l());
  openPanelFn?.(PANEL_ID, {
    workspaceId: opts.workspaceId,
    agentId: opts.agentId,
    location: "workspace",
  });
}

export function getFocus(agentId: string): FocusRequest | undefined {
  return focusByAgent.get(agentId);
}

export function subscribeFocus(agentId: string, listener: () => void): () => void {
  let set = focusListeners.get(agentId);
  if (!set) {
    set = new Set();
    focusListeners.set(agentId, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) focusListeners.delete(agentId);
  };
}

export function reportAgentFileCount(agentId: string, count: number): void {
  if (fileCountByAgent.get(agentId) === count) return;
  fileCountByAgent.set(agentId, count);
  countListeners.forEach((l) => l());
}

export function getAgentFileCount(agentId: string): number | undefined {
  return fileCountByAgent.get(agentId);
}

export function subscribeAgentFileCounts(listener: () => void): () => void {
  countListeners.add(listener);
  return () => void countListeners.delete(listener);
}

export function clearStore(): void {
  focusByAgent.clear();
  focusListeners.clear();
  fileCountByAgent.clear();
  countListeners.clear();
  prefsListeners.clear();
}
