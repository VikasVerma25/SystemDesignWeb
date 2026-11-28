import { AppStateSchema, CURRENT_SCHEMA_VERSION, type AppState } from "@/lib/domain/state";

/**
 * Ordered upgrades: MIGRATIONS[n] turns a version-n object into a version-(n+1) object.
 * To make a breaking change: bump CURRENT_SCHEMA_VERSION, add MIGRATIONS[old], add a test.
 */
export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;
export const MIGRATIONS: Record<number, Migration> = {};

export type DecodeResult = { ok: true; state: AppState } | { ok: false; reason: string };

export function migrate(
  data: unknown,
  migrations: Record<number, Migration> = MIGRATIONS,
  target: number = CURRENT_SCHEMA_VERSION,
): { ok: true; data: Record<string, unknown> } | { ok: false; reason: string } {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return { ok: false, reason: "not an object" };
  let obj = data as Record<string, unknown>;
  let version = obj.schemaVersion;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1)
    return { ok: false, reason: "missing or invalid schemaVersion" };
  if (version > target) return { ok: false, reason: `saved by a newer version of the app (v${version})` };
  while (version < target) {
    const step = migrations[version];
    if (!step) return { ok: false, reason: `no migration from v${version}` };
    obj = { ...step(obj), schemaVersion: version + 1 };
    version += 1;
  }
  return { ok: true, data: obj };
}

/** Migrate then validate. Never throws. */
export function decodeState(data: unknown): DecodeResult {
  const m = migrate(data);
  if (!m.ok) return m;
  const parsed = AppStateSchema.safeParse(m.data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, reason: `invalid data at ${issue.path.join(".") || "(root)"}: ${issue.message}` };
  }
  return { ok: true, state: parsed.data };
}

export function deserialize(raw: string): DecodeResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "not valid JSON" };
  }
  return decodeState(data);
}
