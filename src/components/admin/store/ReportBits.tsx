"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { lagosToday } from "@/services/storeSalesApi";
import type { Channel, DayRange } from "@/services/salesReportsApi";

export type DateRange = DayRange & { label: string };

function shift(day: string, days: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

function nice(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export type Preset = "today" | "7" | "30" | "month" | "last-month" | "custom";

/** The dates for a quick choice, in Lagos days. */
export function rangeFor(preset: Preset, custom?: DayRange): DateRange {
  const today = lagosToday();
  const make = (from: string, to: string, name: string): DateRange => ({
    from,
    to,
    label: from === to ? `${name} · ${nice(from)}` : `${name} · ${nice(from)} – ${nice(to)}`,
  });
  if (preset === "today") return make(today, today, "Today");
  if (preset === "7") return make(shift(today, -6), today, "Last 7 days");
  if (preset === "month") return make(`${today.slice(0, 8)}01`, today, "This month");
  if (preset === "last-month") {
    const firstThisMonth = `${today.slice(0, 8)}01`;
    const lastDay = shift(firstThisMonth, -1);
    return make(`${lastDay.slice(0, 8)}01`, lastDay, "Last month");
  }
  if (preset === "custom" && custom?.from && custom.to && custom.from <= custom.to) return make(custom.from, custom.to, "Custom");
  return make(shift(today, -29), today, "Last 30 days");
}

/** Date filter used on every report: quick choices, or any from–to range. */
export function DateFilter({ value, onChange }: { value: DateRange; onChange: (range: DateRange) => void }) {
  const today = lagosToday();
  const [preset, setPreset] = useState<Preset>("30");
  const [custom, setCustom] = useState<DayRange>({ from: shift(today, -13), to: today });
  const control = "min-h-10 rounded-md border border-border bg-white px-3 text-sm";

  function setCustomPart(part: Partial<DayRange>) {
    const next = { ...custom, ...part };
    setCustom(next);
    if (next.from && next.to && next.from <= next.to) onChange(rangeFor("custom", next));
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="date-preset">Dates</label>
      <select
        className={control}
        id="date-preset"
        onChange={(event) => {
          const next = event.target.value as Preset;
          setPreset(next);
          onChange(rangeFor(next, custom));
        }}
        value={preset}
      >
        <option value="today">Today</option>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="month">This month</option>
        <option value="last-month">Last month</option>
        <option value="custom">Custom dates…</option>
      </select>
      {preset === "custom" && (
        <>
          <input aria-label="From" className={control} max={custom.to} onChange={(event) => setCustomPart({ from: event.target.value })} type="date" value={custom.from} />
          <span className="text-sm text-muted">to</span>
          <input aria-label="To" className={control} max={today} min={custom.from} onChange={(event) => setCustomPart({ to: event.target.value })} type="date" value={custom.to} />
        </>
      )}
      <span className="text-sm text-muted">{value.label}</span>
    </div>
  );
}

/** All / Online / In-store switch used on every report. */
export function ChannelTabs({ value, onChange }: { value: Channel; onChange: (value: Channel) => void }) {
  const options: Array<[Channel, string]> = [
    ["all", "All sales"],
    ["online", "Online"],
    ["in_store", "In-store"],
  ];
  return (
    <div aria-label="Sales channel" className="inline-flex rounded-lg border border-border bg-white p-1" role="group">
      {options.map(([key, label]) => (
        <button
          aria-pressed={value === key}
          className={`min-h-9 rounded-md px-3.5 text-sm font-medium transition-colors ${value === key ? "bg-foreground text-white" : "text-muted hover:text-foreground"}`}
          key={key}
          onClick={() => onChange(key)}
          type="button"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Percent change; null when there was nothing before. */
export function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

/** "▲ 12.0%" in green or "▼ 5.0%" in red, against the same length of time before. */
export function Delta({ current, previous }: { current: number; previous: number }) {
  const change = pctChange(current, previous);
  if (change === null) return <span className="text-xs font-semibold text-success">New · nothing in the period before</span>;
  const up = change >= 0;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${up ? "text-success" : "text-danger"}`}>
      {up ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
      <span className="font-normal text-muted">vs the period before</span>
    </span>
  );
}

export function ChannelBadge({ channel }: { channel: "online" | "in_store" }) {
  return channel === "in_store" ? (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[#b85c28]/10 px-2.5 py-1 text-xs font-semibold text-brand-copper">In-store</span>
  ) : (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">Online</span>
  );
}

export function CostNote() {
  return <p className="rounded-md bg-surface px-4 py-2.5 text-xs text-muted">Profit, margin and cost figures are shown to the Super Admin only.</p>;
}

export function marginText(sales: number, profit: number): string {
  return sales > 0 ? `${((profit / sales) * 100).toFixed(1)}%` : "—";
}

/** Downloads a file from the API, showing the server's message if it fails. */
async function download(url: string): Promise<void> {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(body?.error?.message ?? "The file couldn't be made. Try again.");
  }
  const name = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? "report";
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await response.blob());
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** Excel and PDF download buttons for a report. `path` is the API export path; `query` its filters. */
export function ExportButtons({ path, query }: { path: string; query: Record<string, string | undefined> }) {
  const toast = useToast();
  const [busy, setBusy] = useState<"xlsx" | "pdf" | null>(null);
  const button =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface disabled:opacity-50";

  async function get(format: "xlsx" | "pdf") {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
    params.set("format", format);
    setBusy(format);
    try {
      await download(`/api/v1${path}?${params}`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "The download failed.", { tone: "error", title: "Download" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button className={button} disabled={busy !== null} onClick={() => void get("xlsx")} type="button">
        <span aria-hidden className="grid size-5 place-items-center rounded-sm bg-[#1d6f42] text-[0.625rem] font-bold text-white">X</span>
        {busy === "xlsx" ? "Preparing…" : "Excel"}
      </button>
      <button className={button} disabled={busy !== null} onClick={() => void get("pdf")} type="button">
        <span aria-hidden className="grid size-5 place-items-center rounded-sm bg-[#c8302c] text-[0.5625rem] font-bold text-white">PDF</span>
        {busy === "pdf" ? "Preparing…" : "PDF"}
      </button>
    </div>
  );
}
