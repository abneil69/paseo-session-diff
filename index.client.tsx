import type { PluginButtonRegistration, PluginClientContext } from "@getpaseo/plugin/client";
import { SessionDiffPanel } from "./client/diff-panel";
import { followLocale, t } from "./client/i18n";
import { SettingsScreen } from "./client/settings-screen";
import {
  bindOpenPanel,
  clearStore,
  getAgentFileCount,
  openAgentDiff,
  setConfiguredDefaultScope,
  setConfiguredTurnCardPrefs,
  subscribeAgentFileCounts,
} from "./client/store";
import { TurnCard } from "./client/turn-card";
import {
  getSettings,
  PANEL_ID,
  TURN_CARD_KIND,
  TURN_CARD_VERSION,
  turnCardSchema,
} from "./shared/contracts";

export default function contribute(client: PluginClientContext) {
  const lifetime = new AbortController();
  const unbindOpenPanel = bindOpenPanel((id, opts) => client.openPanel(id, opts));

  client
    .rpc(getSettings, {})
    .then((saved) => {
      if (!lifetime.signal.aborted) {
        setConfiguredDefaultScope(saved.defaultScope);
        setConfiguredTurnCardPrefs({
          defaultCollapsed: saved.turnCardDefaultCollapsed,
          maxRows: saved.turnCardMaxRows,
        });
      }
    })
    .catch((error: unknown) => {
      console.warn("[paseo-session-diff] Couldn't load initial settings", error);
    });

  const removePanel = client.addAgentPanel({
    id: PANEL_ID,
    title: "Session Diff",
    icon: "FileDiff",
    locations: ["workspace"],
    Component: SessionDiffPanel,
  });

  const removeRenderer = client.addTimelineRenderer({
    kind: TURN_CARD_KIND,
    version: TURN_CARD_VERSION,
    schema: turnCardSchema,
    Component: TurnCard,
  });

  const removeSettings = client.addSettingsScreen({
    id: "settings",
    title: "Session Diff",
    icon: "FileDiff",
    Component: SettingsScreen,
  });

  let removeCommands: Array<() => void> = [];
  const registerCommands = () => {
    removeCommands.forEach((fn) => fn());
    removeCommands = [
      client.addCommandCenterItem({
        id: "open-session-diff",
        title: t("command.open"),
        icon: "FileDiff",
        keywords: ["diff", "changes", "turn", "session"],
        context: "agent",
        onSelect: ({ agent, workspace }) => {
          openAgentDiff({ workspaceId: workspace.id, agentId: agent.id });
        },
      }),
      client.addCommandCenterItem({
        id: "open-full-session-diff",
        title: t("command.openSession"),
        icon: "FileDiff",
        keywords: ["diff", "session", "all changes"],
        context: "agent",
        onSelect: ({ agent, workspace }) => {
          openAgentDiff({
            workspaceId: workspace.id,
            agentId: agent.id,
            scope: "session",
          });
        },
      }),
      client.addSlashCommand({
        name: "diff",
        description: t("slash.description"),
        argumentHint: "[session|turn]",
        context: "agent",
        onSubmit: ({ args, agent, workspace }) => {
          const arg = args.trim().toLowerCase();
          openAgentDiff({
            workspaceId: workspace.id,
            agentId: agent.id,
            scope:
              arg === "session"
                ? "session"
                : arg === "turn"
                  ? "turn"
                  : undefined,
          });
        },
      }),
    ];
  };

  const pills = new Map<string, PluginButtonRegistration>();
  const pillMeta = new Map<string, string>();

  const pillLabelFor = (agentId: string) => {
    const count = getAgentFileCount(agentId);
    return count !== undefined && count > 0
      ? t("pill.labelWithCount", { n: count })
      : t("pill.label");
  };

  const updateAllPills = () => {
    for (const [agentId, pill] of pills) {
      pill.update({ title: t("pill.title"), label: pillLabelFor(agentId) });
    }
  };

  const registerPill = (agent: {
    id: string;
    workspaceId?: string | null;
    background?: boolean;
  }) => {
    if (lifetime.signal.aborted || agent.background || !agent.workspaceId) return;
    const agentId = agent.id;
    const workspaceId = agent.workspaceId;
    if (pillMeta.get(agentId) === workspaceId && pills.has(agentId)) return;
    pills.get(agentId)?.remove();
    pillMeta.set(agentId, workspaceId);
    pills.set(
      agentId,
      client.addComposerPill({
        id: "session-diff-pill",
        workspaceId,
        agentId,
        button: {
          title: t("pill.title"),
          icon: "FileDiff",
          label: pillLabelFor(agentId),
          behavior: {
            kind: "action",
            onPress: () => {
              openAgentDiff({ workspaceId, agentId });
            },
          },
        },
      }),
    );
  };

  const removePill = (agentId: string) => {
    pills.get(agentId)?.remove();
    pills.delete(agentId);
    pillMeta.delete(agentId);
  };

  const unfollowLocale = followLocale(client.i18n, () => {
    registerCommands();
    updateAllPills();
  });
  registerCommands();

  const unsubscribeCounts = subscribeAgentFileCounts(updateAllPills);

  void client.paseo.agents
    .list({ subscribe: {}, signal: lifetime.signal })
    .then(({ subscription }) => {
      subscription.subscribe({
        snapshot: ({ entries }) => {
          for (const id of [...pills.keys()]) removePill(id);
          for (const { agent } of entries) registerPill(agent);
        },
        update: (message) => {
          if (message.type !== "agent_update") return;
          const update = message.payload;
          if (update.kind === "upsert") {
            registerPill(update.agent);
          } else {
            removePill(update.agentId);
          }
        },
      });
      return undefined;
    })
    .catch((error: unknown) => {
      if (!lifetime.signal.aborted) {
        console.warn("[paseo-session-diff] Agent list unavailable for composer pills", error);
      }
    });

  return () => {
    lifetime.abort();
    unsubscribeCounts();
    unfollowLocale();
    removeCommands.forEach((fn) => fn());
    for (const pill of pills.values()) pill.remove();
    pills.clear();
    pillMeta.clear();
    removeSettings();
    removeRenderer();
    removePanel();
    unbindOpenPanel();
    clearStore();
  };
}
