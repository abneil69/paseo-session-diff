// Syntax palettes mirrored from Paseo's built-in @getpaseo/highlight themes
// so Session Diff stays visually identical to Paseo's own Settings → Appearance → Syntax Theme.

export type SyntaxThemeId =
  | "github"
  | "catppuccin"
  | "dracula"
  | "tokyo-night"
  | "one"
  | "nord"
  | "gruvbox"
  | "solarized";

export const SYNTAX_THEME_IDS: readonly SyntaxThemeId[] = [
  "github",
  "catppuccin",
  "dracula",
  "tokyo-night",
  "one",
  "nord",
  "gruvbox",
  "solarized",
];

export type SyntaxTokenKind =
  | "keyword"
  | "comment"
  | "string"
  | "number"
  | "literal"
  | "function"
  | "type"
  | "tag"
  | "attribute"
  | "property"
  | "operator"
  | "meta"
  | "heading"
  | "link";

export type SyntaxColors = Record<SyntaxTokenKind, string>;

interface RolePalette {
  keyword: string;
  comment: string;
  string: string;
  number: string;
  function: string;
  type: string;
  tag: string;
  attribute: string;
  operator: string;
}

function expandRolePalette(r: RolePalette): SyntaxColors {
  return {
    keyword: r.keyword,
    comment: r.comment,
    string: r.string,
    number: r.number,
    literal: r.number,
    function: r.function,
    type: r.type,
    tag: r.tag,
    attribute: r.attribute,
    property: r.attribute,
    operator: r.operator,
    meta: r.comment,
    heading: r.function,
    link: r.string,
  };
}

const githubDark: SyntaxColors = {
  keyword: "#ff7b72",
  comment: "#8b949e",
  string: "#a5d6ff",
  number: "#79c0ff",
  literal: "#79c0ff",
  function: "#d2a8ff",
  type: "#ff7b72",
  tag: "#7ee787",
  attribute: "#79c0ff",
  property: "#79c0ff",
  operator: "#79c0ff",
  meta: "#8b949e",
  heading: "#79c0ff",
  link: "#a5d6ff",
};

const githubLight: SyntaxColors = {
  keyword: "#cf222e",
  comment: "#6e7781",
  string: "#0a3069",
  number: "#0550ae",
  literal: "#0550ae",
  function: "#8250df",
  type: "#cf222e",
  tag: "#116329",
  attribute: "#0550ae",
  property: "#0550ae",
  operator: "#0550ae",
  meta: "#6e7781",
  heading: "#0550ae",
  link: "#0a3069",
};

const catppuccinLatte: RolePalette = {
  keyword: "#8839ef",
  comment: "#8c8fa1",
  string: "#40a02b",
  number: "#fe640b",
  function: "#1e66f5",
  type: "#df8e1d",
  tag: "#8839ef",
  attribute: "#df8e1d",
  operator: "#04a5e5",
};

const catppuccinMocha: RolePalette = {
  keyword: "#cba6f7",
  comment: "#9399b2",
  string: "#a6e3a1",
  number: "#fab387",
  function: "#89b4fa",
  type: "#f9e2af",
  tag: "#cba6f7",
  attribute: "#f9e2af",
  operator: "#89dceb",
};

const dracula: RolePalette = {
  keyword: "#ff79c6",
  comment: "#6272a4",
  string: "#f1fa8c",
  number: "#bd93f9",
  function: "#50fa7b",
  type: "#8be9fd",
  tag: "#ff79c6",
  attribute: "#50fa7b",
  operator: "#ff79c6",
};

const tokyoDay: RolePalette = {
  keyword: "#9854f1",
  comment: "#848cb5",
  string: "#587539",
  number: "#b15c00",
  function: "#2e7de9",
  type: "#007197",
  tag: "#f52a65",
  attribute: "#8c6c3e",
  operator: "#006a83",
};

const tokyoNight: RolePalette = {
  keyword: "#bb9af7",
  comment: "#565f89",
  string: "#9ece6a",
  number: "#ff9e64",
  function: "#7aa2f7",
  type: "#2ac3de",
  tag: "#f7768e",
  attribute: "#e0af68",
  operator: "#89ddff",
};

