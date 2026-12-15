// Match the default Go and Node rules from Git Review Filter.
export function isTestFile(filePath: string): boolean {
  const path = filePath.replaceAll("\\", "/");
  if (path.endsWith("_test.go")) return true;
  if (!/\.(?:[cm]?[jt]s|[jt]sx)$/.test(path)) return false;

  const name = path.slice(path.lastIndexOf("/") + 1);
  return /(?:^|\/)(?:__tests__|test|tests)\//.test(path)
    || /(?:^|\.)(?:test|spec)\.(?:[cm]?[jt]s|[jt]sx)$/.test(name)
    || name.startsWith("test-");
}
