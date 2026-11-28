import { useSyncExternalStore } from "react";
import { catalog } from "@/content";
import type { ActionContext } from "@/lib/domain/actions";
import { todayLocal } from "@/lib/domain/dates";
import type { AppState } from "@/lib/domain/state";
import {
  CORRUPT_KEY_PREFIX,
  createLocalStorageService,
  StorageWriteError,
  type Recovery,
  type StorageService,
} from "./local-storage";

/**
 * Client-side store over the StorageService. Components read it with useAppStore()
 * and change it only through dispatch(action), where actions are the pure reducers
 * in lib/domain/actions.ts.
 */
export type Snapshot = {
  state: AppState;
  recovered?: Recovery;
  /** Set when progress could not be saved (storage full, blocked, ...). */
  writeError?: string;
};

let service: StorageService | null = null;
let rawStorage: Storage | null = null;
let snapshot: Snapshot | null = null;
const listeners = new Set<() => void>();

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

function getService(): StorageService {
  if (service) return service;
  let storage: Storage;
  let blocked = false;
  try {
    storage = window.localStorage;
    storage.getItem("sdp:probe"); // throws when site data is blocked
  } catch {
    storage = memoryStorage();
    blocked = true;
  }
  rawStorage = storage;
  service = createLocalStorageService(storage);
  service.subscribe(() => {
    // Another tab changed progress: re-read so this tab shows it too.
    snapshot = { ...read(), writeError: snapshot?.writeError };
    emit();
  });
  if (blocked) snapshot = { ...read(), writeError: "Your browser is blocking site storage, so progress won't be saved." };
  return service;
}

function read(): Snapshot {
  const r = getService().load();
  return { state: r.state, recovered: r.recovered ?? snapshot?.recovered };
}

function emit() {
  for (const l of listeners) l();
}

export function getSnapshot(): Snapshot {
  if (!snapshot) {
    getService();
    snapshot ??= read();
  }
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export type Action = (state: AppState, ctx: ActionContext) => AppState;

export function dispatch(action: Action): AppState {
  const current = getSnapshot();
  try {
    const state = getService().update((s) => action(s, { catalog, today: todayLocal() }));
    snapshot = { ...current, state, writeError: undefined };
  } catch (e) {
    if (!(e instanceof StorageWriteError)) throw e;
    // Keep working in memory so the learner isn't blocked; the banner explains the risk.
    snapshot = { ...current, state: action(current.state, { catalog, today: todayLocal() }), writeError: e.message };
  }
  emit();
  return snapshot.state;
}

/** Replace all progress (import) or clear it (reset). */
export function replaceState(state: AppState | null) {
  const svc = getService();
  if (state) svc.replace(state);
  else svc.reset();
  snapshot = { ...read(), recovered: undefined };
  emit();
}

export function dismissRecovery() {
  if (!snapshot?.recovered) return;
  snapshot = { ...snapshot, recovered: undefined };
  emit();
}

/** null during server render and hydration; the snapshot afterwards. */
export function useAppStore(): Snapshot | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

/** Copies of unreadable saved data kept during recovery (see local-storage.ts). */
export function listCorruptBackups(): { key: string; savedAt: string; text: string }[] {
  getService();
  const s = rawStorage!;
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const key = s.key(i);
    if (key?.startsWith(CORRUPT_KEY_PREFIX))
      out.push({ key, savedAt: key.slice(CORRUPT_KEY_PREFIX.length), text: s.getItem(key) ?? "" });
  }
  return out.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export function deleteCorruptBackup(key: string) {
  if (key.startsWith(CORRUPT_KEY_PREFIX)) rawStorage?.removeItem(key);
}

/** Test helper: forget cached state so the next read comes from storage. */
export function __resetStoreForTests() {
  service = null;
  rawStorage = null;
  snapshot = null;
}
