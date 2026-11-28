// Web/desktop-only bridge to read Paseo's active Settings → Appearance → Syntax Theme.
// Native clients (iOS/Android) fall back to Paseo's default ("one").
import { Platform } from "react-native";
import { isSyntaxThemeId, type SyntaxThemeId } from "../shared/syntax";

declare const localStorage:
  | { getItem(key: string): string | null }
  | undefined;
declare const window:
  | {
      addEventListener(type: string, listener: () => void): void;
      removeEventListener(type: string, listener: () => void): void;
    }
  | undefined;
declare const document:
  | {
      addEventListener(type: string, listener: () => void): void;
      removeEventListener(type: string, listener: () => void): void;
    }
  | undefined;

const PASEO_APP_SETTINGS_KEY = "@paseo:app-settings";
const DEFAULT_SYNTAX_THEME: SyntaxThemeId = "one";

function readRawSyntaxTheme(): SyntaxThemeId {
  if (Platform.OS !== "web") return DEFAULT_SYNTAX_THEME;
  try {
    const raw = localStorage?.getItem(PASEO_APP_SETTINGS_KEY);
    if (!raw) return DEFAULT_SYNTAX_THEME;
    const parsed = JSON.parse(raw) as { syntaxTheme?: unknown } | null;
    if (typeof parsed?.syntaxTheme === "string" && isSyntaxThemeId(parsed.syntaxTheme)) {
      return parsed.syntaxTheme;
    }
  } catch {
    // Unreadable storage: keep default.
  }
  return DEFAULT_SYNTAX_THEME;
}

let cachedTheme: SyntaxThemeId = readRawSyntaxTheme();
const listeners = new Set<() => void>();
let stopWatch: (() => void) | undefined;

function refreshSyntaxTheme() {
  const next = readRawSyntaxTheme();
  if (next !== cachedTheme) {
    cachedTheme = next;
    listeners.forEach((l) => l());
  }
}

function startWatch() {
  if (Platform.OS !== "web" || stopWatch) return;
  const onEvent = () => refreshSyntaxTheme();
  window?.addEventListener("storage", onEvent);
  window?.addEventListener("focus", onEvent);
  document?.addEventListener("visibilitychange", onEvent);
  // Same-window localStorage updates (e.g. switching Settings → Appearance inside Electron)
  // do not dispatch the browser `storage` event, so check lightly while DiffView is mounted.
  const timer = setInterval(refreshSyntaxTheme, 1000);
  stopWatch = () => {
    clearInterval(timer);
    window?.removeEventListener("storage", onEvent);
    window?.removeEventListener("focus", onEvent);
    document?.removeEventListener("visibilitychange", onEvent);
    stopWatch = undefined;
  };
}

export function readPaseoSyntaxTheme(): SyntaxThemeId {
  if (Platform.OS !== "web") return DEFAULT_SYNTAX_THEME;
  if (!stopWatch) {
    cachedTheme = readRawSyntaxTheme();
  }
  return cachedTheme;
}

export function subscribePaseoSyntaxTheme(listener: () => void): () => void {
  if (Platform.OS !== "web") return () => {};
  listeners.add(listener);
  if (listeners.size === 1) {
    cachedTheme = readRawSyntaxTheme();
    startWatch();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopWatch?.();
    }
  };
}
