import type { AgentTimelineItem } from "@getpaseo/protocol/agent-types";
import type { TurnCardData } from "./contracts.ts";
import { computeLineDiff, countHunks, diffEditDetail, diffWriteContent, type DiffHunk } from "./diff.ts";

export interface TimelineEntry {
  item: AgentTimelineItem;
  turnId?: string | null;
  timestamp?: string;
}

export interface EditRecord {
  callId: string;
  kind: "edit" | "write";
  turnNumber: number;
  turnKey: string;
  hunks: DiffHunk[];
  added: number;
  removed: number;
  fullOld?: string;
  fullNew?: string;
}

export interface FileDiffEntry {
  path: string;
  fullPath: string;
  added: number;
  removed: number;
  netHunks?: DiffHunk[];
  netAdded?: number;
  netRemoved?: number;
  isNew: boolean;
  edits: EditRecord[];
}

export interface TurnChanges {
  key: string;
  turnNumber: number;
  turnId: string | null;
  anchorCallId?: string;
  promptPreview?: string;
  files: FileDiffEntry[];
  added: number;
  removed: number;
}

export interface SessionChanges {
  turns: TurnChanges[];
  sessionFiles: FileDiffEntry[];
  sessionAdded: number;
  sessionRemoved: number;
}

const MAX_TURN_CARD_FILES = 50;
const TURN_TRIGGER_TOOLS = new Set(["agent_message", "heartbeat", "change_request_update"]);

const normalizeToolName = (name: string) => name.trim().replace(/[.\s-]+/g, "_").toLowerCase();

const isTurnTrigger = (item: AgentTimelineItem): boolean =>
  item.type === "tool_call" &&
  (item.agentMessage !== undefined || TURN_TRIGGER_TOOLS.has(normalizeToolName(item.name)));