const oneLight: RolePalette = {
  keyword: "#a626a4",
  comment: "#a0a1a7",
  string: "#50a14f",
  number: "#986801",
  function: "#4078f2",
  type: "#c18401",
  tag: "#e45649",
  attribute: "#986801",
  operator: "#0184bc",
};

const oneDark: RolePalette = {
  keyword: "#c678dd",
  comment: "#5c6370",
  string: "#98c379",
  number: "#d19a66",
  function: "#61afef",
  type: "#e5c07b",
  tag: "#e06c75",
  attribute: "#d19a66",
  operator: "#56b6c2",
};

const nordLight: RolePalette = {
  keyword: "#5e81ac",
  comment: "#6b7280",
  string: "#4f6f3a",
  number: "#8f5e91",
  function: "#2e6f8e",
  type: "#3b7f87",
  tag: "#5e81ac",
  attribute: "#8f5e91",
  operator: "#5e81ac",
};

const nordDark: RolePalette = {
  keyword: "#81a1c1",
  comment: "#616e88",
  string: "#a3be8c",
  number: "#b48ead",
  function: "#88c0d0",
  type: "#8fbcbb",
  tag: "#81a1c1",
  attribute: "#8fbcbb",
  operator: "#81a1c1",
};

const gruvboxLight: RolePalette = {
  keyword: "#9d0006",
  comment: "#928374",
  string: "#79740e",
  number: "#8f3f71",
  function: "#427b58",
  type: "#b57614",
  tag: "#076678",
  attribute: "#b57614",
  operator: "#af3a03",
};

const gruvboxDark: RolePalette = {
  keyword: "#fb4934",
  comment: "#928374",
  string: "#b8bb26",
  number: "#d3869b",
  function: "#8ec07c",
  type: "#fabd2f",
  tag: "#83a598",
  attribute: "#fabd2f",
  operator: "#fe8019",
};

const solarizedLight: RolePalette = {
  keyword: "#859900",
  comment: "#93a1a1",
  string: "#2aa198",
  number: "#d33682",
  function: "#268bd2",
  type: "#b58900",
  tag: "#268bd2",
  attribute: "#b58900",
  operator: "#859900",
};

const solarizedDark: RolePalette = {
  keyword: "#859900",
  comment: "#586e75",
  string: "#2aa198",
  number: "#d33682",
  function: "#268bd2",
  type: "#b58900",
  tag: "#268bd2",
  attribute: "#b58900",
  operator: "#859900",
};

export function isSyntaxThemeId(value: string): value is SyntaxThemeId {
  return (SYNTAX_THEME_IDS as readonly string[]).includes(value);
}

export function resolveSyntaxColors(
  id: SyntaxThemeId,
  colorScheme: "light" | "dark",
): SyntaxColors {
  const dark = colorScheme === "dark";
  switch (id) {
    case "github":
      return dark ? githubDark : githubLight;
    case "catppuccin":
      return expandRolePalette(dark ? catppuccinMocha : catppuccinLatte);
    case "dracula":
      return expandRolePalette(dracula);
    case "tokyo-night":
      return expandRolePalette(dark ? tokyoNight : tokyoDay);
    case "one":
      return expandRolePalette(dark ? oneDark : oneLight);
    case "nord":
      return expandRolePalette(dark ? nordDark : nordLight);
    case "gruvbox":
      return expandRolePalette(dark ? gruvboxDark : gruvboxLight);
    case "solarized":
      return expandRolePalette(dark ? solarizedDark : solarizedLight);
  }
}

export type SyntaxLanguage =
  | "ts"
  | "py"
  | "go"
  | "rs"
  | "sol"
  | "c"
  | "json"
  | "yaml"
  | "toml"
  | "md"
  | "html"
  | "css"
  | "sh"
  | "sql"
  | "plain";

export interface SyntaxSpan {
  text: string;
  kind?: SyntaxTokenKind;
}

