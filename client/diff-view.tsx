import type { PluginTheme } from "@getpaseo/plugin";
import { copyText, Icon, ScrollView, useToast } from "@getpaseo/plugin/client/ui";
import { useMemo, useSyncExternalStore } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { formatUnifiedDiff, type DiffHunk } from "../shared/diff";
import type { FileDiffEntry } from "../shared/session-changes";
import {
  detectLanguage,
  resolveSyntaxColors,
  tokenizeLine,
} from "../shared/syntax";
import { alpha, isDarkColor } from "./color";
import { useT } from "./i18n";
import { readPaseoSyntaxTheme, subscribePaseoSyntaxTheme } from "./web";

export const MONO_FONT = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
});

export const PMONO = { dataSet: { pmono: "" } } as object;

export function resolvedStats(file: FileDiffEntry, viewMode: "net" | "edits") {
  if (viewMode === "net" && file.netHunks !== undefined) {
    return {
      added: file.netAdded ?? file.added,
      removed: file.netRemoved ?? file.removed,
      isNet: true,
    };
  }
  return { added: file.added, removed: file.removed, isNet: false };
}

export function StatBadges({
  added,
  removed,
  theme,
  compact,
}: {
  added: number;
  removed: number;
  theme: PluginTheme;
  compact?: boolean;
}) {
  const c = theme.colors;
  const fontSize = compact ? 11 : 12;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
      {added > 0 ? (
        <Text
          {...PMONO}
          style={{
            fontFamily: MONO_FONT,
            fontSize,
            fontVariant: ["tabular-nums"],
            color: c.statusSuccess,
          }}
        >
          +{added}
        </Text>
      ) : null}
      {removed > 0 ? (
        <Text
          {...PMONO}
          style={{
            fontFamily: MONO_FONT,
            fontSize,
            fontVariant: ["tabular-nums"],
            color: c.statusDanger,
          }}
        >
          −{removed}
        </Text>
      ) : null}
      {added === 0 && removed === 0 ? (
        <Text
          {...PMONO}
          style={{
            fontFamily: MONO_FONT,
            fontSize,
            fontVariant: ["tabular-nums"],
            color: c.foregroundMuted,
          }}
        >
          0
        </Text>
      ) : null}
    </View>
  );
}

export function DiffView({
  theme,
  hunks,
  displayPath,
  wrap,
  heading,
  showCopy = false,
}: {
  theme: PluginTheme;
  hunks: readonly DiffHunk[];
  displayPath: string;
  wrap: boolean;
  heading?: string;
  showCopy?: boolean;
}) {
  const c = theme.colors;
  const t = useT();
  const toast = useToast();

  const syntaxThemeId = useSyncExternalStore(
    subscribePaseoSyntaxTheme,
    readPaseoSyntaxTheme,
  );
  const colorScheme = isDarkColor(c.surface0) ? "dark" : "light";
  const syntaxColors = useMemo(
    () => resolveSyntaxColors(syntaxThemeId, colorScheme),
    [syntaxThemeId, colorScheme],
  );
  const language = useMemo(() => detectLanguage(displayPath), [displayPath]);

  const tokenizedHunks = useMemo(
    () =>
      hunks.map((hunk) => ({
        header: hunk.header,
        lines: hunk.lines.map((line) => ({
          ...line,
          spans: tokenizeLine(line.text, language),
        })),
      })),
    [hunks, language],
  );

  let maxDigits = 2;
  for (const h of hunks) {
    for (const l of h.lines) {
      const num = l.sign === "-" ? l.oldLine : l.newLine;
      if (num !== undefined) {
        maxDigits = Math.max(maxDigits, String(num).length);
      }
    }
  }

  const handleCopy = () => {
    void copyText(formatUnifiedDiff(displayPath, hunks)).then(
      () => toast.show(t("panel.copied"), { variant: "success" }),
      () => toast.error(t("panel.copyFailed")),
    );
  };

  const renderLines = () => (
    <View style={{ paddingVertical: 6, flexGrow: 1 }}>
      {tokenizedHunks.map((hunk, hi) => (
        <View key={hi}>
          {hunk.header ? (
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 3,
                backgroundColor: alpha(c.surface2, 0.55),
                borderTopWidth: hi > 0 ? 1 : 0,
                borderBottomWidth: 1,
                borderColor: alpha(c.border, 0.5),
              }}
            >
              <Text
                {...PMONO}
                selectable
                style={{
                  fontFamily: MONO_FONT,
                  fontSize: 11,
                  lineHeight: 16,
                  color: c.foregroundMuted,
                }}
              >
                {hunk.header}
              </Text>
            </View>
          ) : null}
          {hunk.lines.map((line, li) => {
            const signColor =
              line.sign === "+"
                ? c.statusSuccess
                : line.sign === "-"
                  ? c.statusDanger
                  : undefined;
            const bg = signColor ? alpha(signColor, 0.14) : undefined;
            const num = line.sign === "-" ? line.oldLine : line.newLine;
            const lineStyle = wrap
              ? { flex: 1, minWidth: 0 }
              : { flexGrow: 1, flexShrink: 0 };
            return (
              <View
                key={`${hi}:${li}`}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 1,
                  backgroundColor: bg,
                }}
              >
                <Text
                  {...PMONO}
                  style={{
                    fontFamily: MONO_FONT,
                    fontSize: 11,
                    lineHeight: 18,
                    color: c.foregroundMuted,
                    opacity: 0.65,
                    minWidth: maxDigits * 7,
                    textAlign: "right",
                    fontVariant: ["tabular-nums"],
                    flexShrink: 0,
                  }}
                >
                  {num !== undefined ? String(num).padStart(maxDigits, " ") : " "}
                </Text>
                <Text
                  {...PMONO}
                  style={{
                    fontFamily: MONO_FONT,
                    fontSize: 12,
                    lineHeight: 18,
                    width: 10,
                    flexShrink: 0,
                    color: signColor ?? c.foregroundMuted,
                  }}
                >
                  {line.sign}
                </Text>
                <Text
                  {...PMONO}
                  selectable
                  style={[
                    {
                      fontFamily: MONO_FONT,
                      fontSize: 12,
                      lineHeight: 18,
                      color: c.foreground,
                    },
                    lineStyle,
                  ]}
                >
                  {line.text.length === 0
                    ? " "
                    : line.spans.map((span, si) =>
                        span.kind ? (
                          <Text key={si} style={{ color: syntaxColors[span.kind] }}>
                            {span.text}
                          </Text>
                        ) : (
                          span.text
                        ),
                      )}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );

  return (
    <View
      style={{
        borderRadius: 8,
        borderWidth: 1,
        borderColor: alpha(c.border, 0.7),
        backgroundColor: c.surface1,
        overflow: "hidden",
      }}
    >
      {heading || showCopy ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderBottomWidth: 1,
            borderBottomColor: alpha(c.border, 0.55),
            backgroundColor: c.surface0,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "500",
              color: c.foregroundMuted,
              flex: 1,
            }}
            numberOfLines={1}
          >
            {heading ?? displayPath}
          </Text>
          {showCopy ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("panel.copy")}
              onPress={handleCopy}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 5,
                backgroundColor: pressed ? c.surface2 : "transparent",
              })}
            >
              <Icon name="Copy" size={12} color={c.foregroundMuted} />
              <Text style={{ fontSize: 11, color: c.foregroundMuted }}>
                {t("panel.copy")}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {wrap ? (
        renderLines()
      ) : (
        <ScrollView horizontal nestedScrollEnabled contentContainerStyle={{ flexGrow: 1 }}>
          {renderLines()}
        </ScrollView>
      )}
    </View>
  );
}
