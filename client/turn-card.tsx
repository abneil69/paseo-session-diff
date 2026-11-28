import {
  useAgent,
  useSettings,
  type PluginTimelineItemProps,
} from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useState, useSyncExternalStore } from "react";
import { Pressable, Text, View } from "react-native";
import { sessionDiffSettings, type TurnCardData } from "../shared/contracts";
import { alpha } from "./color";
import { MONO_FONT, PMONO, StatBadges } from "./diff-view";
import { useT } from "./i18n";
import {
  getConfiguredTurnCardPrefs,
  openAgentDiff,
  subscribeTurnCardPrefs,
} from "./store";

export function TurnCard({
  agentId,
  item,
  theme,
  layout,
}: PluginTimelineItemProps<TurnCardData>) {
  const t = useT();
  const workspaceId = useAgent(agentId, (a) => a.workspaceId);
  const settings = useSettings(sessionDiffSettings);
  const fallbackPrefs = useSyncExternalStore(
    subscribeTurnCardPrefs,
    getConfiguredTurnCardPrefs,
  );

  const defaultCollapsed =
    settings.status === "ready"
      ? settings.values.turnCardDefaultCollapsed
      : fallbackPrefs.defaultCollapsed;
  const maxRowsSetting =
    settings.status === "ready"
      ? settings.values.turnCardMaxRows
      : fallbackPrefs.maxRows;

  const [openOverride, setOpenOverride] = useState<boolean | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [hoveredHeader, setHoveredHeader] = useState(false);
  const [hoveredFile, setHoveredFile] = useState<string | null>(null);

  const open = openOverride ?? !defaultCollapsed;

  const c = theme.colors;
  const { files, turnId, turnHint, anchorCallId } = item.data;

  const maxRows =
    maxRowsSetting === "all" ? Number.POSITIVE_INFINITY : Number(maxRowsSetting);
  const hiddenCount = showAll ? 0 : Math.max(0, files.length - maxRows);
  const visibleFiles = hiddenCount > 0 ? files.slice(0, maxRows) : files;

  let totalAdded = 0;
  let totalRemoved = 0;
  for (const f of files) {
    totalAdded += f.added;
    totalRemoved += f.removed;
  }

  const toggleOpen = () => {
    const next = !open;
    setOpenOverride(next);
    if (!next) setShowAll(false);
  };

  const openPanelFor = (filePath?: string) => {
    openAgentDiff({
      workspaceId,
      agentId,
      scope: "turn",
      turnId,
      anchorCallId,
      turnHint,
      filePath,
    });
  };

  return (
    <View style={{ marginVertical: -2 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={toggleOpen}
          onHoverIn={() => setHoveredHeader(true)}
          onHoverOut={() => setHoveredHeader(false)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            minHeight: 26,
            paddingHorizontal: 4,
            paddingVertical: 3,
            borderRadius: 6,
            backgroundColor: hoveredHeader ? alpha(c.surface1, 0.9) : "transparent",
            opacity: hoveredHeader || open ? 1 : 0.9,
            flexShrink: 1,
          }}
        >
          <View style={{ width: 18, alignItems: "center", justifyContent: "center" }}>
            <Icon name="FileDiff" size={14} color={c.accent} />
          </View>
          <Text style={{ fontSize: 12, fontWeight: "500", color: c.foreground }}>
            {t("panel.fileCount", { n: files.length })}
          </Text>
          <StatBadges added={totalAdded} removed={totalRemoved} theme={theme} compact />
          <Icon
            name={open ? "ChevronDown" : "ChevronRight"}
            size={12}
            color={c.foregroundMuted}
          />
        </Pressable>

        {workspaceId ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("card.openPanel")}
            onPress={() => openPanelFor(files[0]?.fullPath)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: 7,
              paddingVertical: 3,
              borderRadius: 6,
              backgroundColor: pressed ? c.surface2 : alpha(c.surface1, 0.8),
              borderWidth: 1,
              borderColor: alpha(c.border, 0.6),
            })}
          >
            <Icon name="PanelsTopLeft" size={12} color={c.foregroundMuted} />
            {!layout.compact ? (
              <Text style={{ fontSize: 11, color: c.foregroundMuted }}>
                {t("card.openPanel")}
              </Text>
            ) : null}
          </Pressable>
        ) : null}
      </View>

      {open ? (
        <View
          style={{
            marginLeft: 12,
            marginTop: 4,
            paddingLeft: 12,
            borderLeftWidth: 1,
            borderLeftColor: alpha(c.border, 0.65),
            gap: 2,
          }}
        >
          {visibleFiles.map((f) => {
            const cut = f.path.lastIndexOf("/") + 1;
            const hovered = hoveredFile === f.fullPath;
            return (
              <Pressable
                key={f.fullPath}
                accessibilityRole="button"
                accessibilityLabel={f.path}
                onPress={() => openPanelFor(f.fullPath)}
                onHoverIn={() => setHoveredFile(f.fullPath)}
                onHoverOut={() => setHoveredFile((prev) => (prev === f.fullPath ? null : prev))}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  minHeight: 26,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 6,
                  backgroundColor: pressed
                    ? c.surface2
                    : hovered
                      ? alpha(c.surface1, 0.95)
                      : "transparent",
                })}
              >
                <Text
                  {...PMONO}
                  numberOfLines={1}
                  ellipsizeMode="head"
                  style={{
                    fontFamily: MONO_FONT,
                    fontSize: 12,
                    lineHeight: 18,
                    color: c.foreground,
                    flexShrink: 1,
                  }}
                >
                  <Text style={{ color: c.foregroundMuted }}>{f.path.slice(0, cut)}</Text>
                  {f.path.slice(cut)}
                </Text>
                {f.isNew ? (
                  <View
                    style={{
                      paddingHorizontal: 5,
                      paddingVertical: 1,
                      borderRadius: 4,
                      backgroundColor: alpha(c.statusSuccess, 0.16),
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "600",
                        color: c.statusSuccess,
                      }}
                    >
                      {t("panel.newBadge")}
                    </Text>
                  </View>
                ) : null}
                {f.edits > 1 ? (
                  <Text style={{ fontSize: 11, color: c.foregroundMuted }}>
                    ×{f.edits}
                  </Text>
                ) : null}
                <View style={{ flex: 1 }} />
                <StatBadges added={f.added} removed={f.removed} theme={theme} compact />
                <Icon name="ChevronRight" size={12} color={c.foregroundMuted} />
              </Pressable>
            );
          })}

          {hiddenCount > 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAll(true)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                alignSelf: "flex-start",
                marginTop: 2,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
                backgroundColor: pressed ? c.surface2 : alpha(c.surface1, 0.75),
              })}
            >
              <Icon name="ChevronDown" size={12} color={c.foregroundMuted} />
              <Text style={{ fontSize: 11, color: c.foregroundMuted }}>
                {t("card.showMore", { n: hiddenCount })}
              </Text>
            </Pressable>
          ) : showAll && files.length > maxRows ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAll(false)}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                alignSelf: "flex-start",
                marginTop: 2,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
                backgroundColor: pressed ? c.surface2 : alpha(c.surface1, 0.75),
              })}
            >
              <Icon name="ChevronUp" size={12} color={c.foregroundMuted} />
              <Text style={{ fontSize: 11, color: c.foregroundMuted }}>
                {t("card.showFewer", { n: maxRows })}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
