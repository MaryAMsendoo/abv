"use client";

import { useState } from "react";

/** "38" matches "38", "EU 38" or "38 EU"; "xl" matches "XL". */
function findSize(typed: string, values: string[]): string | undefined {
  const wanted = typed.trim().toLocaleLowerCase().replace(/\s+/g, " ");
  if (!wanted) return undefined;
  return (
    values.find((value) => value.toLocaleLowerCase() === wanted) ??
    values.find((value) => value.toLocaleLowerCase().split(/[\s/-]+/).includes(wanted))
  );
}

/**
 * For shoppers who know their size: type it and it's picked, but only if
 * the product comes in it; otherwise they see the sizes it does come in.
 */
export function TypeYourSize({
  groupName,
  values,
  onPick,
}: {
  groupName: string;
  values: string[];
  onPick: (value: string) => void;
}) {
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  function pick() {
    if (!typed.trim()) return;
    const match = findSize(typed, values);
    if (match) {
      onPick(match);
      setMessage({ tone: "ok", text: `${groupName} ${match} selected.` });
    } else {
      setMessage({
        tone: "error",
        text: `We don't have ${groupName.toLowerCase()} ${typed.trim()}. Available: ${values.join(", ")}.`,
      });
    }
  }

  return (
    <div className="mt-3">
      <div className="flex max-w-xs items-center gap-2">
        <label className="sr-only" htmlFor="type-your-size">
          Type your {groupName.toLowerCase()}
        </label>
        <input
          className="min-h-10 flex-1 rounded-full border border-border bg-white px-4 text-sm placeholder:text-muted/70 focus:border-brand-copper"
          id="type-your-size"
          inputMode="text"
          onChange={(event) => {
            setTyped(event.target.value);
            setMessage(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              pick();
            }
          }}
          placeholder={`Or type your ${groupName.toLowerCase()}`}
          value={typed}
        />
        <button
          className="min-h-10 rounded-full border border-foreground px-4 text-sm font-semibold text-foreground hover:bg-surface"
          onClick={pick}
          type="button"
        >
          Select
        </button>
      </div>
      {message && (
        <p
          aria-live="polite"
          className={`mt-2 text-sm ${message.tone === "error" ? "text-danger" : "text-success"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
