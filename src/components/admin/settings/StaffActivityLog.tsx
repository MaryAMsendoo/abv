"use client";

// Every staff action (admin_audit_log): who did what, to which record, when.
// Super Admin only.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { activityLabel } from "@/lib/audit-actions";
import { fetchAuditLog, type AuditEntry, type AuditLog } from "@/services/auditLogApi";

const LIMIT = 50;

const when = (iso: string) => new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });

/** Where a record can be opened in the admin. */
function recordLink(entry: AuditEntry): string | null {
  switch (entry.resourceType) {
    case "order":
      return `/admin/orders/${entry.resourceId}`;
    case "product":
      return `/admin/products/${entry.resourceId}`;
    case "bank_transfer":
      return `/admin/payments/bank-transfers/${entry.resourceId}`;
    case "category":
      return `/admin/categories`;
    default:
      return null;
  }
}

/** "openingFloatKobo" → "Opening float"; money in naira. */
function detailText(key: string, value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "object") return null;
  const money = /Kobo$/.test(key) && typeof value === "number";
  const label = key
    .replace(/Kobo$/, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .toLowerCase();
  const shown = money
    ? `₦${(value / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`
    : typeof value === "boolean"
      ? value
        ? "yes"
        : "no"
      : String(value);
  return `${label.charAt(0).toUpperCase()}${label.slice(1)}: ${shown}`;
}

function Details({ details }: { details: Record<string, unknown> }) {
  const [open, setOpen] = useState(false);
  const lines = Object.entries(details)
    .map(([key, value]) => detailText(key, value))
    .filter((line): line is string => Boolean(line));
  if (lines.length === 0) return <span className="text-muted">—</span>;
  const shown = open ? lines : lines.slice(0, 3);
  return (
    <div className="grid gap-0.5 text-xs">
      {shown.map((line) => (
        <span className="break-words" key={line}>
          {line}
        </span>
      ))}
      {lines.length > 3 && (
        <button className="justify-self-start font-semibold text-brand-copper" onClick={() => setOpen(!open)} type="button">
          {open ? "Less" : `${lines.length - 3} more`}
        </button>
      )}
    </div>
  );
}

export function StaffActivityLog() {
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AuditLog | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await fetchAuditLog({ actor, action, from, to, page, limit: LIMIT }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The audit log didn't load.");
    }
  }, [actor, action, from, to, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const filter = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value);
    setPage(1);
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;
  const control = "min-h-10 rounded-md border border-border bg-white px-3 text-sm";

  return (
    <section className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1 text-sm font-medium">
          Person
          <select className={control} id="audit-actor" onChange={filter(setActor)} value={actor}>
            <option value="">Everyone</option>
            {data?.actors.map((person) => (
              <option key={person.userId} value={person.userId}>
                {person.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Action
          <select className={control} id="audit-action" onChange={filter(setAction)} value={action}>
            <option value="">All actions</option>
            {[...(data?.actions ?? [])]
              .sort((a, b) => activityLabel(a).localeCompare(activityLabel(b)))
              .map((code) => (
                <option key={code} value={code}>
                  {activityLabel(code)}
                </option>
              ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          From
          <input className={control} id="audit-from" max={to || undefined} onChange={filter(setFrom)} type="date" value={from} />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          To
          <input className={control} id="audit-to" min={from || undefined} onChange={filter(setTo)} type="date" value={to} />
        </label>
      </div>
      {(actor || action || from || to) && (
        <button
          className="justify-self-start text-sm font-semibold text-brand-copper"
          onClick={() => {
            setActor("");
            setAction("");
            setFrom("");
            setTo("");
            setPage(1);
          }}
          type="button"
        >
          Clear filters
        </button>
      )}

      {error ? (
        <EmptyState action={<Button onClick={() => void load()} variant="outline">Try again</Button>} description={error} title="The audit log didn't load" />
      ) : !data ? (
        <div aria-busy className="h-48 animate-pulse rounded-lg bg-border/60" />
      ) : (
        <>
          <p className="text-sm text-muted">
            {data.total.toLocaleString()} action{data.total === 1 ? "" : "s"}
            {data.total > LIMIT ? ` · page ${page} of ${pages}` : ""}
          </p>
          <DataTable
            caption="Staff actions"
            columns={[
              { id: "when", header: "When", cellClass: "whitespace-nowrap text-xs", render: (entry) => when(entry.at) },
              {
                id: "who",
                header: "Who",
                render: (entry) => (
                  <div>
                    <p className="font-semibold">{entry.actor.name}</p>
                    <p className="text-xs text-muted">{entry.actor.email}</p>
                  </div>
                ),
              },
              {
                id: "what",
                header: "What",
                render: (entry) => {
                  const link = recordLink(entry);
                  return (
                    <div>
                      <p className="font-medium">{activityLabel(entry.action)}</p>
                      {link && (
                        <Link className="text-xs font-semibold text-brand-copper" href={link}>
                          Open {entry.resourceType.replace(/_/g, " ")} →
                        </Link>
                      )}
                    </div>
                  );
                },
              },
              { id: "details", header: "Details", hideBelow: "md", render: (entry) => <Details details={entry.details} /> },
            ]}
            emptyState={<EmptyState description="No staff action matches these filters." title="Nothing here" />}
            rowKey={(entry) => entry.id}
            rows={data.entries}
          />
          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 text-sm">
              <Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} variant="outline">Previous</Button>
              <span>
                Page {page} of {pages}
              </span>
              <Button disabled={page >= pages} onClick={() => setPage((current) => current + 1)} variant="outline">Next</Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
