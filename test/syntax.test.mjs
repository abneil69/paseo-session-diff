import assert from "node:assert/strict";
import test from "node:test";
import {
  detectLanguage,
  isSyntaxThemeId,
  resolveSyntaxColors,
  SYNTAX_THEME_IDS,
  tokenizeLine,
} from "../shared/syntax.ts";

test("detectLanguage maps common extensions and special filenames", () => {
  assert.equal(detectLanguage("client/diff-view.tsx"), "ts");
  assert.equal(detectLanguage("server/main.go"), "go");
  assert.equal(detectLanguage("contracts/Token.sol"), "sol");
  assert.equal(detectLanguage("scripts/build.py"), "py");
  assert.equal(detectLanguage("package.json"), "json");
  assert.equal(detectLanguage("Dockerfile"), "sh");
  assert.equal(detectLanguage("OVERVIEW.md"), "md");
  assert.equal(detectLanguage("notes.unknown"), "plain");
});

test("tokenizeLine highlights TypeScript keywords, functions, types, numbers, and strings", () => {
  const spans = tokenizeLine("export function formatPrice(cents: number): string {", "ts");
  const tagged = spans.filter((s) => s.kind).map((s) => `${s.kind}:${s.text}`);
  assert.ok(tagged.includes("keyword:export"));
  assert.ok(tagged.includes("keyword:function"));
  assert.ok(tagged.includes("function:formatPrice"));
  assert.ok(tagged.includes("type:number"));
  assert.ok(tagged.includes("type:string"));

  const strSpans = tokenizeLine('return "$" + amount.toFixed(2); // done', "ts");
  const strTagged = strSpans.filter((s) => s.kind).map((s) => `${s.kind}:${s.text}`);
  assert.ok(strTagged.includes("keyword:return"));
  assert.ok(strTagged.includes('string:"$"'));
  assert.ok(strTagged.includes("function:toFixed"));
  assert.ok(strTagged.includes("number:2"));
  assert.ok(strTagged.includes("comment:// done"));
});

test("tokenizeLine handles JSON keys vs string values and Markdown headings", () => {
  const jsonSpans = tokenizeLine('  "defaultScope": "last-turn",', "json");
  const jsonTagged = jsonSpans.filter((s) => s.kind).map((s) => `${s.kind}:${s.text}`);
  assert.ok(jsonTagged.includes('property:"defaultScope"'));
  assert.ok(jsonTagged.includes('string:"last-turn"'));

  const mdSpans = tokenizeLine("## Heading", "md");
  assert.deepEqual(mdSpans, [{ text: "## Heading", kind: "heading" }]);
});

test("resolveSyntaxColors returns Paseo-matching palettes for all 8 themes in light and dark", () => {
  for (const id of SYNTAX_THEME_IDS) {
    assert.equal(isSyntaxThemeId(id), true);
    const light = resolveSyntaxColors(id, "light");
    const dark = resolveSyntaxColors(id, "dark");
    assert.match(light.keyword, /^#[0-9a-f]{6}$/i);
    assert.match(dark.keyword, /^#[0-9a-f]{6}$/i);
  }
  assert.equal(isSyntaxThemeId("nonexistent"), false);
  // Spot-check One Light colors against Paseo's @getpaseo/highlight
  assert.equal(resolveSyntaxColors("one", "light").keyword, "#a626a4");
  assert.equal(resolveSyntaxColors("one", "light").function, "#4078f2");
  assert.equal(resolveSyntaxColors("one", "dark").keyword, "#c678dd");
});
