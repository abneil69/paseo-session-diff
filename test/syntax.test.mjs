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

test("resolveSyntaxColors supports all 8 Paseo themes in light and dark", () => {
  for (const id of SYNTAX_THEME_IDS) {
    assert.equal(isSyntaxThemeId(id), true);
    const light = resolveSyntaxColors(id, "light");
    const dark = resolveSyntaxColors(id, "dark");
    assert.match(light.keyword, /^#[0-9a-f]{6}$/i);
    assert.match(dark.keyword, /^#[0-9a-f]{6}$/i);
  }
  assert.equal(isSyntaxThemeId("nonexistent"), false);
  assert.equal(resolveSyntaxColors("github", "light").keyword, "#cf222e");
  assert.equal(resolveSyntaxColors("github", "dark").keyword, "#ff7b72");
});

test("One syntax colors stay readable on plain, added and deleted diff rows", () => {
  function luminance(hex) {
    const [r, g, b] = hex.slice(1).match(/../g).map((channel) => {
      const value = parseInt(channel, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  for (const [scheme, backgrounds] of Object.entries({
    light: ["#ffffff", "#e4ebe5", "#f1e4e3", "#f5f5f7", "#dbe2de", "#e8dbdc"],
    dark: ["#1d1d1d", "#28322a", "#372c2a"],
  })) {
    for (const [role, color] of Object.entries(resolveSyntaxColors("one", scheme))) {
      for (const bg of backgrounds) {
        const fgLum = luminance(color);
        const bgLum = luminance(bg);
        const ratio = (Math.max(fgLum, bgLum) + 0.05) / (Math.min(fgLum, bgLum) + 0.05);
        assert.ok(ratio >= 4.5, `${scheme} ${role} on ${bg}: ${ratio.toFixed(2)}:1`);
      }
    }
  }
});
