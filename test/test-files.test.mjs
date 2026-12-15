import assert from "node:assert/strict";
import test from "node:test";
import { isTestFile } from "../shared/test-files.ts";

test("matches the default Git Review Filter Go and Node test paths", () => {
  for (const path of [
    "pkg/main_test.go",
    "src/feature.test.tsx",
    "src/feature.spec.cts",
    "spec.js",
    "test-api.mjs",
    "__tests__/nested/helper.ts",
    "client/test/runtime.cjs",
    "client\\tests\\support.mts",
  ]) {
    assert.equal(isTestFile(path), true, path);
  }
});

test("keeps production code, fixtures and opt-in test languages visible", () => {
  for (const path of [
    "pkg/main.go",
    "pkg/main_test.go.txt",
    "test/helper.go",
    "src/contest.ts",
    "src/test_helpers.ts",
    "testing/helper.ts",
    "src/main.test.json",
    "tests/fixture.json",
    "test_unit.py",
  ]) {
    assert.equal(isTestFile(path), false, path);
  }
});
