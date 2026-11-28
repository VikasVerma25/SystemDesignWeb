"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Textarea that autosaves (debounced) and flushes on blur and unmount, so a
 * refresh or navigation never loses more than the last half-second of typing.
 */
export function NotesField({
  initial,
  onSave,
  label,
  placeholder,
  disabled,
}: {
  initial: string;
  onSave: (text: string) => void;
  label: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState<"saved" | "pending">("saved");
  const pending = useRef<string | null>(null);
  const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  });

  const flush = () => {
    if (pending.current === null) return;
    saveRef.current(pending.current);
    pending.current = null;
    setStatus("saved");
  };

  useEffect(() => {
    if (pending.current === null) return;
    const t = setTimeout(flush, 500);
    return () => clearTimeout(t);
  }, [text]);

  useEffect(
    () => () => {
      // Unmount (step change, navigation): save whatever is pending.
      if (pending.current !== null) saveRef.current(pending.current);
    },
    [],
  );

  return (
    <div className="grid gap-1">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {disabled ? "Submitted (read-only)" : status === "saved" ? (text ? "Saved in this browser" : "") : "Saving…"}
        </span>
      </div>
      <textarea
        id={id}
        rows={8}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          pending.current = e.target.value;
          setStatus("pending");
        }}
        onBlur={flush}
        className="w-full rounded-lg border bg-background px-3 py-2 font-mono text-sm leading-6 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-80"
      />
    </div>
  );
}
