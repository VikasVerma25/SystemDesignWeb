"use client";

import { AlertTriangle, Download, FileWarning, Trash2, Upload } from "lucide-react";
import { useTheme } from "next-themes";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { updateSettings } from "@/lib/domain/actions";
import { todayLocal } from "@/lib/domain/dates";
import type { AppState } from "@/lib/domain/state";
import { downloadText } from "@/lib/download";
import { backupFilename, exportState, parseImport, summarize, type ImportResult } from "@/lib/storage/transfer";
import { deleteCorruptBackup, dispatch, listCorruptBackups, replaceState, useAppStore } from "@/lib/storage/store";

const card = "rounded-xl border bg-card p-5 sm:p-6";

export function SettingsView() {
  const snap = useAppStore();
  if (!snap) return <div className="h-72 animate-pulse rounded-xl bg-muted" aria-busy="true" />;
  return (
    <div className="grid max-w-3xl gap-6">
      <Preferences state={snap.state} />
      <DataSection state={snap.state} />
      <CorruptCopies />
    </div>
  );
}

function backupNow(state: AppState) {
  downloadText(backupFilename(todayLocal()), exportState(state));
}

function Preferences({ state }: { state: AppState }) {
  const { theme, setTheme } = useTheme();
  const goalId = useId();
  const s = state.settings;
  const set = (patch: Partial<AppState["settings"]>) => dispatch((st) => updateSettings(st, patch));

  return (
    <section aria-labelledby="prefs" className={card}>
      <h2 id="prefs" className="mb-4 text-lg font-semibold">
        Learning preferences
      </h2>
      <div className="grid gap-6">
        <div className="grid gap-1">
          <label htmlFor={goalId} className="text-sm font-medium">
            Weekly goal
          </label>
          <p className="text-sm text-muted-foreground">Days per week you&apos;d like to study. Missing a week has no penalty.</p>
          <select
            id={goalId}
            value={s.weeklyGoal}
            onChange={(e) => set({ weeklyGoal: Number(e.target.value) })}
            className="mt-1 h-9 w-56 rounded-lg border bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <option value={0}>Off</option>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "day" : "days"} a week
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={s.gamification}
            onChange={(e) => set({ gamification: e.target.checked })}
            className="mt-1 size-4 accent-primary"
          />
          <span>
            <span className="block text-sm font-medium">Show XP, badges and celebrations</span>
            <span className="block text-sm text-muted-foreground">
              Turn off for a quieter experience. Your progress and reviews work the same either way.
            </span>
          </span>
        </label>

        <Choice
          legend="Motion"
          help="Animations in diagrams and celebrations."
          value={s.motion}
          onChange={(motion) => set({ motion })}
          options={[
            ["system", "Follow my device setting"],
            ["reduce", "Reduce motion"],
            ["full", "Allow all animations"],
          ]}
        />

        <Choice
          legend="Theme"
          value={theme ?? "system"}
          onChange={setTheme}
          options={[
            ["system", "Follow my device"],
            ["light", "Light"],
            ["dark", "Dark"],
          ]}
        />
      </div>
    </section>
  );
}

