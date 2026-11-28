import {
  useAgent,
  useSettings,
  useTabState,
  type PluginAgentPanelProps,
} from "@getpaseo/plugin/client";
import {
  copyText,
  Icon,
  Loading,
  ScrollView,
  useToast,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Pressable, Text, View } from "react-native";
import { z } from "zod";
import { sessionDiffSettings } from "../shared/contracts";
import { formatUnifiedDiff } from "../shared/diff";
import {
  ancestorDirKeysForFile,
  buildFileTree,
  flattenFileTree,
  type FlatTreeRow,
} from "../shared/file-tree";
import type { FileDiffEntry } from "../shared/session-changes";
import { alpha } from "./color";
import { DiffView, MONO_FONT, PMONO, StatBadges } from "./diff-view";
import { useT } from "./i18n";
import { getFocus, setConfiguredDefaultScope, subscribeFocus } from "./store";
import { useSessionChanges } from "./timeline-loader";

const tabStateSchema = z.object({
  scope: z.enum(["last-turn", "session"]).nullable().default(null),
  selectedTurnKey: z.string().nullable().default(null),
  selectedFilePath: z.string().nullable().default(null),
  viewMode: z.enum(["net", "edits"]).default("net"),
  fileListMode: z.enum(["tree", "list"]).default("tree"),
  wrap: z.boolean().nullable().default(null),
  filesExpanded: z.boolean().default(true),
});

type TabState = z.output<typeof tabStateSchema>;

const DEFAULT_TAB_STATE: TabState = {
  scope: null,
  selectedTurnKey: null,
  selectedFilePath: null,
  viewMode: "net",
  fileListMode: "tree",
  wrap: null,
  filesExpanded: true,
};

function resolvedStats(file: FileDiffEntry, viewMode: "net" | "edits") {
  if (viewMode === "net" && file.netHunks !== undefined) {
    return {
      added: file.netAdded ?? file.added,
      removed: file.netRemoved ?? file.removed,
      isNet: true,
    };
  }
  return { added: file.added, removed: file.removed, isNet: false };
}

