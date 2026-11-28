import assert from "node:assert/strict";
import { test } from "node:test";
import {
  extractSessionChanges,
  normalizePath,
  summarizeTurnCard,
} from "../shared/session-changes.ts";

const tool = (detail, extra = {}) => ({
  type: "tool_call",
  callId: "c1",
  name: "edit",
  status: "completed",
  error: null,
  detail,
  ...extra,
});

test("normalizePath strips cwd prefix and home directory", () => {
  assert.equal(normalizePath("/Users/dev/repo/src/a.ts", "/Users/dev/repo"), "src/a.ts");
  assert.equal(normalizePath("/Users/dev/other/b.ts", "/Users/dev/repo"), "~/other/b.ts");
  assert.equal(normalizePath("/home/dev/proj/c.ts", "/repo"), "~/proj/c.ts");
});

test("extractSessionChanges groups by turns, deduplicates call updates, skips non-completed edits, and avoids fake net diffs on partial snippets", () => {
  const entries = [
    { item: { type: "user_message", text: "Fix auth validation bug" }, turnId: "t1" },
    {
      item: tool(
        { type: "edit", filePath: "/w/src/auth.ts", oldString: "oldA", newString: "newA" },
        { callId: "e1", status: "running" },
      ),
      turnId: "t1",
    },
    {
      item: tool(
        {
          type: "edit",
          filePath: "/w/src/auth.ts",
          oldString: "const a = 1;",
          newString: "const a = 2;",
        },
        { callId: "e1", status: "completed" },
      ),
      turnId: "t1",
    },
    {
      item: tool(
        { type: "edit", filePath: "/w/src/skip.ts", oldString: "x", newString: "y" },
        { callId: "e-fail", status: "failed", error: { message: "boom" } },
      ),
      turnId: "t1",
    },
    { item: { type: "user_message", text: "Add helper and patch auth again" }, turnId: "t2" },
    {
      item: tool(
        { type: "write", filePath: "/w/src/helper.ts", content: "export const ok = true;\n" },
        { callId: "w1", name: "write" },
      ),
      turnId: "t2",
    },
    {
      item: tool(
        {
          type: "edit",
          filePath: "/w/src/auth.ts",
          oldString: "return false;",
          newString: "return true;",
        },
        { callId: "e2" },
      ),
      turnId: "t2",
    },
  ];

  const res = extractSessionChanges(entries, "/w");
  assert.equal(res.turns.length, 2);
  assert.equal(res.turns[0].turnId, "t1");
  assert.equal(res.turns[0].promptPreview, "Fix auth validation bug");
  assert.equal(res.turns[0].files.length, 1);
  assert.equal(res.turns[0].files[0].path, "src/auth.ts");

  assert.equal(res.turns[1].turnId, "t2");
  assert.deepEqual(
    res.turns[1].files.map((f) => f.path),
    ["src/helper.ts", "src/auth.ts"],
  );

  // Session aggregate has 2 files; auth.ts edited twice with disjoint snippets -> no netHunks.
  assert.deepEqual(
    res.sessionFiles.map((f) => f.path),
    ["src/auth.ts", "src/helper.ts"],
  );
  const auth = res.sessionFiles[0];
  assert.equal(auth.edits.length, 2);
  assert.equal(auth.added, 2);
  assert.equal(auth.removed, 2);
  assert.equal(auth.netHunks, undefined);
});

test("extractSessionChanges computes lossless net diff across continuous full-file ACP edits", () => {
  const v0 = "line 1\nline 2\nline 3\nline 4\n";
  const v1 = "line 1\nline 2 edited\nline 3\nline 4\n";
  const v2 = "line 1\nline 2\nline 3\nline 4 edited\n";

  const entries = [
    { item: { type: "user_message", text: "Turn 1" }, turnId: "t1" },
    {
      item: tool({ type: "edit", filePath: "/w/file.ts", oldString: v0, newString: v1 }, { callId: "c1" }),
      turnId: "t1",
    },
    { item: { type: "user_message", text: "Turn 2" }, turnId: "t2" },
    {
      item: tool({ type: "edit", filePath: "/w/file.ts", oldString: v1, newString: v2 }, { callId: "c2" }),
      turnId: "t2",
    },
  ];

  const res = extractSessionChanges(entries, "/w");
  const file = res.sessionFiles[0];
  assert.equal(file.edits.length, 2);
  // Edits sum to +3 -3 because edit 2 reverted line 2 (+1 -1) and changed line 4 (+1 -1).
  assert.equal(file.added, 3);
  assert.equal(file.removed, 3);
  // Net diff across v0 -> v2 shows only line 4 changed (+1 -1).
  assert.equal(file.netAdded, 1);
  assert.equal(file.netRemoved, 1);
  assert.ok(file.netHunks);
});

test("summarizeTurnCard isolates changes to target turn and preserves turnHint fallback without turnId", () => {
  const entries = [
    { item: { type: "user_message", text: "Earlier turn" } },
    {
      item: tool({ type: "edit", filePath: "/w/old.ts", oldString: "a", newString: "b" }, { callId: "c-old" }),
    },
    { item: { type: "user_message", text: "Target turn prompt" } },
    {
      item: tool({ type: "edit", filePath: "/w/target.ts", oldString: "1", newString: "2" }, { callId: "c-new" }),
    },
  ];

  const card = summarizeTurnCard(entries, null, "/w");
  assert.ok(card);
  assert.equal(card.turnId, null);
  assert.equal(card.turnHint, "Target turn prompt");
  assert.equal(card.anchorCallId, "c-new");
  assert.deepEqual(card.files, [
    { path: "target.ts", fullPath: "/w/target.ts", added: 1, removed: 1, edits: 1 },
  ]);
});
