import type { PluginTheme } from "@getpaseo/plugin";
import { Icon, ScrollView } from "@getpaseo/plugin/client/ui";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, Text, View, type ScrollView as NativeScrollView } from "react-native";
import type { FileDiffEntry } from "../shared/session-changes";
import { alpha } from "./color";
import { MONO_FONT, PMONO, resolvedStats, StatBadges } from "./diff-view";
import { useT } from "./i18n";

interface CompactDiffListProps {
  files: readonly FileDiffEntry[];
  initialFilePath: string | undefined;
  focus: { filePath: string } | null;
  onFocusHandled: () => void;
  onSelectFile: (file: FileDiffEntry) => void;
  onCopySingleEdit: (file: FileDiffEntry) => void;
  renderFileDiff: (file: FileDiffEntry) => ReactNode;
  viewMode: "net" | "edits";
  theme: PluginTheme;
}

export function CompactDiffList({
  files,
  initialFilePath,
  focus,
  onFocusHandled,
  onSelectFile,
  onCopySingleEdit,
  renderFileDiff,
  viewMode,
  theme,
}: CompactDiffListProps) {
  const t = useT();
  const c = theme.colors;
  const [expandedPaths, setExpandedPaths] = useState<ReadonlySet<string>>(
    () => new Set(initialFilePath ? [initialFilePath] : []),
  );
  const scrollRef = useRef<NativeScrollView>(null);
  const offsets = useRef(new Map<string, number>());
  const pendingPath = useRef<string | null>(null);
  const focusedPath = focus
    ? files.find((file) => file.fullPath === focus.filePath || file.path === focus.filePath)?.fullPath
    : undefined;

  const scrollToFocusedFile = useCallback(() => {
    if (pendingPath.current === null) return;

    const y = offsets.current.get(pendingPath.current);
    if (y === undefined || !scrollRef.current) return;

    scrollRef.current.scrollTo({ y, animated: false });
    pendingPath.current = null;
    onFocusHandled();
  }, [onFocusHandled]);

  useEffect(() => {
    if (!focusedPath) return;

    pendingPath.current = focusedPath;
    setExpandedPaths((previous) =>
      previous.has(focusedPath) ? previous : new Set([...previous, focusedPath]),
    );

    // A measured row can be focused again without another layout event.
    const frame = requestAnimationFrame(scrollToFocusedFile);
    return () => cancelAnimationFrame(frame);
  }, [focus, focusedPath, scrollToFocusedFile]);

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 12, gap: 10 }}
      onContentSizeChange={scrollToFocusedFile}
    >
      {files.map((file) => {
        const expanded = expandedPaths.has(file.fullPath);
        const stats = resolvedStats(file, viewMode);

        return (
          <View
            key={file.fullPath}
            onLayout={({ nativeEvent }) => {
              offsets.current.set(file.fullPath, nativeEvent.layout.y);
              if (pendingPath.current === file.fullPath) scrollToFocusedFile();
            }}
            style={{
              borderWidth: 1,
              borderColor: alpha(c.border, 0.75),
              borderRadius: 8,
              backgroundColor: c.surface1,
              overflow: "hidden",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", paddingRight: 10, gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={file.path}
                accessibilityState={{ expanded }}
                onPress={() => {
                  const next = new Set(expandedPaths);
                  if (expanded) next.delete(file.fullPath);
                  else next.add(file.fullPath);
                  setExpandedPaths(next);
                  if (!expanded) onSelectFile(file);
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 0,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 7,
                  paddingVertical: 10,
                  paddingLeft: 10,
                  backgroundColor: pressed ? c.surface2 : "transparent",
                })}
              >
                <Icon
                  name={expanded ? "ChevronDown" : "ChevronRight"}
                  size={15}
                  color={c.foregroundMuted}
                />
                <Text
                  {...PMONO}
                  numberOfLines={1}
                  ellipsizeMode="middle"
                  style={{
                    flex: 1,
                    fontFamily: MONO_FONT,
                    fontSize: 12,
                    fontWeight: "600",
                    color: c.foreground,
                  }}
                >
                  {file.path}
                </Text>
                <StatBadges added={stats.added} removed={stats.removed} theme={theme} compact />
              </Pressable>
              {file.edits.length === 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("panel.copy")}
                  onPress={() => onCopySingleEdit(file)}
                  style={({ pressed }) => ({
                    padding: 5,
                    borderRadius: 6,
                    backgroundColor: pressed ? c.surface2 : "transparent",
                  })}
                >
                  <Icon name="Copy" size={13} color={c.foregroundMuted} />
                </Pressable>
              ) : null}
            </View>
            {expanded ? (
              <View
                style={{
                  gap: 8,
                  padding: 8,
                  borderTopWidth: 1,
                  borderTopColor: alpha(c.border, 0.75),
                  backgroundColor: c.surface0,
                }}
              >
                {renderFileDiff(file)}
              </View>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}
