import { useSettings, type PluginSurfaceProps } from "@getpaseo/plugin/client";
import {
  Loading,
  ScrollView,
  SettingsCard,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { Text, View } from "react-native";
import {
  sessionDiffSettings,
  type SessionDiffSettings,
  type TurnCardMaxRows,
} from "../shared/contracts";
import { useT } from "./i18n";
import { setConfiguredDefaultScope, setConfiguredTurnCardPrefs } from "./store";

export function SettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const t = useT();
  const settings = useSettings(sessionDiffSettings);
  const c = theme.colors;

  if (settings.status === "loading") {
    return (
      <View style={{ flex: 1, backgroundColor: c.surface0 }}>
        <Loading />
      </View>
    );
  }

  if (settings.status !== "ready") {
    return (
      <View style={{ flex: 1, backgroundColor: c.surface0, padding: 20 }}>
        <Text style={{ fontSize: 13, color: c.statusDanger }}>{settings.error}</Text>
      </View>
    );
  }

  const update = (patch: Partial<SessionDiffSettings>) => {
    const next = { ...settings.values, ...patch };
    if (patch.defaultScope !== undefined) {
      setConfiguredDefaultScope(patch.defaultScope);
    }
    if (
      patch.turnCardDefaultCollapsed !== undefined ||
      patch.turnCardMaxRows !== undefined
    ) {
      setConfiguredTurnCardPrefs({
        defaultCollapsed: next.turnCardDefaultCollapsed,
        maxRows: next.turnCardMaxRows,
      });
    }
    void settings.save(next, settings.revision);
  };

  const maxRowOptions: Array<{ value: TurnCardMaxRows; label: string }> = [
    { value: "3", label: t("settings.turnCardMaxRows.rows", { n: 3 }) },
    { value: "5", label: t("settings.turnCardMaxRows.rows", { n: 5 }) },
    { value: "8", label: t("settings.turnCardMaxRows.rows", { n: 8 }) },
    { value: "12", label: t("settings.turnCardMaxRows.rows", { n: 12 }) },
    { value: "all", label: t("settings.turnCardMaxRows.all") },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.surface0 }}
      contentContainerStyle={{
        padding: layout.compact ? 16 : 24,
        gap: 16,
      }}
    >
      <SettingsSection title={t("settings.section.turnCard")}>
        <SettingsCard>
          <SettingsSwitch
            label={t("settings.showTurnCard.label")}
            hint={t("settings.showTurnCard.hint")}
            value={settings.values.showTurnCard}
            error={settings.saveError}
            onValueChange={(showTurnCard) => update({ showTurnCard })}
          />
          <SettingsSwitch
            label={t("settings.turnCardDefaultCollapsed.label")}
            hint={t("settings.turnCardDefaultCollapsed.hint")}
            value={settings.values.turnCardDefaultCollapsed}
            disabled={!settings.values.showTurnCard}
            onValueChange={(turnCardDefaultCollapsed) =>
              update({ turnCardDefaultCollapsed })
            }
          />
          <SettingsSelect
            label={t("settings.turnCardMaxRows.label")}
            hint={t("settings.turnCardMaxRows.hint")}
            value={settings.values.turnCardMaxRows}
            disabled={!settings.values.showTurnCard}
            options={maxRowOptions}
            onValueChange={(turnCardMaxRows) => update({ turnCardMaxRows })}
          />
        </SettingsCard>
      </SettingsSection>

      <SettingsSection title={t("settings.section.panel")}>
        <SettingsCard>
          <SettingsSelect
            label={t("settings.defaultScope.label")}
            hint={t("settings.defaultScope.hint")}
            value={settings.values.defaultScope}
            options={[
              { value: "last-turn", label: t("settings.defaultScope.lastTurn") },
              { value: "session", label: t("settings.defaultScope.session") },
            ]}
            onValueChange={(defaultScope) => update({ defaultScope })}
          />
          <SettingsSwitch
            label={t("settings.diffWrap.label")}
            hint={t("settings.diffWrap.hint")}
            value={settings.values.diffWrap}
            onValueChange={(diffWrap) => update({ diffWrap })}
          />
        </SettingsCard>
      </SettingsSection>
    </ScrollView>
  );
}
