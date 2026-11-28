import type { ToolCallDetail } from "@getpaseo/protocol/agent-types";

export type DiffLine = {
  sign: " " | "+" | "-";
  text: string;
  oldLine?: number;
  newLine?: number;
};

export type DiffHunk = {
  header?: string;
  lines: DiffLine[];
};

export type ComputedDiff = {
  hunks: DiffHunk[];
  added: number;
  removed: number;
  fullOld?: string;
  fullNew?: string;
};

const DEFAULT_CONTEXT = 3;
const MAX_MYERS_D = 1200;

function splitLines(text: string | undefined): string[] {
  if (!text) return [];
  const norm = text.replace(/\r\n/g, "\n");
  const lines = norm.split("\n");
  if (norm.endsWith("\n")) lines.pop();
  return lines;
}

/** Group deletions before insertions within each contiguous edit block. */
function groupHunkOps(ops: readonly DiffLine[]): DiffLine[] {
  const out: DiffLine[] = [];
  let dels: DiffLine[] = [];
  let adds: DiffLine[] = [];
  const flush = () => {
    if (dels.length) out.push(...dels);
    if (adds.length) out.push(...adds);
    dels = [];
    adds = [];
  };
  for (const op of ops) {
    if (op.sign === "-") dels.push(op);
    else if (op.sign === "+") adds.push(op);
    else {
      flush();
      out.push(op);
    }
  }
  flush();
  return out;
}

/** Myers shortest-edit-script line diff; falls back to block delete+insert above MAX_MYERS_D. */
function myersDiff(a: readonly string[], b: readonly string[]): DiffLine[] {
  const n = a.length;
  const m = b.length;
  if (!n) return b.map((text) => ({ sign: "+", text }));
  if (!m) return a.map((text) => ({ sign: "-", text }));

  const limit = Math.min(n + m, MAX_MYERS_D);
  const offset = limit;
  const v = new Int32Array(2 * limit + 1);
  const trace: Int32Array[] = [];
  let foundD = -1;

  for (let d = 0; d <= limit; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x =
        k === -d || (k !== d && v[offset + k - 1]! < v[offset + k + 1]!)
          ? v[offset + k + 1]!
          : v[offset + k - 1]! + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) {
        foundD = d;
        break;
      }
    }
    if (foundD !== -1) break;
  }

  if (foundD === -1) {
    return [
      ...a.map((text) => ({ sign: "-" as const, text })),
      ...b.map((text) => ({ sign: "+" as const, text })),
    ];
  }

  const rev: DiffLine[] = [];
  let x = n;
  let y = m;
  for (let d = foundD; d > 0; d--) {
    const prev = trace[d]!;
    const k = x - y;
    const prevK =
      k === -d || (k !== d && prev[offset + k - 1]! < prev[offset + k + 1]!)
        ? k + 1
        : k - 1;
    const prevX = prev[offset + prevK]!;
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      x--;
      y--;
      rev.push({ sign: " ", text: a[x]! });
    }
    if (x === prevX) {
      y--;
      rev.push({ sign: "+", text: b[y]! });
    } else {
      x--;
      rev.push({ sign: "-", text: a[x]! });
    }
  }
  while (x > 0 && y > 0) {
    x--;
    y--;
    rev.push({ sign: " ", text: a[x]! });
  }
  rev.reverse();
  return groupHunkOps(rev);
}

function makeHunkHeader(lines: readonly DiffLine[], fallbackOld: number, fallbackNew: number): string {
  let oldStart = 0;
  let newStart = 0;
  let oldCount = 0;
  let newCount = 0;
  for (const l of lines) {
    if (l.sign !== "+") {
      if (!oldStart && l.oldLine) oldStart = l.oldLine;
      oldCount++;
    }
    if (l.sign !== "-") {
      if (!newStart && l.newLine) newStart = l.newLine;
      newCount++;
    }
  }
  if (!oldStart) oldStart = oldCount ? 1 : fallbackOld;
  if (!newStart) newStart = newCount ? 1 : fallbackNew;
  return `@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`;
}

