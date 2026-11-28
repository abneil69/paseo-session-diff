import type { PluginServerContext } from "@getpaseo/plugin/server";
import {
  getSettings,
  sessionDiffSettings,
  settingsSchema,
  TURN_CARD_KIND,
  TURN_CARD_VERSION,
} from "./shared/contracts.ts";
import { summarizeTurnCard } from "./shared/session-changes.ts";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(sessionDiffSettings);

  server.handle(getSettings, async () => {
    const current = await settings.read();
    return current.status === "ready" ? current.values : settingsSchema.parse({});
  });

  const removeTurnHook = server.addHook("agent.turn.after", async (event, { paseo }) => {
    if (event.agent.background) return;

    const current = await settings.read();
    if (current.status === "ready" && !current.values.showTurnCard) return;

    const agent = paseo.agents.ref(event.agent.id);
    const { entries } = await agent.timeline.refetch({
      direction: "tail",
      limit: 1,
      projection: "canonical",
      wholeTurns: true,
    });

    const targetTurnId = event.turnId ?? entries.findLast((e) => e.turnId)?.turnId ?? null;
    const turnEntries = targetTurnId
      ? entries.filter((e) => e.turnId === targetTurnId)
      : entries.slice(entries.findLastIndex((e) => e.item.type === "user_message") + 1);

    const data = summarizeTurnCard(turnEntries, targetTurnId, event.agent.cwd);
    if (!data) return;

    await agent.timeline.append({
      type: "plugin",
      id: `session-diff-turn-${Date.now()}`,
      kind: TURN_CARD_KIND,
      version: TURN_CARD_VERSION,
      data,
    });
  });

  return () => {
    removeTurnHook();
  };
}