const EXT_TO_LANG: Record<string, SyntaxLanguage> = {
  ts: "ts",
  tsx: "ts",
  mts: "ts",
  cts: "ts",
  js: "ts",
  jsx: "ts",
  mjs: "ts",
  cjs: "ts",
  py: "py",
  pyi: "py",
  go: "go",
  rs: "rs",
  sol: "sol",
  c: "c",
  h: "c",
  cc: "c",
  cpp: "c",
  cxx: "c",
  hpp: "c",
  java: "c",
  kt: "c",
  kts: "c",
  swift: "c",
  cs: "c",
  dart: "c",
  json: "json",
  jsonc: "json",
  yml: "yaml",
  yaml: "yaml",
  toml: "toml",
  md: "md",
  mdx: "md",
  markdown: "md",
  html: "html",
  htm: "html",
  xml: "html",
  svg: "html",
  css: "css",
  scss: "css",
  less: "css",
  sh: "sh",
  bash: "sh",
  zsh: "sh",
  fish: "sh",
  sql: "sql",
};

export function detectLanguage(filePath: string): SyntaxLanguage {
  const base = filePath.split(/[\\/]/).pop() ?? "";
  const lower = base.toLowerCase();
  if (
    lower === "dockerfile" ||
    lower === "makefile" ||
    lower === ".bashrc" ||
    lower === ".zshrc" ||
    lower === ".env" ||
    lower.startsWith(".env.")
  ) {
    return "sh";
  }
  const dot = lower.lastIndexOf(".");
  if (dot <= 0) return "plain";
  const ext = lower.slice(dot + 1);
  return EXT_TO_LANG[ext] ?? "plain";
}

function pushSpan(spans: SyntaxSpan[], text: string, kind?: SyntaxTokenKind) {
  if (!text) return;
  const prev = spans[spans.length - 1];
  if (prev && prev.kind === kind) {
    prev.text += text;
  } else {
    spans.push(kind ? { text, kind } : { text });
  }
}

const KEYWORDS_BY_LANG: Record<string, ReadonlySet<string>> = {
  ts: new Set([
    "abstract", "as", "async", "await", "break", "case", "catch", "class", "const",
    "continue", "debugger", "declare", "default", "delete", "do", "else", "enum",
    "export", "extends", "finally", "for", "from", "function", "get", "if",
    "implements", "import", "in", "infer", "instanceof", "interface", "is", "keyof",
    "let", "namespace", "new", "of", "override", "private", "protected", "public",
    "readonly", "return", "satisfies", "set", "static", "switch", "throw", "try",
    "type", "typeof", "var", "while", "with", "yield",
  ]),
  py: new Set([
    "and", "as", "assert", "async", "await", "break", "class", "continue", "def",
    "del", "elif", "else", "except", "finally", "for", "from", "global", "if",
    "import", "in", "is", "lambda", "match", "nonlocal", "not", "or", "pass",
    "raise", "return", "try", "while", "with", "yield",
  ]),
  go: new Set([
    "break", "case", "chan", "const", "continue", "default", "defer", "else",
    "fallthrough", "for", "func", "go", "goto", "if", "import", "interface", "map",
    "package", "range", "return", "select", "struct", "switch", "type", "var",
  ]),
  rs: new Set([
    "as", "async", "await", "break", "const", "continue", "crate", "dyn", "else",
    "enum", "extern", "fn", "for", "if", "impl", "in", "let", "loop", "match",
    "mod", "move", "mut", "pub", "ref", "return", "static", "struct", "trait",
    "type", "unsafe", "use", "where", "while",
  ]),
  sol: new Set([
    "abstract", "anonymous", "as", "assembly", "break", "calldata", "catch",
    "constant", "constructor", "continue", "contract", "delete", "do", "else",
    "emit", "enum", "error", "event", "external", "fallback", "for", "function",
    "if", "immutable", "import", "indexed", "interface", "internal", "is",
    "library", "mapping", "memory", "modifier", "new", "override", "payable",
    "pragma", "private", "public", "pure", "receive", "return", "returns",
    "revert", "storage", "struct", "try", "type", "unchecked", "using", "view",
    "virtual", "while",
  ]),
  c: new Set([
    "abstract", "as", "async", "await", "break", "case", "catch", "class", "const",
    "constexpr", "continue", "default", "defer", "do", "else", "enum", "explicit",
    "export", "extends", "extern", "final", "finally", "for", "fun", "func", "guard",
    "if", "implements", "import", "in", "inline", "interface", "internal", "is",
    "late", "let", "namespace", "new", "operator", "override", "package", "private",
    "protected", "protocol", "public", "required", "return", "sealed", "sizeof",
    "static", "struct", "switch", "template", "throw", "throws", "try", "typedef",
    "typename", "using", "val", "var", "virtual", "volatile", "when", "where",
    "while", "yield",
  ]),
};

