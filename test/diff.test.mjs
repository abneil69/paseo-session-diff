import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computeLineDiff,
  diffEditDetail,
  diffWriteContent,
  formatUnifiedDiff,
  parseUnifiedDiff,
} from "../shared/diff.ts";

test("parseUnifiedDiff extracts multiple hunks with accurate old/new line numbers and skips headers", () => {
  const patch = [
    "diff --git a/src/app.ts b/src/app.ts",
    "index 1111111..2222222 100644",
    "--- a/src/app.ts",
    "+++ b/src/app.ts",
    "@@ -10,3 +10,3 @@ export function run() {",
    "   const a = 1;",
    "-  const b = 2;",
    "+  const b = 3;",
    "   return a + b;",
    "\\ No newline at end of file",
    "@@ -42,2 +42,3 @@",
    " export function done() {",
    "+  console.log('ok');",
    " }",
  ].join("\n");

  const hunks = parseUnifiedDiff(patch);
  assert.equal(hunks.length, 2);
  assert.deepEqual(hunks[0].lines, [
    { sign: " ", text: "  const a = 1;", oldLine: 10, newLine: 10 },
    { sign: "-", text: "  const b = 2;", oldLine: 11 },
    { sign: "+", text: "  const b = 3;", newLine: 11 },
    { sign: " ", text: "  return a + b;", oldLine: 12, newLine: 12 },
  ]);
  assert.deepEqual(hunks[1].lines, [
    { sign: " ", text: "export function done() {", oldLine: 42, newLine: 42 },
    { sign: "+", text: "  console.log('ok');", newLine: 43 },
    { sign: " ", text: "}", oldLine: 43, newLine: 44 },
  ]);
});

test("computeLineDiff computes minimal 1-line edit across a 650-line ACP full-file diff", () => {
  const before = Array.from({ length: 650 }, (_, i) => `line ${i + 1}`).join("\n") + "\n";
  const after = before.replace("line 320\n", "line 320 updated\n");

  const detail = {
    type: "edit",
    filePath: "/repo/big.ts",
    oldString: before,
    newString: after,
  };
  const res = diffEditDetail(detail);
  assert.equal(res.added, 1);
  assert.equal(res.removed, 1);
  assert.equal(res.hunks.length, 1);
  assert.deepEqual(
    res.hunks[0].lines.filter((l) => l.sign !== " "),
    [
      { sign: "-", text: "line 320", oldLine: 320 },
      { sign: "+", text: "line 320 updated", newLine: 320 },
    ],
  );
  assert.equal(res.hunks[0].lines[0].oldLine, 317);
  assert.equal(res.hunks[0].lines.at(-1).newLine, 323);
});

test("computeLineDiff splits distant edits into separate hunks and handles identical files", () => {
  const lines = Array.from({ length: 30 }, (_, i) => `row-${i + 1}`);
  const oldText = lines.join("\n");
  const mod = [...lines];
  mod[2] = "row-3-edited";
  mod[25] = "row-26-edited";
  const newText = mod.join("\n");

  const hunks = computeLineDiff(oldText, newText);
  assert.equal(hunks.length, 2);
  assert.equal(hunks[0].header, "@@ -1,6 +1,6 @@");
  assert.equal(hunks[1].header, "@@ -23,7 +23,7 @@");

  assert.deepEqual(computeLineDiff(oldText, oldText), []);
});

test("diffWriteContent handles brand new file writes and overwrites, and formatUnifiedDiff formats cleanly", () => {
  const created = diffWriteContent("alpha\nbeta\n");
  assert.equal(created.added, 2);
  assert.equal(created.removed, 0);
  assert.equal(created.hunks[0].header, "@@ -0,0 +1,2 @@");

  const overwritten = diffWriteContent("alpha\ngamma\n", "alpha\nbeta\n");
  assert.equal(overwritten.added, 1);
  assert.equal(overwritten.removed, 1);

  const formatted = formatUnifiedDiff("src/new.ts", created.hunks);
  assert.match(formatted, /^--- a\/src\/new\.ts\n\+\+\+ b\/src\/new\.ts\n@@ -0,0 \+1,2 @@\n\+alpha\n\+beta$/);
});