function Choice<T extends string>({
  legend,
  help,
  value,
  onChange,
  options,
}: {
  legend: string;
  help?: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      {help && <p className="text-sm text-muted-foreground">{help}</p>}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
        {options.map(([v, label]) => (
          <label key={v} className="flex items-center gap-2 text-sm">
            <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} className="accent-primary" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function DataSection({ state }: { state: AppState }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<ImportResult | null>(null);
  const [message, setMessage] = useState("");
  const [confirmReset, setConfirmReset] = useState("");
  const current = summarize(state);

  return (
    <section aria-labelledby="data" className={card}>
      <h2 id="data" className="text-lg font-semibold">
        Your data
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        Everything is stored only in this browser on this device. Nothing is sent to a server, and it isn&apos;t backed up anywhere.
        Clearing site data, using private browsing, or switching browser or device will lose it. Export a backup file to keep it safe
        or move it.
      </p>
      <p className="mt-3 text-sm">
        Currently saved: {current.topicsCompleted} topics, {current.unitsCompleted} units, {current.reviewsScheduled} scheduled reviews,{" "}
        {current.interviewAttempts} interview attempts, {current.xp} XP.
      </p>

      <div className="mt-5 grid gap-6">
        <div>
          <h3 className="font-medium">Export</h3>
          <p className="text-sm text-muted-foreground">Download all your progress as a JSON file.</p>
          <Button className="mt-2" variant="outline" onClick={() => backupNow(state)}>
            <Download aria-hidden /> Export backup
          </Button>
        </div>

        <div>
          <h3 className="font-medium">Import</h3>
          <p className="text-sm text-muted-foreground">
            Restore from a backup file. This <strong className="text-foreground">replaces</strong> your current progress; a backup of the
            current data downloads first.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Choose a backup file"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setMessage("");
              setPending(parseImport(await file.text()));
            }}
          />
          <Button className="mt-2" variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload aria-hidden /> Choose backup file…
          </Button>
          <div aria-live="polite">
            {pending && !pending.ok && (
              <p className="mt-3 flex items-center gap-2 text-sm text-destructive">
                <AlertTriangle className="size-4" aria-hidden /> {pending.error}
              </p>
            )}
            {pending?.ok && (
              <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
                <p className="font-medium">Replace your progress with this backup?</p>
                <p className="mt-1 text-muted-foreground">
                  The backup has {pending.summary.topicsCompleted} topics, {pending.summary.unitsCompleted} units,{" "}
                  {pending.summary.reviewsScheduled} scheduled reviews, {pending.summary.interviewAttempts} interview attempts and{" "}
                  {pending.summary.xp} XP
                  {pending.exportedAt ? `, exported ${new Date(pending.exportedAt).toLocaleString()}` : ""}.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      backupNow(state);
                      replaceState(pending.state);
                      setPending(null);
                      setMessage("Progress restored from the backup. Your previous data was downloaded first.");
                    }}
                  >
                    Replace my progress
                  </Button>
                  <Button variant="ghost" onClick={() => setPending(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
            {message && <p className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">{message}</p>}
          </div>
        </div>

        <div>
          <h3 className="font-medium text-destructive">Reset my progress</h3>
          <p className="text-sm text-muted-foreground">
            Permanently deletes all progress, reviews, XP and interview attempts in this browser. This can&apos;t be undone.
          </p>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <Button variant="outline" onClick={() => backupNow(state)}>
              <Download aria-hidden /> Export first
            </Button>
            <label className="grid gap-1 text-xs text-muted-foreground">
              Type RESET to confirm
              <input
                value={confirmReset}
                onChange={(e) => setConfirmReset(e.target.value)}
                autoComplete="off"
                className="h-9 w-40 rounded-lg border bg-background px-3 text-sm text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              />
            </label>
            <Button
              variant="destructive"
              disabled={confirmReset !== "RESET"}
              onClick={() => {
                replaceState(null);
                setConfirmReset("");
                setMessage("All progress was reset.");
              }}
            >
              <Trash2 aria-hidden /> Reset everything
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function CorruptCopies() {
  const [copies, setCopies] = useState(() => listCorruptBackups());
  if (!copies.length) return null;
  return (
    <section aria-labelledby="corrupt" className={card}>
      <h2 id="corrupt" className="flex items-center gap-2 text-lg font-semibold">
        <FileWarning className="size-5 text-amber-600" aria-hidden /> Unreadable saved data
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        These copies were kept when saved progress couldn&apos;t be read, so nothing was silently lost. Download one to inspect or
        repair it, or delete it.
      </p>
      <ul className="mt-3 grid gap-2">
        {copies.map((c) => (
          <li key={c.key} className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm">
            <span className="flex-1">Saved {new Date(c.savedAt).toLocaleString()}</span>
            <Button size="sm" variant="outline" onClick={() => downloadText(`unreadable-progress-${c.savedAt.slice(0, 10)}.txt`, c.text, "text/plain")}>
              <Download aria-hidden /> Download
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                deleteCorruptBackup(c.key);
                setCopies(listCorruptBackups());
              }}
            >
              <Trash2 aria-hidden /> Delete
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
