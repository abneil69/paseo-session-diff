import { usePaseo } from "@getpaseo/plugin/client";
import type { AgentTimelineItem } from "@getpaseo/protocol/agent-types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { extractSessionChanges, type SessionChanges, type TimelineEntry } from "../shared/session-changes";
import { reportAgentFileCount } from "./store";

type Cursor = { epoch: string; seq: number };

const TAIL_LIMIT = 500;

function mergeLiveEntry(
  list: TimelineEntry[],
  item: AgentTimelineItem,
  turnId: string | undefined,
  timestamp: string | undefined,
): TimelineEntry[] {
  if (item.type === "tool_call") {
    const idx = list.findLastIndex(
      (e) => e.item.type === "tool_call" && e.item.callId === item.callId,
    );
    if (idx >= 0) {
      const prev = list[idx]!;
      const next = list.slice();
      next[idx] = {
        item,
        turnId: turnId ?? prev.turnId,
        timestamp: timestamp ?? prev.timestamp,
      };
      return next;
    }
  }
  return [...list, { item, turnId: turnId ?? null, timestamp }];
}

function prependOlderEntries(
  older: readonly TimelineEntry[],
  current: readonly TimelineEntry[],
): TimelineEntry[] {
  const existingCalls = new Set<string>();
  for (const e of current) {
    if (e.item.type === "tool_call") existingCalls.add(e.item.callId);
  }
  const filteredOlder = older.filter(
    (e) => e.item.type !== "tool_call" || !existingCalls.has(e.item.callId),
  );
  return [...filteredOlder, ...current];
}

export interface SessionChangesState {
  changes: SessionChanges;
  loading: boolean;
  loadingMore: boolean;
  hasOlder: boolean;
  error: string | null;
  refresh(): void;
  loadOlder(): void;
}

export function useSessionChanges(agentId: string, cwd: string): SessionChangesState {
  const paseo = usePaseo();
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshSeq, setRefreshSeq] = useState(0);

  const startCursorRef = useRef<Cursor | null>(null);
  const aliveRef = useRef(true);

  const refresh = useCallback(() => {
    setRefreshSeq((n) => n + 1);
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    if (!agentId || agentId.startsWith("provider:")) {
      setEntries([]);
      setHasOlder(false);
      setLoading(false);
      setError(null);
      return;
    }

    const timeline = paseo.agents.ref(agentId).timeline;
    let pending: Array<{ item: AgentTimelineItem; turnId?: string; timestamp?: string }> | undefined = [];
    let closed = false;

    const loadTail = async () => {
      pending = [];
      setLoading(true);
      setError(null);
      try {
        const page = await timeline.refetch({
          direction: "tail",
          limit: TAIL_LIMIT,
          projection: "canonical",
        });
        if (closed || !aliveRef.current) return;
        let nextEntries: TimelineEntry[] = page.entries.map((e) => ({
          item: e.item,
          turnId: e.turnId ?? null,
          timestamp: e.timestamp,
        }));
        for (const p of pending) {
          nextEntries = mergeLiveEntry(nextEntries, p.item, p.turnId, p.timestamp);
        }
        startCursorRef.current = page.startCursor;
        setHasOlder(page.hasOlder);
        setEntries(nextEntries);
      } catch (err) {
        if (closed || !aliveRef.current) return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        pending = undefined;
        if (!closed && aliveRef.current) setLoading(false);
      }
    };

    const sub = timeline.subscribe((payload) => {
      if (closed || !aliveRef.current) return;
      const ev = payload.event;
      if (ev.type === "timeline") {
        const ts =
          "timestamp" in payload && typeof payload.timestamp === "string"
            ? payload.timestamp
            : undefined;
        if (pending) {
          pending.push({ item: ev.item, turnId: ev.turnId, timestamp: ts });
          return;
        }
        setEntries((prev) => mergeLiveEntry(prev, ev.item, ev.turnId, ts));
      } else if (ev.type === "replacement" || ev.type === "subscription_restored") {
        void loadTail();
      }
    });

    sub.ready.then(
      () => {
        if (!closed) void loadTail();
      },
      () => {
        // Subscription may fail cleanly on offline agents; still fetch history once.
        if (!closed) void loadTail();
      },
    );

    return () => {
      closed = true;
      aliveRef.current = false;
      sub();
    };
  }, [agentId, paseo, refreshSeq]);

  const loadOlder = useCallback(() => {
    const cursor = startCursorRef.current;
    if (!agentId || !cursor || loadingMore || !hasOlder) return;
    setLoadingMore(true);
    paseo.agents
      .ref(agentId)
      .timeline.refetch({
        direction: "before",
        cursor,
        limit: TAIL_LIMIT,
        projection: "canonical",
      })
      .then(
        (page) => {
          if (!aliveRef.current) return;
          startCursorRef.current = page.startCursor;
          setHasOlder(page.hasOlder);
          const olderEntries: TimelineEntry[] = page.entries.map((e) => ({
            item: e.item,
            turnId: e.turnId ?? null,
            timestamp: e.timestamp,
          }));
          setEntries((prev) => prependOlderEntries(olderEntries, prev));
        },
        (err) => {
          if (!aliveRef.current) return;
          setError(err instanceof Error ? err.message : String(err));
        },
      )
      .finally(() => {
        if (aliveRef.current) setLoadingMore(false);
      });
  }, [agentId, hasOlder, loadingMore, paseo]);

  const changes = useMemo(() => extractSessionChanges(entries, cwd), [entries, cwd]);

  useEffect(() => {
    if (!loading && agentId) {
      reportAgentFileCount(agentId, changes.sessionFiles.length);
    }
  }, [agentId, changes.sessionFiles.length, loading]);

  return { changes, loading, loadingMore, hasOlder, error, refresh, loadOlder };
}