export function SessionDiffPanel({
  params,
  revision,
  tab,
  theme,
  layout,
}: PluginAgentPanelProps) {
  const t = useT();
  const toast = useToast();
  const c = theme.colors;

  const agent = useAgent(params.agentId, (a) => ({
    cwd: a.cwd,
    status: a.status,
    title: a.title,
  }));
  const settings = useSettings(sessionDiffSettings);
  const [tabState, setTabState] = useTabState(tab, tabStateSchema, DEFAULT_TAB_STATE);
  const [panelWidth, setPanelWidth] = useState(0);
  const [collapsedDirs, setCollapsedDirs] = useState<ReadonlySet<string>>(() => new Set());

  const tabStateRef = useRef(tabState);
  tabStateRef.current = tabState;

  useEffect(() => {
    if (settings.status === "ready") {
      setConfiguredDefaultScope(settings.values.defaultScope);
    }
  }, [settings]);

  const subscribeAgentFocus = useMemo(
    () => (listener: () => void) => subscribeFocus(params.agentId, listener),
    [params.agentId],
  );
  const focus = useSyncExternalStore(
    subscribeAgentFocus,
    () => getFocus(params.agentId),
  );
  const appliedSeqRef = useRef(0);

  const { changes, loading, loadingMore, hasOlder, error, refresh, loadOlder } =
    useSessionChanges(params.agentId, agent?.cwd ?? "");

  // Apply explicit navigation requests (from clicking a TurnCard file, pill, or /diff) once timeline data settles.
  useEffect(() => {
    if (!focus || focus.seq <= appliedSeqRef.current) return;
    if (loading && changes.turns.length === 0) return;

    const matchedTurn =
      focus.scope === "turn"
        ? (focus.turnId
            ? changes.turns.findLast((turn) => turn.turnId === focus.turnId)
            : undefined) ??
          (focus.anchorCallId
            ? changes.turns.findLast((turn) => turn.anchorCallId === focus.anchorCallId)
            : undefined) ??
          (focus.turnHint
            ? changes.turns.findLast((turn) => turn.promptPreview === focus.turnHint)
            : undefined) ??
          changes.turns.at(-1)
        : undefined;

    appliedSeqRef.current = focus.seq;
    setTabState({
      ...tabStateRef.current,
      scope: focus.scope === "session" ? "session" : "last-turn",
      selectedTurnKey:
        focus.scope === "turn"
          ? (matchedTurn?.key ?? null)
          : tabStateRef.current.selectedTurnKey,
      selectedFilePath: focus.filePath ?? null,
      filesExpanded: true,
    });
  }, [focus, revision, loading, changes.turns, setTabState]);

  const settingsDefaultScope =
    settings.status === "ready" ? settings.values.defaultScope : "last-turn";
  const effectiveScope = tabState.scope ?? settingsDefaultScope;
  const wrap =
    tabState.wrap ?? (settings.status === "ready" ? settings.values.diffWrap : false);

  const activeTurnIndex = useMemo(() => {
    if (!changes.turns.length) return -1;
    if (tabState.selectedTurnKey) {
      const idx = changes.turns.findIndex((turn) => turn.key === tabState.selectedTurnKey);
      if (idx >= 0) return idx;
    }
    return changes.turns.length - 1;
  }, [changes.turns, tabState.selectedTurnKey]);

  const activeTurn = activeTurnIndex >= 0 ? changes.turns[activeTurnIndex] : undefined;
  const activeFiles =
    effectiveScope === "last-turn" ? (activeTurn?.files ?? []) : changes.sessionFiles;

  const activeFile = useMemo(
    () =>
      (tabState.selectedFilePath
        ? activeFiles.find(
            (f) =>
              f.fullPath === tabState.selectedFilePath ||
              f.path === tabState.selectedFilePath,
          )
        : undefined) ?? activeFiles[0],
    [activeFiles, tabState.selectedFilePath],
  );

  const fileTree = useMemo(() => buildFileTree(activeFiles), [activeFiles]);
  const flatTreeRows = useMemo(
    () => flattenFileTree(fileTree, collapsedDirs),
    [fileTree, collapsedDirs],
  );

  // Ensure ancestor directories are expanded when selection jumps to a file in tree mode.
  const activeFullPath = activeFile?.fullPath;
  useEffect(() => {
    if (!activeFullPath) return;
    const ancestors = ancestorDirKeysForFile(fileTree, activeFullPath);
    if (!ancestors.length) return;
    setCollapsedDirs((prev) => {
      let changed = false;
      for (const dirKey of ancestors) {
        if (prev.has(dirKey)) {
          changed = true;
          break;
        }
      }
      if (!changed) return prev;
      const next = new Set(prev);
      for (const dirKey of ancestors) next.delete(dirKey);
      return next;
    });
  }, [activeFullPath, fileTree]);

  let scopeAdded = 0;
  let scopeRemoved = 0;
  for (const f of activeFiles) {
    const st = resolvedStats(f, tabState.viewMode);
    scopeAdded += st.added;
    scopeRemoved += st.removed;
  }

  const handleCopyAll = () => {
    const text = activeFiles
      .map((f) => {
        const hunks =
          tabState.viewMode === "net" && f.netHunks
            ? f.netHunks
            : f.edits.flatMap((e) => e.hunks);
        return formatUnifiedDiff(f.path, hunks);
      })
      .join("\n\n");
    if (!text) return;
    void copyText(text).then(
      () => toast.show(t("panel.copied"), { variant: "success" }),
      () => toast.error(t("panel.copyFailed")),
    );
  };

  const handleCopyActiveFile = (file: FileDiffEntry, showNet: boolean) => {
    const hunks =
      showNet && file.netHunks
        ? file.netHunks
        : file.edits.flatMap((e) => e.hunks);
    if (!hunks.length) return;
    void copyText(formatUnifiedDiff(file.path, hunks)).then(
      () => toast.show(t("panel.copied"), { variant: "success" }),
      () => toast.error(t("panel.copyFailed")),
    );
  };

  const toggleDir = (dirKey: string) => {
    setCollapsedDirs((prev) => {
      const next = new Set(prev);
      if (next.has(dirKey)) {
        next.delete(dirKey);
      } else {
        next.add(dirKey);
      }
      return next;
    });
  };

  const wide = !layout.compact && panelWidth >= 700;

  const listFileRow = (f: FileDiffEntry) => {
    const selected = activeFile?.fullPath === f.fullPath;
    const cut = f.path.lastIndexOf("/") + 1;
    const stats = resolvedStats(f, tabState.viewMode);
    return (
      <Pressable
        key={f.fullPath}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() =>
          setTabState({
            ...tabState,
            selectedFilePath: f.fullPath,
          })
        }
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 6,
          backgroundColor: selected
            ? alpha(c.accent, 0.14)
            : pressed
              ? c.surface2
              : "transparent",
          borderWidth: 1,
          borderColor: selected ? alpha(c.accent, 0.45) : "transparent",
        })}
      >
        <Icon
          name={f.isNew ? "FilePlus2" : "FileDiff"}
          size={13}
          color={selected ? c.accent : c.foregroundMuted}
        />
        <Text
          {...PMONO}
          numberOfLines={1}
          ellipsizeMode="head"
          style={{
            fontFamily: MONO_FONT,
            fontSize: 12,
            color: c.foreground,
            fontWeight: selected ? "600" : "400",
            flexShrink: 1,
          }}
        >
          <Text style={{ color: c.foregroundMuted }}>{f.path.slice(0, cut)}</Text>
          {f.path.slice(cut)}
        </Text>
        {f.edits.length > 1 ? (
          <Text style={{ fontSize: 10, color: c.foregroundMuted }}>
            ×{f.edits.length}
          </Text>
        ) : null}
        <View style={{ flex: 1 }} />
        <StatBadges added={stats.added} removed={stats.removed} theme={theme} compact />
      </Pressable>
    );
  };

  const treeRow = (row: FlatTreeRow) => {
    if (row.kind === "dir") {
      return (
        <Pressable
          key={`dir:${row.key}`}
          accessibilityRole="button"
          accessibilityState={{ expanded: !row.collapsed }}
          onPress={() => toggleDir(row.key)}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingLeft: 8 + row.depth * 14,
            paddingRight: 10,
            paddingVertical: 5,
            borderRadius: 6,
            backgroundColor: pressed ? c.surface2 : "transparent",
          })}
        >
          <Icon
            name={row.collapsed ? "ChevronRight" : "ChevronDown"}
            size={12}
            color={c.foregroundMuted}
          />
          <Icon name="Folder" size={13} color={c.foregroundMuted} />
          <Text
            {...PMONO}
            numberOfLines={1}
            ellipsizeMode="middle"
            style={{
              fontFamily: MONO_FONT,
              fontSize: 12,
              fontWeight: "500",
              color: c.foregroundMuted,
              flexShrink: 1,
            }}
          >
            {row.name}
          </Text>
          {row.collapsed ? (
            <View
              style={{
                paddingHorizontal: 5,
                paddingVertical: 1,
                borderRadius: 4,
                backgroundColor: c.surface2,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontVariant: ["tabular-nums"],
                  color: c.foregroundMuted,
                }}
              >
                {row.fileCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      );
    }

    const f = row.file;
    const selected = activeFile?.fullPath === f.fullPath;
    const stats = resolvedStats(f, tabState.viewMode);

    return (
      <Pressable
        key={`file:${f.fullPath}`}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() =>
          setTabState({
            ...tabState,
            selectedFilePath: f.fullPath,
          })
        }
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingLeft: 20 + row.depth * 14,
          paddingRight: 10,
          paddingVertical: 6,
          borderRadius: 6,
          backgroundColor: selected
            ? alpha(c.accent, 0.14)
            : pressed
              ? c.surface2
              : "transparent",
          borderWidth: 1,
          borderColor: selected ? alpha(c.accent, 0.45) : "transparent",
        })}
      >
        <Icon
          name={f.isNew ? "FilePlus2" : "FileDiff"}
          size={13}
          color={selected ? c.accent : c.foregroundMuted}
        />
        <Text
          {...PMONO}
          numberOfLines={1}
          ellipsizeMode="tail"
          style={{
            fontFamily: MONO_FONT,
            fontSize: 12,
            color: c.foreground,
            fontWeight: selected ? "600" : "400",
            flexShrink: 1,
          }}
        >
          {row.name}
        </Text>
        {f.edits.length > 1 ? (
          <Text style={{ fontSize: 10, color: c.foregroundMuted }}>
            ×{f.edits.length}
          </Text>
        ) : null}
        <View style={{ flex: 1 }} />
        <StatBadges added={stats.added} removed={stats.removed} theme={theme} compact />
      </Pressable>
    );
  };

  const renderFileListHeader = (collapsible: boolean) => (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderBottomWidth: !collapsible || tabState.filesExpanded ? 1 : 0,
        borderBottomColor: alpha(c.border, 0.55),
        backgroundColor: c.surface1,
      }}
    >
      {collapsible ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("panel.toggleFiles")}
          accessibilityState={{ expanded: tabState.filesExpanded }}
          onPress={() =>
            setTabState({
              ...tabState,
              filesExpanded: !tabState.filesExpanded,
            })
          }
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            flex: 1,
            paddingVertical: 2,
          }}
        >
          <Icon
            name={tabState.filesExpanded ? "ChevronDown" : "ChevronRight"}
            size={13}
            color={c.foregroundMuted}
          />
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: c.foregroundMuted,
            }}
          >
            {t("panel.fileCount", { n: activeFiles.length })}
          </Text>
        </Pressable>
      ) : (
        <Text
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: c.foregroundMuted,
          }}
        >
          {t("panel.fileCount", { n: activeFiles.length })}
        </Text>
      )}

      <View
        style={{
          flexDirection: "row",
          padding: 2,
          borderRadius: 7,
          backgroundColor: c.surface2,
        }}
      >
        {(["tree", "list"] as const).map((mode) => {
          const on = tabState.fileListMode === mode;
          return (
            <Pressable
              key={mode}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setTabState({ ...tabState, fileListMode: mode })}
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 5,
                backgroundColor: on ? c.surface0 : "transparent",
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: on ? "600" : "400",
                  color: on ? c.foreground : c.foregroundMuted,
                }}
              >
                {t(mode === "tree" ? "panel.viewTree" : "panel.viewList")}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const renderFileItems = () =>
    tabState.fileListMode === "tree"
      ? flatTreeRows.map(treeRow)
      : activeFiles.map(listFileRow);

  const renderDiffArea = () => {
    if (!activeFile) {
      return (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            backgroundColor: c.surface0,
          }}
        >
          <Text style={{ fontSize: 13, color: c.foregroundMuted }}>
            {effectiveScope === "last-turn" ? t("panel.emptyTurn") : t("panel.selectFile")}
          </Text>
        </View>
      );
    }

    const canNetDiff = activeFile.netHunks !== undefined && activeFile.edits.length > 1;
    const showNet = canNetDiff && tabState.viewMode === "net";
    const activeStats = resolvedStats(activeFile, tabState.viewMode);
    const singlePlainEdit = !showNet && activeFile.edits.length === 1;
    const pathCut = activeFile.path.lastIndexOf("/") + 1;

    return (
      <View style={{ flex: 1, backgroundColor: c.surface0 }}>
        {/* Pinned diff header */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 14,
            paddingVertical: 9,
            borderBottomWidth: 1,
            borderBottomColor: alpha(c.border, 0.75),
            backgroundColor: c.surface0,
          }}
        >
          <Icon
            name={activeFile.isNew ? "FilePlus2" : "FileDiff"}
            size={14}
            color={c.accent}
          />
          <Text
            {...PMONO}
            selectable
            style={{
              fontFamily: MONO_FONT,
              fontSize: 12,
              fontWeight: "600",
              color: c.foreground,
              flexShrink: 1,
            }}
          >
            <Text style={{ color: c.foregroundMuted, fontWeight: "400" }}>
              {activeFile.path.slice(0, pathCut)}
            </Text>
            {activeFile.path.slice(pathCut)}
          </Text>
          <StatBadges
            added={activeStats.added}
            removed={activeStats.removed}
            theme={theme}
            compact
          />
          {activeFile.isNew ? (
            <View
              style={{
                paddingHorizontal: 5,
                paddingVertical: 1,
                borderRadius: 4,
                backgroundColor: alpha(c.statusSuccess, 0.16),
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "600", color: c.statusSuccess }}>
                {t("panel.newBadge")}
              </Text>
            </View>
          ) : null}
          <View style={{ flex: 1 }} />
          {canNetDiff ? (
            <View
              style={{
                flexDirection: "row",
                padding: 2,
                borderRadius: 7,
                backgroundColor: c.surface2,
              }}
            >
              {(["net", "edits"] as const).map((mode) => {
                const on = tabState.viewMode === mode;
                return (
                  <Pressable
                    key={mode}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setTabState({ ...tabState, viewMode: mode })}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 5,
                      backgroundColor: on ? c.surface0 : "transparent",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: on ? "600" : "400",
                        color: on ? c.foreground : c.foregroundMuted,
                      }}
                    >
                      {t(mode === "net" ? "panel.netDiff" : "panel.perEdit")}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {singlePlainEdit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("panel.copy")}
              onPress={() => handleCopyActiveFile(activeFile, false)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: 7,
                paddingVertical: 3,
                borderRadius: 6,
                backgroundColor: pressed ? c.surface2 : "transparent",
                borderWidth: 1,
                borderColor: alpha(c.border, 0.65),
              })}
            >
              <Icon name="Copy" size={12} color={c.foregroundMuted} />
              <Text style={{ fontSize: 11, color: c.foregroundMuted }}>
                {t("panel.copy")}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 12, gap: 10 }}
        >
          {showNet && activeFile.netHunks ? (
            <DiffView
              theme={theme}
              hunks={activeFile.netHunks}
              displayPath={activeFile.path}
              wrap={wrap}
              heading={`${t("panel.netDiff")} · ${t("panel.editCount", { n: activeFile.edits.length })}`}
              showCopy
            />
          ) : (
            activeFile.edits.map((edit, idx) => (
              <DiffView
                key={edit.callId}
                theme={theme}
                hunks={edit.hunks}
                displayPath={activeFile.path}
                wrap={wrap}
                heading={
                  activeFile.edits.length > 1
                    ? t(edit.kind === "write" ? "panel.writeHeading" : "panel.editHeading", {
                        i: idx + 1,
                        t: edit.turnNumber,
                      })
                    : undefined
                }
                showCopy={!singlePlainEdit}
              />
            ))
          )}
        </ScrollView>
      </View>
    );
  };

  return (
    <View
      onLayout={(e) => setPanelWidth(e.nativeEvent.layout.width)}
      style={{ flex: 1, backgroundColor: c.surface0 }}
    >
      {loading && !changes.turns.length ? (
        <View style={{ flex: 1, backgroundColor: c.surface0 }}>
          <Loading />
        </View>
      ) : (
        <>
          {/* Top toolbar */}
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 10,
              gap: 8,
              borderBottomWidth: 1,
              borderBottomColor: alpha(c.border, 0.85),
              backgroundColor: c.surface1,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <View
                style={{
                  flexDirection: "row",
                  padding: 2,
                  borderRadius: 8,
                  backgroundColor: c.surface2,
                }}
              >
                {(["last-turn", "session"] as const).map((scope) => {
                  const on = effectiveScope === scope;
                  return (
                    <Pressable
                      key={scope}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => setTabState({ ...tabState, scope })}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 6,
                        backgroundColor: on ? c.surface0 : "transparent",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: on ? "600" : "400",
                          color: on ? c.foreground : c.foregroundMuted,
                        }}
                      >
                        {t(scope === "last-turn" ? "scope.lastTurn" : "scope.session")}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {activeFiles.length > 0 ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={{ fontSize: 12, color: c.foregroundMuted }}>
                    {t("panel.fileCount", { n: activeFiles.length })}
                  </Text>
                  <StatBadges added={scopeAdded} removed={scopeRemoved} theme={theme} compact />
                </View>
              ) : null}

              <View style={{ flex: 1 }} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(wrap ? "panel.wrap" : "panel.scroll")}
                onPress={() => setTabState({ ...tabState, wrap: !wrap })}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: 7,
                  paddingVertical: 4,
                  borderRadius: 6,
                  backgroundColor: wrap
                    ? alpha(c.accent, 0.14)
                    : pressed
                      ? c.surface2
                      : "transparent",
                  borderWidth: 1,
                  borderColor: wrap ? alpha(c.accent, 0.45) : alpha(c.border, 0.6),
                })}
              >
                <Icon
                  name="WrapText"
                  size={12}
                  color={wrap ? c.accent : c.foregroundMuted}
                />
                <Text style={{ fontSize: 11, color: wrap ? c.accent : c.foregroundMuted }}>
                  {t(wrap ? "panel.wrap" : "panel.scroll")}
                </Text>
              </Pressable>

              {activeFiles.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("panel.copyAll")}
                  onPress={handleCopyAll}
                  style={({ pressed }) => ({
                    padding: 5,
                    borderRadius: 6,
                    backgroundColor: pressed ? c.surface2 : "transparent",
                  })}
                >
                  <Icon name="Copy" size={14} color={c.foregroundMuted} />
                </Pressable>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("panel.refresh")}
                onPress={refresh}
                style={({ pressed }) => ({
                  padding: 5,
                  borderRadius: 6,
                  backgroundColor: pressed ? c.surface2 : "transparent",
                })}
              >
                <Icon name="RefreshCw" size={14} color={c.foregroundMuted} />
              </Pressable>
            </View>

            {/* Turn navigator row when viewing per-turn */}
            {effectiveScope === "last-turn" && changes.turns.length > 0 && activeTurn ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingTop: 2,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("panel.prevTurn")}
                  disabled={activeTurnIndex <= 0}
                  onPress={() => {
                    const prev = changes.turns[activeTurnIndex - 1];
                    if (prev) {
                      setTabState({
                        ...tabState,
                        selectedTurnKey: prev.key,
                        selectedFilePath: null,
                      });
                    }
                  }}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: c.surface2,
                    opacity: activeTurnIndex <= 0 ? 0.35 : 1,
                  }}
                >
                  <Icon name="ChevronLeft" size={14} color={c.foreground} />
                </Pressable>

                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={{ fontSize: 11, fontWeight: "600", color: c.foreground }}>
                      {t("panel.turnIndex", {
                        k: activeTurnIndex + 1,
                        n: changes.turns.length,
                      })}
                    </Text>
                    {activeTurn.promptPreview ? (
                      <Text
                        style={{ fontSize: 11, color: c.foregroundMuted, flex: 1 }}
                        numberOfLines={1}
                      >
                        {activeTurn.promptPreview}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("panel.nextTurn")}
                  disabled={activeTurnIndex >= changes.turns.length - 1}
                  onPress={() => {
                    const next = changes.turns[activeTurnIndex + 1];
                    if (next) {
                      setTabState({
                        ...tabState,
                        selectedTurnKey: next.key,
                        selectedFilePath: null,
                      });
                    }
                  }}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: c.surface2,
                    opacity: activeTurnIndex >= changes.turns.length - 1 ? 0.35 : 1,
                  }}
                >
                  <Icon name="ChevronRight" size={14} color={c.foreground} />
                </Pressable>
              </View>
            ) : null}

            {hasOlder ? (
              <Pressable
                accessibilityRole="button"
                disabled={loadingMore}
                onPress={loadOlder}
                style={{
                  alignSelf: "flex-start",
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                  backgroundColor: c.surface2,
                  opacity: loadingMore ? 0.6 : 1,
                }}
              >
                <Text style={{ fontSize: 11, color: c.foregroundMuted }}>
                  {t(loadingMore ? "panel.loadingOlder" : "panel.loadOlder")}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {error ? (
            <View
              style={{
                margin: 12,
                padding: 12,
                borderRadius: 8,
                backgroundColor: alpha(c.statusDanger, 0.12),
                borderWidth: 1,
                borderColor: alpha(c.statusDanger, 0.4),
              }}
            >
              <Text style={{ fontSize: 12, color: c.statusDanger }}>
                {t("panel.errorLoad")} ({error})
              </Text>
            </View>
          ) : null}

          {!changes.turns.length && !error ? (
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                padding: 28,
                gap: 8,
              }}
            >
              <Icon name="FileDiff" size={28} color={c.foregroundMuted} />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: c.foreground,
                  textAlign: "center",
                }}
              >
                {t("panel.emptySessionTitle")}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 18,
                  color: c.foregroundMuted,
                  textAlign: "center",
                  maxWidth: 280,
                }}
              >
                {t("panel.emptySessionHint")}
              </Text>
            </View>
          ) : wide ? (
            <View style={{ flex: 1, flexDirection: "row" }}>
              <View
                style={{
                  width: 280,
                  borderRightWidth: 1,
                  borderRightColor: alpha(c.border, 0.9),
                  backgroundColor: c.surface1,
                }}
              >
                {renderFileListHeader(false)}
                <ScrollView
                  style={{ flex: 1 }}
                  contentContainerStyle={{ padding: 8, gap: 2 }}
                >
                  {renderFileItems()}
                </ScrollView>
              </View>
              <View style={{ flex: 1 }}>{renderDiffArea()}</View>
            </View>
          ) : (
            <View style={{ flex: 1 }}>
              {activeFiles.length > 0 ? (
                <>
                  <View style={{ backgroundColor: c.surface1 }}>
                    {renderFileListHeader(true)}
                    {tabState.filesExpanded ? (
                      <ScrollView
                        style={{ maxHeight: 224 }}
                        contentContainerStyle={{ padding: 8, gap: 2 }}
                        nestedScrollEnabled
                      >
                        {renderFileItems()}
                      </ScrollView>
                    ) : null}
                  </View>
                  {/* Distinct structural separator between file list and diff pane */}
                  <View
                    style={{
                      height: 6,
                      backgroundColor: alpha(c.surface2, 0.9),
                      borderTopWidth: 1,
                      borderBottomWidth: 1,
                      borderColor: alpha(c.border, 0.9),
                    }}
                  />
                </>
              ) : null}
              {renderDiffArea()}
            </View>
          )}

          {/* Subtle footer note */}
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderTopWidth: 1,
              borderTopColor: alpha(c.border, 0.55),
              backgroundColor: c.surface1,
            }}
          >
            <Text style={{ fontSize: 11, color: c.foregroundMuted }} numberOfLines={1}>
              {t("panel.footerNote")}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}