const PRIMITIVE_TYPES_BY_LANG: Record<string, ReadonlySet<string>> = {
  ts: new Set(["any", "bigint", "boolean", "never", "number", "object", "string", "symbol", "unknown", "void"]),
  py: new Set(["bool", "bytes", "dict", "float", "int", "list", "object", "set", "str", "tuple"]),
  go: new Set([
    "any", "bool", "byte", "comparable", "complex64", "complex128", "error",
    "float32", "float64", "int", "int8", "int16", "int32", "int64", "rune",
    "string", "uint", "uint8", "uint16", "uint32", "uint64", "uintptr",
  ]),
  rs: new Set([
    "bool", "char", "f32", "f64", "i8", "i16", "i32", "i64", "i128", "isize",
    "str", "u8", "u16", "u32", "u64", "u128", "usize",
  ]),
  sol: new Set([
    "address", "bool", "bytes", "bytes1", "bytes4", "bytes20", "bytes32",
    "int", "int8", "int16", "int32", "int64", "int128", "int256",
    "string", "uint", "uint8", "uint16", "uint32", "uint64", "uint128", "uint256",
  ]),
  c: new Set([
    "auto", "bool", "boolean", "byte", "char", "double", "float", "int",
    "long", "short", "signed", "size_t", "uint32_t", "uint64_t", "unsigned", "void",
  ]),
};

const LITERALS = new Set([
  "true", "false", "null", "undefined", "NaN", "Infinity",
  "True", "False", "None", "nil", "nullptr",
  "this", "self", "Self", "super", "iota",
]);

