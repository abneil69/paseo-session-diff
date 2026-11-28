import assert from "node:assert/strict";
import test from "node:test";
import {
  ancestorDirKeysForFile,
  buildFileTree,
  flattenFileTree,
} from "../shared/file-tree.ts";

function makeFile(path, fullPath = `/repo/${path}`) {
  return {
    path,
    fullPath,
    added: 1,
    removed: 0,
    isNew: false,
    edits: [],
  };
}

test("buildFileTree compacts single-child directories and sorts dirs before files", () => {
  const files = [
    makeFile("~/paseo-plugins/paseo-session-diff/index.client.tsx"),
    makeFile("~/paseo-plugins/paseo-session-diff/client/store.ts"),
    makeFile("~/paseo-plugins/paseo-session-diff/client/turn-card.tsx"),
    makeFile("~/paseo-plugins/paseo-session-diff/client/i18n.ts"),
    makeFile("~/paseo-plugins/paseo-session-diff/shared/contracts.ts"),
    makeFile("~/paseo-plugins/paseo-session-diff/OVERVIEW.md"),
  ];

  const tree = buildFileTree(files);
  assert.equal(tree.length, 1);

  const root = tree[0];
  assert.equal(root.kind, "dir");
  assert.equal(root.name, "~/paseo-plugins/paseo-session-diff");
  assert.equal(root.fileCount, 6);
  assert.deepEqual(
    root.children.map((c) => `${c.kind}:${c.name}`),
    [
      "dir:client",
      "dir:shared",
      "file:index.client.tsx",
      "file:OVERVIEW.md",
    ],
  );

  const clientDir = root.children[0];
  assert.equal(clientDir.kind, "dir");
  assert.equal(clientDir.fileCount, 3);
  assert.deepEqual(
    clientDir.children.map((c) => c.name),
    ["i18n.ts", "store.ts", "turn-card.tsx"],
  );
});

test("buildFileTree handles root-level files and leading-slash absolute paths", () => {
  const files = [
    makeFile("README.md"),
    makeFile("/etc/nginx/conf.d/site.conf", "/etc/nginx/conf.d/site.conf"),
    makeFile("/etc/nginx/nginx.conf", "/etc/nginx/nginx.conf"),
  ];

  const tree = buildFileTree(files);
  assert.deepEqual(
    tree.map((n) => `${n.kind}:${n.name}`),
    ["dir:/etc/nginx", "file:README.md"],
  );

  const nginxDir = tree[0];
  assert.equal(nginxDir.kind, "dir");
  assert.deepEqual(
    nginxDir.children.map((c) => `${c.kind}:${c.name}`),
    ["dir:conf.d", "file:nginx.conf"],
  );
});

test("flattenFileTree respects collapsed directories and ancestorDirKeysForFile locates target path", () => {
  const files = [
    makeFile("src/a/one.ts", "/repo/src/a/one.ts"),
    makeFile("src/b/two.ts", "/repo/src/b/two.ts"),
  ];
  const tree = buildFileTree(files);

  const expanded = flattenFileTree(tree, new Set());
  assert.deepEqual(
    expanded.map((r) => `${r.depth}:${r.kind}:${r.name}`),
    [
      "0:dir:src",
      "1:dir:a",
      "2:file:one.ts",
      "1:dir:b",
      "2:file:two.ts",
    ],
  );

  const collapsed = flattenFileTree(tree, new Set(["src/a"]));
  assert.deepEqual(
    collapsed.map((r) => `${r.depth}:${r.kind}:${r.name}`),
    [
      "0:dir:src",
      "1:dir:a",
      "1:dir:b",
      "2:file:two.ts",
    ],
  );

  assert.deepEqual(ancestorDirKeysForFile(tree, "/repo/src/a/one.ts"), [
    "src",
    "src/a",
  ]);
  assert.deepEqual(ancestorDirKeysForFile(tree, "/repo/missing.ts"), []);
});
