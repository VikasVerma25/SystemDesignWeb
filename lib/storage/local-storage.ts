import { createInitialState, type AppState } from "@/lib/domain/state";
import { deserialize } from "./migrations";

export const STORAGE_KEY = "sdp:state";
export const CORRUPT_KEY_PREFIX = "sdp:corrupt:";

export type Recovery = { backupKey: string; reason: string };
export type LoadResult = { state: AppState; recovered?: Recovery };

/**
 * Persistence boundary. Swap the implementation (e.g. IndexedDB) without touching callers.
 * update() always re-reads the latest stored state before writing, so two open tabs
 * don't overwrite each other's progress.
 */
export interface StorageService {
  load(): LoadResult;
  update(fn: (state: AppState) => AppState): AppState;
  replace(state: AppState): void;
  reset(): void;
  /** Fires when another tab changes the stored state. */
  subscribe(onExternalChange: () => void): () => void;
}

export class StorageWriteError extends Error {}

export function createLocalStorageService(
  storage: Storage = window.localStorage,
  events: Pick<Window, "addEventListener" | "removeEventListener"> | null = typeof window === "undefined" ? null : window,
  now: () => Date = () => new Date(),
): StorageService {
  const write = (state: AppState) => {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Quota exceeded or storage disabled: surface it, never silently drop progress.
      throw new StorageWriteError(e instanceof Error ? e.message : "could not save progress");
    }
  };

  const load = (): LoadResult => {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { state: createInitialState() };
    const decoded = deserialize(raw);
    if (decoded.ok) return { state: decoded.state };

    // Keep the unreadable copy so nothing is lost, then start fresh.
    const backupKey = CORRUPT_KEY_PREFIX + now().toISOString();
    try {
      storage.setItem(backupKey, raw);
    } catch {
      // Can't back up (quota); leave the original in place and work in memory only.
      return { state: createInitialState(), recovered: { backupKey: STORAGE_KEY, reason: decoded.reason } };
    }
    const state = createInitialState();
    write(state);
    return { state, recovered: { backupKey, reason: decoded.reason } };
  };

  return {
    load,
    update(fn) {
      const { state, recovered } = load();
      // Corrupt data that couldn't be backed up is still in STORAGE_KEY: never overwrite it.
      if (recovered?.backupKey === STORAGE_KEY)
        throw new StorageWriteError("Storage is full, so unreadable saved data can't be backed up yet.");
      const next = fn(state);
      write(next);
      return next;
    },
    replace: write,
    reset() {
      storage.removeItem(STORAGE_KEY);
    },
    subscribe(onExternalChange) {
      if (!events) return () => {};
      const handler = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY || e.key === null) onExternalChange();
      };
      events.addEventListener("storage", handler as EventListener);
      return () => events.removeEventListener("storage", handler as EventListener);
    },
  };
}
