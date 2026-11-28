import { defineRpc, defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const PANEL_ID = "session-diff";
export const TURN_CARD_KIND = "session-diff-turn";
export const TURN_CARD_VERSION = 1;

export const turnCardMaxRowsSchema = z.enum(["3", "5", "8", "12", "all"]);
export type TurnCardMaxRows = z.output<typeof turnCardMaxRowsSchema>;

export const settingsSchema = z.object({
  /** Append a clickable per-turn file summary card after each turn that changed files. */
  showTurnCard: z.boolean().default(true),
  /** Keep per-turn file cards collapsed in chat until clicked. */
  turnCardDefaultCollapsed: z.boolean().default(true),
  /** Maximum number of file rows shown when expanding a per-turn file card. */
  turnCardMaxRows: turnCardMaxRowsSchema.default("5"),
  /** Scope selected when opening the Session Diff panel from header, pill, or command. */
  defaultScope: z.enum(["last-turn", "session"]).default("last-turn"),
  /** Wrap long diff lines instead of scrolling horizontally inside the panel. */
  diffWrap: z.boolean().default(false),
});
export type SessionDiffSettings = z.output<typeof settingsSchema>;

export const sessionDiffSettings = defineSettings({
  id: "preferences",
  scope: "host",
  version: 1,
  schema: settingsSchema,
});

export const getSettings = defineRpc({
  name: "settings.get",
  input: z.object({}),
  output: settingsSchema,
});

export const turnCardFileSchema = z.object({
  path: z.string(),
  fullPath: z.string(),
  added: z.number(),
  removed: z.number(),
  edits: z.number(),
  isNew: z.boolean().optional(),
});
export type TurnCardFile = z.output<typeof turnCardFileSchema>;

export const turnCardSchema = z.object({
  turnId: z.string().nullable(),
  turnHint: z.string().optional(),
  anchorCallId: z.string().optional(),
  files: z.array(turnCardFileSchema),
});
export type TurnCardData = z.output<typeof turnCardSchema>;