export function computeLineDiff(
  oldText: string,
  newText: string,
  options?: { context?: number; withLineNumbers?: boolean },
): DiffHunk[] {
  const context = options?.context ?? DEFAULT_CONTEXT;
  const withLineNumbers = options?.withLineNumbers ?? true;
  const oldLines = splitLines(oldText);
  const newLines = splitLines(newText);

  if (!oldLines.length && !newLines.length) return [];

  let prefix = 0;
  const maxPrefix = Math.min(oldLines.length, newLines.length);
  while (prefix < maxPrefix && oldLines[prefix] === newLines[prefix]) prefix++;

  let suffix = 0;
  const maxSuffix = Math.min(oldLines.length - prefix, newLines.length - prefix);
  while (
    suffix < maxSuffix &&
    oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) {
    suffix++;
  }

  if (prefix + suffix === oldLines.length && prefix + suffix === newLines.length) {
    return [];
  }

  const oldMid = oldLines.slice(prefix, oldLines.length - suffix);
  const newMid = newLines.slice(prefix, newLines.length - suffix);
  const midOps = myersDiff(oldMid, newMid);

  const leadCount = Math.min(context, prefix);
  const tailCount = Math.min(context, suffix);

  const windowOps: DiffLine[] = [];
  let oldCursor = prefix - leadCount + 1;
  let newCursor = prefix - leadCount + 1;

  for (let i = prefix - leadCount; i < prefix; i++) {
    windowOps.push({
      sign: " ",
      text: oldLines[i]!,
      oldLine: oldCursor++,
      newLine: newCursor++,
    });
  }
  for (const op of midOps) {
    if (op.sign === "-") {
      windowOps.push({ sign: "-", text: op.text, oldLine: oldCursor++ });
    } else if (op.sign === "+") {
      windowOps.push({ sign: "+", text: op.text, newLine: newCursor++ });
    } else {
      windowOps.push({
        sign: " ",
        text: op.text,
        oldLine: oldCursor++,
        newLine: newCursor++,
      });
    }
  }
  const suffixStart = oldLines.length - suffix;
  for (let i = 0; i < tailCount; i++) {
    windowOps.push({
      sign: " ",
      text: oldLines[suffixStart + i]!,
      oldLine: oldCursor++,
      newLine: newCursor++,
    });
  }

  // Partition changed operations into context-bounded hunks.
  const ranges: Array<{ lo: number; hi: number }> = [];
  for (let i = 0; i < windowOps.length; i++) {
    if (windowOps[i]!.sign === " ") continue;
    const lo = Math.max(0, i - context);
    const hi = Math.min(windowOps.length - 1, i + context);
    const last = ranges.at(-1);
    if (last && lo <= last.hi + 1) {
      last.hi = Math.max(last.hi, hi);
    } else {
      ranges.push({ lo, hi });
    }
  }

  return ranges.map(({ lo, hi }) => {
    const slice = windowOps.slice(lo, hi + 1);
    const fallbackOld = slice[0]?.oldLine ? slice[0].oldLine - 1 : Math.max(0, prefix - leadCount);
    const fallbackNew = slice[0]?.newLine ? slice[0].newLine - 1 : Math.max(0, prefix - leadCount);
    const header = withLineNumbers ? makeHunkHeader(slice, fallbackOld, fallbackNew) : undefined;
    const lines = withLineNumbers
      ? slice
      : slice.map(({ sign, text }) => ({ sign, text }));
    return header ? { header, lines } : { lines };
  });
}

export function parseUnifiedDiff(unifiedDiff: string): DiffHunk[] {
  const norm = unifiedDiff.replace(/\r\n/g, "\n");
  const rawLines = norm.split("\n");
  if (norm.endsWith("\n")) rawLines.pop();

  const hunks: DiffHunk[] = [];
  let current: DiffHunk | undefined;
  let oldNo = 0;
  let newNo = 0;
  let hasLineNumbers = false;

  for (const l of rawLines) {
    if (l.startsWith("diff --git ") || l.startsWith("index ") || l.startsWith("+++") || l.startsWith("---") || l.startsWith("\\")) {
      continue;
    }
    const hunkMatch = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (hunkMatch) {
      oldNo = Number(hunkMatch[1]);
      newNo = Number(hunkMatch[2]);
      hasLineNumbers = true;
      current = { header: l, lines: [] };
      hunks.push(current);
      continue;
    }
    if (!current) {
      current = { lines: [] };
      hunks.push(current);
    }
    const sign = l[0] === "+" || l[0] === "-" ? l[0] : " ";
    const text = l.length > 0 && (l[0] === "+" || l[0] === "-" || l[0] === " ") ? l.slice(1) : l;
    if (!hasLineNumbers) {
      current.lines.push({ sign, text });
    } else if (sign === "-") {
      current.lines.push({ sign, text, oldLine: oldNo ? oldNo++ : undefined });
    } else if (sign === "+") {
      current.lines.push({ sign, text, newLine: newNo ? newNo++ : undefined });
    } else {
      current.lines.push({
        sign,
        text,
        oldLine: oldNo ? oldNo++ : undefined,
        newLine: newNo ? newNo++ : undefined,
      });
    }
  }

  return hunks.filter((h) => h.lines.length > 0);
}

export function countHunks(hunks: readonly DiffHunk[]): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const h of hunks) {
    for (const l of h.lines) {
      if (l.sign === "+") added++;
      else if (l.sign === "-") removed++;
    }
  }
  return { added, removed };
}

export function diffWriteContent(content: string, previousContent?: string): ComputedDiff {
  if (previousContent !== undefined) {
    const hunks = computeLineDiff(previousContent, content, { withLineNumbers: true });
    const { added, removed } = countHunks(hunks);
    return { hunks, added, removed, fullOld: previousContent, fullNew: content };
  }
  const lines = splitLines(content);
  if (!lines.length) {
    return { hunks: [], added: 0, removed: 0, fullOld: "", fullNew: content };
  }
  const hunk: DiffHunk = {
    header: `@@ -0,0 +1,${lines.length} @@`,
    lines: lines.map((text, i) => ({ sign: "+", text, newLine: i + 1 })),
  };
  return {
    hunks: [hunk],
    added: lines.length,
    removed: 0,
    fullOld: "",
    fullNew: content,
  };
}

export function diffEditDetail(detail: Extract<ToolCallDetail, { type: "edit" }>): ComputedDiff {
  const hasFullPair = detail.oldString !== undefined && detail.newString !== undefined;
  const hunks = detail.unifiedDiff
    ? parseUnifiedDiff(detail.unifiedDiff)
    : computeLineDiff(detail.oldString ?? "", detail.newString ?? "", { withLineNumbers: true });
  const { added, removed } = countHunks(hunks);
  return {
    hunks,
    added,
    removed,
    ...(hasFullPair ? { fullOld: detail.oldString, fullNew: detail.newString } : null),
  };
}

export function formatUnifiedDiff(displayPath: string, hunks: readonly DiffHunk[]): string {
  const out: string[] = [`--- a/${displayPath}`, `+++ b/${displayPath}`];
  for (const h of hunks) {
    if (h.header) out.push(h.header);
    else out.push("@@");
    for (const l of h.lines) {
      out.push(`${l.sign}${l.text}`);
    }
  }
  return out.join("\n");
}