const CODE_REGEX =
  /(\/\/.*$|\/\*.*?\*\/)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`(?:[^`\\]|\\.)*`?)|(@[A-Za-z_]\w*)|(<\/?)([A-Za-z][A-Za-z0-9_.-]*)|\b(0x[\da-fA-F_]+|0b[01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:e[+-]?\d+)?)\b|\b([A-Za-z_$][\w$]*)\b|(=>|===|!==|==|!=|<=|>=|&&|\|\||\?\?|\.\.\.|[+\-*/%=<>!&|^~?:])/g;

const PY_CODE_REGEX =
  /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(@[A-Za-z_]\w*)|\b(0x[\da-fA-F_]+|0b[01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:e[+-]?\d+)?)\b|\b([A-Za-z_]\w*)\b|(->|==|!=|<=|>=|:=|\*\*|\/\/|[+\-*/%=<>!&|^~?:])/g;

function tokenizeCode(line: string, lang: "ts" | "py" | "go" | "rs" | "sol" | "c"): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const keywords = KEYWORDS_BY_LANG[lang]!;
  const primitives = PRIMITIVE_TYPES_BY_LANG[lang]!;
  const regex = lang === "py" ? PY_CODE_REGEX : CODE_REGEX;
  regex.lastIndex = 0;

  let last = 0;
  for (const m of line.matchAll(regex)) {
    const idx = m.index ?? 0;
    if (idx > last) pushSpan(spans, line.slice(last, idx));

    const after = line.slice(idx + m[0].length);
    if (lang === "py") {
      const [, comment, str, decorator, num, ident, op] = m;
      if (comment) pushSpan(spans, comment, "comment");
      else if (str) pushSpan(spans, str, "string");
      else if (decorator) pushSpan(spans, decorator, "meta");
      else if (num) pushSpan(spans, num, "number");
      else if (ident) {
        if (keywords.has(ident)) pushSpan(spans, ident, "keyword");
        else if (LITERALS.has(ident)) pushSpan(spans, ident, "literal");
        else if (primitives.has(ident)) pushSpan(spans, ident, "type");
        else if (/^\s*\(/.test(after)) pushSpan(spans, ident, "function");
        else if (/^[A-Z][A-Za-z0-9_]*$/.test(ident)) pushSpan(spans, ident, "type");
        else pushSpan(spans, ident);
      } else if (op) {
        pushSpan(spans, op, "operator");
      }
    } else {
      const [, comment, str, decorator, tagOpen, tagName, num, ident, op] = m;
      if (comment) {
        pushSpan(spans, comment, "comment");
      } else if (str) {
        pushSpan(spans, str, "string");
      } else if (decorator) {
        pushSpan(spans, decorator, "meta");
      } else if (tagOpen && tagName) {
        // Distinguish JSX/HTML tag from generic `<T>` or comparison `a < b`:
        // Closing `</Tag` or `<Tag` followed by whitespace, `/`, `>`, or end of line.
        const looksLikeTag =
          tagOpen === "</" || /^(\s|\/|>|$)/.test(after);
        if (looksLikeTag && lang === "ts") {
          pushSpan(spans, tagOpen, "operator");
          pushSpan(spans, tagName, /^[A-Z]/.test(tagName) ? "type" : "tag");
        } else {
          pushSpan(spans, tagOpen, "operator");
          if (keywords.has(tagName)) pushSpan(spans, tagName, "keyword");
          else if (primitives.has(tagName) || /^[A-Z]/.test(tagName)) pushSpan(spans, tagName, "type");
          else pushSpan(spans, tagName);
        }
      } else if (num) {
        pushSpan(spans, num, "number");
      } else if (ident) {
        if (keywords.has(ident)) pushSpan(spans, ident, "keyword");
        else if (LITERALS.has(ident)) pushSpan(spans, ident, "literal");
        else if (primitives.has(ident)) pushSpan(spans, ident, "type");
        else if (/^\s*\(/.test(after)) pushSpan(spans, ident, "function");
        else if (/^[A-Z][A-Za-z0-9_]*$/.test(ident)) pushSpan(spans, ident, "type");
        else if (/^\s*:(?!:)/.test(after) && !/\?\s*$/.test(line.slice(0, idx))) {
          pushSpan(spans, ident, "property");
        } else {
          pushSpan(spans, ident);
        }
      } else if (op) {
        pushSpan(spans, op, "operator");
      }
    }

    last = idx + m[0].length;
  }

  if (last < line.length) pushSpan(spans, line.slice(last));
  return spans;
}

const JSON_REGEX =
  /(\/\/.*$|\/\*.*?\*\/)|("(?:[^"\\]|\\.)*")(\s*:)?|\b(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)\b|\b(true|false|null)\b/gi;

function tokenizeJson(line: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  let last = 0;
  for (const m of line.matchAll(JSON_REGEX)) {
    const idx = m.index ?? 0;
    if (idx > last) pushSpan(spans, line.slice(last, idx));
    const [, comment, str, colon, num, lit] = m;
    if (comment) pushSpan(spans, comment, "comment");
    else if (str) {
      pushSpan(spans, str, colon ? "property" : "string");
      if (colon) pushSpan(spans, colon, "operator");
    } else if (num) pushSpan(spans, num, "number");
    else if (lit) pushSpan(spans, lit, "literal");
    last = idx + m[0].length;
  }
  if (last < line.length) pushSpan(spans, line.slice(last));
  return spans;
}

function tokenizeYamlToml(line: string, isToml: boolean): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  if (isToml && /^\s*\[+[^\]]+\]+\s*$/.test(line)) {
    return [{ text: line, kind: "heading" }];
  }
  const keyMatch = isToml
    ? /^(\s*)([A-Za-z0-9_.-]+)(\s*=\s*)(.*)$/.exec(line)
    : /^(\s*(?:-\s+)?)([A-Za-z0-9_.-]+)(\s*:\s*)(.*)$/.exec(line);
  let rest = line;
  if (keyMatch) {
    pushSpan(spans, keyMatch[1]!);
    pushSpan(spans, keyMatch[2]!, "property");
    pushSpan(spans, keyMatch[3]!, "operator");
    rest = keyMatch[4]!;
  }
  const valRegex =
    /(#.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|\b(-?\d+(?:\.\d+)?)\b|\b(true|false|null|yes|no)\b/gi;
  let last = 0;
  for (const m of rest.matchAll(valRegex)) {
    const idx = m.index ?? 0;
    if (idx > last) pushSpan(spans, rest.slice(last, idx));
    const [, comment, str, num, lit] = m;
    if (comment) pushSpan(spans, comment, "comment");
    else if (str) pushSpan(spans, str, "string");
    else if (num) pushSpan(spans, num, "number");
    else if (lit) pushSpan(spans, lit, "literal");
    last = idx + m[0].length;
  }
  if (last < rest.length) pushSpan(spans, rest.slice(last));
  return spans;
}

function tokenizeMarkdown(line: string): SyntaxSpan[] {
  if (/^\s*#{1,6}\s/.test(line)) {
    return [{ text: line, kind: "heading" }];
  }
  if (/^\s*```/.test(line)) {
    return [{ text: line, kind: "meta" }];
  }
  const spans: SyntaxSpan[] = [];
  const mdRegex = /(`[^`]+`)|(\[[^\]]+\]\([^)]+\))|(\*\*[^*]+\*\*)|(^>\s*)/g;
  let last = 0;
  for (const m of line.matchAll(mdRegex)) {
    const idx = m.index ?? 0;
    if (idx > last) pushSpan(spans, line.slice(last, idx));
    const [, code, link, bold, quote] = m;
    if (code) pushSpan(spans, code, "string");
    else if (link) pushSpan(spans, link, "link");
    else if (bold) pushSpan(spans, bold, "keyword");
    else if (quote) pushSpan(spans, quote, "meta");
    last = idx + m[0].length;
  }
  if (last < line.length) pushSpan(spans, line.slice(last));
  return spans;
}

function tokenizeHtml(line: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const htmlRegex =
    /(<!--[\s\S]*?-->)|(<\/?)([A-Za-z][A-Za-z0-9:.-]*)|(\/?>)|([A-Za-z_:][\w:.-]*)(?=\s*=)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)/g;
  let last = 0;
  for (const m of line.matchAll(htmlRegex)) {
    const idx = m.index ?? 0;
    if (idx > last) pushSpan(spans, line.slice(last, idx));
    const [, comment, open, tag, close, attr, str] = m;
    if (comment) pushSpan(spans, comment, "comment");
    else if (open && tag) {
      pushSpan(spans, open, "operator");
      pushSpan(spans, tag, "tag");
    } else if (close) pushSpan(spans, close, "operator");
    else if (attr) pushSpan(spans, attr, "attribute");
    else if (str) pushSpan(spans, str, "string");
    last = idx + m[0].length;
  }
  if (last < line.length) pushSpan(spans, line.slice(last));
  return spans;
}

function tokenizeCss(line: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const cssRegex =
    /(\/\*.*?\*\/|\/\/.*$)|(@[A-Za-z-]+)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|ms|s|deg)?\b)|([A-Za-z-]+)(?=\s*:)|([A-Za-z-]+)(?=\s*\()/g;
  let last = 0;
  for (const m of line.matchAll(cssRegex)) {
    const idx = m.index ?? 0;
    if (idx > last) pushSpan(spans, line.slice(last, idx));
    const [, comment, atRule, str, num, prop, fn] = m;
    if (comment) pushSpan(spans, comment, "comment");
    else if (atRule) pushSpan(spans, atRule, "keyword");
    else if (str) pushSpan(spans, str, "string");
    else if (num) pushSpan(spans, num, "number");
    else if (prop) pushSpan(spans, prop, "property");
    else if (fn) pushSpan(spans, fn, "function");
    last = idx + m[0].length;
  }
  if (last < line.length) pushSpan(spans, line.slice(last));
  return spans;
}

const SH_KEYWORDS = new Set([
  "if", "then", "else", "elif", "fi", "for", "in", "do", "done", "while",
  "until", "case", "esac", "function", "export", "local", "return", "set",
  "unset", "readonly", "FROM", "RUN", "CMD", "COPY", "ADD", "ENV", "WORKDIR", "EXPOSE",
]);

function tokenizeShell(line: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const shRegex =
    /(#.*$)|("(?:[^"\\]|\\.)*"?|'[^']*'?)|(\$\{[^}]+\}|\$[A-Za-z_]\w*)|(--?[A-Za-z][\w-]*)|(\|\||&&|[|;&<>]+)|\b([A-Za-z_]\w*)\b/g;
  let last = 0;
  for (const m of line.matchAll(shRegex)) {
    const idx = m.index ?? 0;
    if (idx > last) pushSpan(spans, line.slice(last, idx));
    const [, comment, str, variable, flag, op, word] = m;
    if (comment) pushSpan(spans, comment, "comment");
    else if (str) pushSpan(spans, str, "string");
    else if (variable) pushSpan(spans, variable, "property");
    else if (flag) pushSpan(spans, flag, "attribute");
    else if (op) pushSpan(spans, op, "operator");
    else if (word) {
      if (SH_KEYWORDS.has(word)) pushSpan(spans, word, "keyword");
      else pushSpan(spans, word);
    }
    last = idx + m[0].length;
  }
  if (last < line.length) pushSpan(spans, line.slice(last));
  return spans;
}

const SQL_KEYWORDS = new Set([
  "SELECT", "FROM", "WHERE", "JOIN", "INNER", "LEFT", "RIGHT", "FULL", "OUTER",
  "ON", "AS", "AND", "OR", "NOT", "IN", "IS", "NULL", "INSERT", "INTO", "VALUES",
  "UPDATE", "SET", "DELETE", "CREATE", "ALTER", "DROP", "TABLE", "INDEX", "VIEW",
  "PRIMARY", "KEY", "FOREIGN", "REFERENCES", "GROUP", "BY", "ORDER", "ASC", "DESC",
  "LIMIT", "OFFSET", "HAVING", "DISTINCT", "UNION", "ALL", "CASE", "WHEN", "THEN",
  "ELSE", "END", "EXISTS", "BETWEEN", "LIKE", "DEFAULT", "UNIQUE", "CONSTRAINT",
]);

function tokenizeSql(line: string): SyntaxSpan[] {
  const spans: SyntaxSpan[] = [];
  const sqlRegex =
    /(--.*$|\/\*.*?\*\/)|('(?:''|[^'])*'?)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b/g;
  let last = 0;
  for (const m of line.matchAll(sqlRegex)) {
    const idx = m.index ?? 0;
    if (idx > last) pushSpan(spans, line.slice(last, idx));
    const [, comment, str, num, word] = m;
    if (comment) pushSpan(spans, comment, "comment");
    else if (str) pushSpan(spans, str, "string");
    else if (num) pushSpan(spans, num, "number");
    else if (word) {
      const after = line.slice(idx + m[0].length);
      if (SQL_KEYWORDS.has(word.toUpperCase())) pushSpan(spans, word, "keyword");
      else if (/^\s*\(/.test(after)) pushSpan(spans, word, "function");
      else pushSpan(spans, word);
    }
    last = idx + m[0].length;
  }
  if (last < line.length) pushSpan(spans, line.slice(last));
  return spans;
}

export function tokenizeLine(line: string, lang: SyntaxLanguage): SyntaxSpan[] {
  if (!line || lang === "plain") {
    return [{ text: line || " " }];
  }
  switch (lang) {
    case "ts":
    case "py":
    case "go":
    case "rs":
    case "sol":
    case "c":
      return tokenizeCode(line, lang);
    case "json":
      return tokenizeJson(line);
    case "yaml":
      return tokenizeYamlToml(line, false);
    case "toml":
      return tokenizeYamlToml(line, true);
    case "md":
      return tokenizeMarkdown(line);
    case "html":
      return tokenizeHtml(line);
    case "css":
      return tokenizeCss(line);
    case "sh":
      return tokenizeShell(line);
    case "sql":
      return tokenizeSql(line);
  }
}
