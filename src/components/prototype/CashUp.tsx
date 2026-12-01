"use client";

import { useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { formatNaira } from "@/lib/currency";
import { CASH_UP_HISTORY, POS_TERMINALS, STAFF } from "./data";
import { usePrototypeStore } from "./store";

const TODAY = "2026-12-01";

function Difference({ diff }: { diff: number }) {
  if (diff === 0) return <span className="font-semibold text-success">Balanced</span>;
  return diff < 0 ? (
    <span className="font-semibold text-danger">Short by {formatNaira(-diff)}</span>
  ) : (
    <span className="font-semibold text-amber-700">Over by {formatNaira(diff)}</span>
  );
}

export function CashUp() {
  const toast = useToast();
  const { sales } = usePrototypeStore();
  // Today's in-store payments (new sales from this session count as today too).
  const today = sales.filter((sale) => sale.channel === "in_store" && (sale.at.startsWith(TODAY) || Date.now() - Date.parse(sale.at) < 86_400_000));
  const payments = today.flatMap((sale) => sale.payments.map((payment) => ({ ...payment, sale: sale.number })));
  const expectedCash = payments.filter((payment) => payment.method === "cash").reduce((sum, payment) => sum + payment.amount, 0);
  const expectedByTerminal = POS_TERMINALS.map((terminal) => {
    const own = payments.filter((payment) => payment.terminal === terminal.id);
    return { ...terminal, amount: own.reduce((sum, payment) => sum + payment.amount, 0), refs: own.map((payment) => payment.reference ?? "—") };
  });

  const [countedCash, setCountedCash] = useState("");
  const [counted, setCounted] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [closed, setClosed] = useState(false);

  const cashDiff = countedCash === "" ? null : Number(countedCash) - expectedCash;
  const posDiffs = expectedByTerminal.map((terminal) => (counted[terminal.id] === undefined || counted[terminal.id] === "" ? null : Number(counted[terminal.id]) - terminal.amount));
  const allEntered = cashDiff !== null && posDiffs.every((diff) => diff !== null);
  const hasDiff = (cashDiff ?? 0) !== 0 || posDiffs.some((diff) => (diff ?? 0) !== 0);
  const ready = allEntered && (!hasDiff || note.trim().length > 0);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Store sales"
        title="End-of-day cash-up"
        description="At closing, count the cash in the drawer and print the end-of-day slip on each POS. Enter what you counted; any difference from recorded sales is flagged and needs a note."
      />
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Today · 1 Dec 2026</h2>
        {closed ? <Badge tone="success">Closed</Badge> : <Badge tone="warning">Open</Badge>}
        <span className="text-sm text-muted">{today.length} in-store sales recorded</span>
      </div>

      <Card className="grid gap-5">
        <div className="grid gap-4 border-b border-border pb-5 sm:grid-cols-[1fr_14rem] sm:items-end">
          <div>
            <h3 className="font-semibold">Cash drawer</h3>
            <p className="text-sm text-muted">Expected from sales: <strong className="text-foreground tabular-nums">{formatNaira(expectedCash)}</strong></p>
            {cashDiff !== null && <p className="mt-1 text-sm"><Difference diff={cashDiff} /></p>}
          </div>
          <Input disabled={closed} id="count-cash" label="Cash counted" onChange={(event) => setCountedCash(event.target.value)} type="number" value={countedCash} />
        </div>
        {expectedByTerminal.map((terminal, index) => (
          <div className="grid gap-4 border-b border-border pb-5 last:border-0 last:pb-0 sm:grid-cols-[1fr_14rem] sm:items-end" key={terminal.id}>
            <div>
              <h3 className="font-semibold">{terminal.name}</h3>
              <p className="text-sm text-muted">Expected from sales: <strong className="text-foreground tabular-nums">{formatNaira(terminal.amount)}</strong></p>
              <p className="text-xs text-muted">{terminal.refs.length ? `References: ${terminal.refs.join(", ")}` : "No payments on this POS today"}</p>
              {posDiffs[index] !== null && <p className="mt-1 text-sm"><Difference diff={posDiffs[index]!} /></p>}
            </div>
            <Input
              disabled={closed}
              id={`count-${terminal.id}`}
              label="Total on its end-of-day slip"
              onChange={(event) => setCounted((current) => ({ ...current, [terminal.id]: event.target.value }))}
              type="number"
              value={counted[terminal.id] ?? ""}
            />
          </div>
        ))}
        {hasDiff && (
          <Textarea disabled={closed} id="cash-note" label="What happened? (needed when it doesn't balance)" onChange={(event) => setNote(event.target.value)} required rows={3} value={note} />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">Closed by {STAFF.name}. Once closed, today's in-store sales can't be edited without a manager.</p>
          <Button
            disabled={!ready || closed}
            onClick={() => {
              setClosed(true);
              toast(hasDiff ? "Day closed with a difference. The Super Admin has been notified." : "Day closed. Everything balances.", { tone: hasDiff ? "warning" : "success", title: "Cash-up saved" });
            }}
            variant="secondary"
          >
            Close the day
          </Button>
        </div>
      </Card>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Previous days</h2>
        <DataTable
          caption="Past cash-ups"
          columns={[
            { id: "day", header: "Day", render: (row) => new Date(row.day).toLocaleDateString("en-NG", { dateStyle: "medium" }) },
            { id: "by", header: "Closed by", hideBelow: "sm", render: (row) => row.closedBy },
            { id: "cash", header: "Cash (expected / counted)", cellClass: "tabular-nums", render: (row) => `${formatNaira(row.expectedCash)} / ${formatNaira(row.countedCash)}` },
            { id: "pos", header: "All POS (expected / counted)", hideBelow: "md", cellClass: "tabular-nums", render: (row) => `${formatNaira(row.expectedPos)} / ${formatNaira(row.countedPos)}` },
            { id: "result", header: "Result", render: (row) => <Difference diff={row.countedCash - row.expectedCash + row.countedPos - row.expectedPos} /> },
            { id: "note", header: "Note", hideBelow: "lg", render: (row) => row.note ?? "—" },
          ]}
          rowKey={(row) => row.day}
          rows={CASH_UP_HISTORY}
        />
      </section>
    </div>
  );
}
