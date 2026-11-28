import type { FileDiffEntry } from "./session-changes.ts";

export interface TreeFileNode {
  kind: "file";
  key: string;
  name: string;
  file: FileDiffEntry;
}

export interface TreeDirNode {
  kind: "dir";
  key: string;
  name: string;
  fileCount: number;
  children: TreeNode[];
}

export type TreeNode = TreeDirNode | TreeFileNode;

export type FlatTreeRow =
  | {
      kind: "dir";
      key: string;
      name: string;
      depth: number;
      fileCount: number;
      collapsed: boolean;
    }
  | {
      kind: "file";
      key: string;
      name: string;
      depth: number;
      file: FileDiffEntry;
    };

interface MutableDir {
  name: string;
  key: string;
  dirs: Map<string, MutableDir>;
  files: TreeFileNode[];
}

function splitPath(displayPath: string): { dirSegments: string[]; fileName: string } {
  const normalized = displayPath.replace(/\\/g, "/");
  const leadingSlash = normalized.startsWith("/");
  const trimmed = leadingSlash ? normalized.slice(1) : normalized;
  const parts = trimmed.split("/").filter((part) => part.length > 0);

  if (parts.length === 0) {
    return { dirSegments: [], fileName: displayPath };
  }
  if (parts.length === 1) {
    return {
      dirSegments: leadingSlash ? ["/"] : [],
      fileName: parts[0]!,
    };
  }

  const fileName = parts[parts.length - 1]!;
  const dirSegments = parts.slice(0, -1);
  if (leadingSlash) {
    dirSegments[0] = `/${dirSegments[0]!}`;
  }
  return { dirSegments, fileName };
}

function joinSegment(base: string, seg: string): string {
  if (!base) return seg;
  if (base === "/") return `/${seg}`;
  return `${base}/${seg}`;
}

function compareNames(a: string, b: string): number {
  const lower = a.toLowerCase().localeCompare(b.toLowerCase());
  return lower !== 0 ? lower : a.localeCompare(b);
}

function finalizeDir(dir: MutableDir): TreeDirNode {
  let curr = dir;
  let compactedName = dir.name;

  while (curr.files.length === 0 && curr.dirs.size === 1) {
    const onlyChild = curr.dirs.values().next().value!;
    compactedName = joinSegment(compactedName, onlyChild.name);
    curr = onlyChild;
  }

  const childDirs = [...curr.dirs.values()]
    .map(finalizeDir)
    .sort((a, b) => compareNames(a.name, b.name));
  const childFiles = curr.files
    .slice()
    .sort((a, b) => compareNames(a.name, b.name));

  let fileCount = childFiles.length;
  for (const childDir of childDirs) {
    fileCount += childDir.fileCount;
  }

  return {
    kind: "dir",
    key: curr.key,
    name: compactedName,
    fileCount,
    children: [...childDirs, ...childFiles],
  };
}

export function buildFileTree(files: readonly FileDiffEntry[]): TreeNode[] {
  const rootDirs = new Map<string, MutableDir>();
  const rootFiles: TreeFileNode[] = [];

  for (const file of files) {
    const { dirSegments, fileName } = splitPath(file.path);
    const fileNode: TreeFileNode = {
      kind: "file",
      key: file.fullPath,
      name: fileName,
      file,
    };

    if (dirSegments.length === 0) {
      rootFiles.push(fileNode);
      continue;
    }

    let map = rootDirs;
    let currentKey = "";
    let currentDir: MutableDir | undefined;

    for (const seg of dirSegments) {
      currentKey = joinSegment(currentKey, seg);
      let next = map.get(seg);
      if (!next) {
        next = { name: seg, key: currentKey, dirs: new Map(), files: [] };
        map.set(seg, next);
      }
      currentDir = next;
      map = next.dirs;
    }

    currentDir!.files.push(fileNode);
  }

  const dirs = [...rootDirs.values()]
    .map(finalizeDir)
    .sort((a, b) => compareNames(a.name, b.name));
  const sortedFiles = rootFiles.sort((a, b) => compareNames(a.name, b.name));

  return [...dirs, ...sortedFiles];
}

export function flattenFileTree(
  nodes: readonly TreeNode[],
  collapsedDirs: ReadonlySet<string>,
): FlatTreeRow[] {
  const rows: FlatTreeRow[] = [];

  const visit = (list: readonly TreeNode[], depth: number) => {
    for (const node of list) {
      if (node.kind === "dir") {
        const collapsed = collapsedDirs.has(node.key);
        rows.push({
          kind: "dir",
          key: node.key,
          name: node.name,
          depth,
          fileCount: node.fileCount,
          collapsed,
        });
        if (!collapsed) {
          visit(node.children, depth + 1);
        }
      } else {
        rows.push({
          kind: "file",
          key: node.key,
          name: node.name,
          depth,
          file: node.file,
        });
      }
    }
  };

  visit(nodes, 0);
  return rows;
}

export function ancestorDirKeysForFile(
  nodes: readonly TreeNode[],
  fileFullPath: string,
): string[] {
  const stack: string[] = [];

  const walk = (list: readonly TreeNode[]): boolean => {
    for (const node of list) {
      if (node.kind === "file") {
        if (node.key === fileFullPath) return true;
      } else {
        stack.push(node.key);
        if (walk(node.children)) return true;
        stack.pop();
      }
    }
    return false;
  };

  return walk(nodes) ? stack : [];
}