export function normalizePath(filePath: string, cwd: string): string {
  const cleanCwd = cwd.replace(/\/+$/, "");
  if (cleanCwd && filePath.startsWith(`${cleanCwd}/`)) {
    return filePath.slice(cleanCwd.length + 1);
  }
  return filePath.replace(/^\/(?:Users|home)\/[^/]+\//, "~/");
}

function previewPrompt(text: string): string | undefined {
  const single = text.replace(/\s+/g, " ").trim();
  if (!single) return undefined;
  return single.length > 48 ? `${single.slice(0, 47)}…` : single;
}

/** Merge streaming/re-emitted tool_call updates by callId while preserving chronological slot. */
function deduplicateEntries(entries: readonly TimelineEntry[]): TimelineEntry[] {
  const out: TimelineEntry[] = [];
  const indexByCall = new Map<string, number>();
  for (const entry of entries) {
    if (entry.item.type === "tool_call") {
      const existingIdx = indexByCall.get(entry.item.callId);
      if (existingIdx !== undefined) {
        const prev = out[existingIdx]!;
        out[existingIdx] = {
          ...prev,
          item: entry.item,
          turnId: entry.turnId ?? prev.turnId,
          timestamp: entry.timestamp ?? prev.timestamp,
        };
        continue;
      }
      indexByCall.set(entry.item.callId, out.length);
    }
    out.push(entry);
  }
  return out;
}

interface RawTurnBucket {
  turnId: string | null;
  promptPreview?: string;
  entries: TimelineEntry[];
}

function segmentTurns(entries: readonly TimelineEntry[]): RawTurnBucket[] {
  const buckets: RawTurnBucket[] = [];
  let current: RawTurnBucket | undefined;

  for (const entry of entries) {
    if (entry.item.type === "plugin") continue;

    const entryTurnId = entry.turnId ?? null;
    const isBoundary =
      entry.item.type === "user_message" ||
      isTurnTrigger(entry.item) ||
      (current !== undefined &&
        entryTurnId !== null &&
        current.turnId !== null &&
        entryTurnId !== current.turnId);

    if (!current || isBoundary) {
      current = {
        turnId: entryTurnId,
        promptPreview: entry.item.type === "user_message" ? previewPrompt(entry.item.text) : undefined,
        entries: [],
      };
      buckets.push(current);
    } else if (current.turnId === null && entryTurnId !== null) {
      current.turnId = entryTurnId;
    }

    current.entries.push(entry);
  }

  return buckets;
}

/**
 * Only compute a lossless Net Diff when every sequential edit on the file forms an
 * unbroken full-text chain (`prev.fullNew === curr.fullOld` or `write` overwrites).
 */
function buildFileDiffEntry(
  fullPath: string,
  displayPath: string,
  edits: EditRecord[],
): FileDiffEntry {
  let added = 0;
  let removed = 0;
  for (const e of edits) {
    added += e.added;
    removed += e.removed;
  }
  const isNew = edits[0]?.kind === "write";

  let netHunks: DiffHunk[] | undefined;
  let netAdded: number | undefined;
  let netRemoved: number | undefined;

  if (edits.length > 1) {
    const first = edits[0]!;
    let continuous = first.fullOld !== undefined && first.fullNew !== undefined;
    for (let i = 1; continuous && i < edits.length; i++) {
      const prev = edits[i - 1]!;
      const curr = edits[i]!;
      if (curr.kind === "write") {
        continuous = curr.fullNew !== undefined;
      } else {
        continuous = curr.fullOld !== undefined && curr.fullNew !== undefined && prev.fullNew === curr.fullOld;
      }
    }
    if (continuous) {
      const last = edits.at(-1)!;
      netHunks = computeLineDiff(first.fullOld!, last.fullNew!, { withLineNumbers: true });
      const counts = countHunks(netHunks);
      netAdded = counts.added;
      netRemoved = counts.removed;
    }
  }

  return {
    path: displayPath,
    fullPath,
    added,
    removed,
    ...(netHunks !== undefined ? { netHunks, netAdded, netRemoved } : null),
    isNew,
    edits,
  };
}

export function extractSessionChanges(entries: readonly TimelineEntry[], cwd: string): SessionChanges {
  const deduped = deduplicateEntries(entries);
  const rawTurns = segmentTurns(deduped);

  const turns: TurnChanges[] = [];
  const sessionByPath = new Map<string, { displayPath: string; edits: EditRecord[] }>();
  const lastKnownContentByPath = new Map<string, string>();

  for (const raw of rawTurns) {
    const perTurnByPath = new Map<string, { displayPath: string; edits: EditRecord[] }>();
    let anchorCallId: string | undefined;

    for (const { item } of raw.entries) {
      if (item.type !== "tool_call" || item.status !== "completed") continue;
      const d = item.detail;
      if (d.type !== "edit" && d.type !== "write") continue;

      anchorCallId ??= item.callId;
      const fullPath = d.filePath;
      const displayPath = normalizePath(fullPath, cwd);

      let computed;
      if (d.type === "write") {
        const previousContent = lastKnownContentByPath.get(fullPath);
        computed = diffWriteContent(d.content ?? "", previousContent);
        if (d.content !== undefined) {
          lastKnownContentByPath.set(fullPath, d.content);
        } else {
          lastKnownContentByPath.delete(fullPath);
        }
      } else {
        computed = diffEditDetail(d);
        if (
          d.oldString !== undefined &&
          d.newString !== undefined &&
          lastKnownContentByPath.get(fullPath) === d.oldString
        ) {
          lastKnownContentByPath.set(fullPath, d.newString);
        } else {
          lastKnownContentByPath.delete(fullPath);
        }
      }

      const turnNumber = turns.length + 1;
      const turnKey = raw.turnId ?? `anchor:${anchorCallId}`;
      const record: EditRecord = {
        callId: item.callId,
        kind: d.type,
        turnNumber,
        turnKey,
        hunks: computed.hunks,
        added: computed.added,
        removed: computed.removed,
        ...(computed.fullOld !== undefined ? { fullOld: computed.fullOld } : null),
        ...(computed.fullNew !== undefined ? { fullNew: computed.fullNew } : null),
      };

      const turnBucket = perTurnByPath.get(fullPath) ?? { displayPath, edits: [] };
      turnBucket.edits.push(record);
      perTurnByPath.set(fullPath, turnBucket);

      const sessionBucket = sessionByPath.get(fullPath) ?? { displayPath, edits: [] };
      sessionBucket.edits.push(record);
      sessionByPath.set(fullPath, sessionBucket);
    }

    if (!perTurnByPath.size) continue;

    const files = [...perTurnByPath.entries()].map(([fullPath, bucket]) =>
      buildFileDiffEntry(fullPath, bucket.displayPath, bucket.edits),
    );
    let added = 0;
    let removed = 0;
    for (const f of files) {
      added += f.added;
      removed += f.removed;
    }

    turns.push({
      key: raw.turnId ?? `anchor:${anchorCallId}`,
      turnNumber: turns.length + 1,
      turnId: raw.turnId,
      anchorCallId,
      promptPreview: raw.promptPreview,
      files,
      added,
      removed,
    });
  }

  const sessionFiles = [...sessionByPath.entries()].map(([fullPath, bucket]) =>
    buildFileDiffEntry(fullPath, bucket.displayPath, bucket.edits),
  );
  let sessionAdded = 0;
  let sessionRemoved = 0;
  for (const f of sessionFiles) {
    sessionAdded += f.added;
    sessionRemoved += f.removed;
  }

  return { turns, sessionFiles, sessionAdded, sessionRemoved };
}

export function summarizeTurnCard(
  entries: readonly TimelineEntry[],
  turnId: string | null,
  cwd: string,
): TurnCardData | undefined {
  const changes = extractSessionChanges(entries, cwd);
  const turn =
    (turnId ? changes.turns.findLast((t) => t.turnId === turnId) : undefined) ??
    changes.turns.at(-1);
  if (!turn || !turn.files.length) return undefined;

  return {
    turnId: turn.turnId,
    ...(turn.promptPreview ? { turnHint: turn.promptPreview } : null),
    ...(turn.anchorCallId ? { anchorCallId: turn.anchorCallId } : null),
    files: turn.files.slice(0, MAX_TURN_CARD_FILES).map((f) => ({
      path: f.path,
      fullPath: f.fullPath,
      added: f.netAdded ?? f.added,
      removed: f.netRemoved ?? f.removed,
      edits: f.edits.length,
      ...(f.isNew ? { isNew: true } : null),
    })),
  };
}
