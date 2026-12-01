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
import { CASH_UP_HISTORY, SALES, STAFF } from "./data";

const TODAY = "2026-12-01";

function expected(method: "cash" | "pos") {
  return SALES.filter((sale) => sale.channel === "in_store" && sale.at.startsWith(TODAY))
    .flatMap((sale) => sale.payments)
    .filter((payment) => payment.method === method)
    .reduce((sum, payment) => sum + payment.amount, 0);
}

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
  const expectedCash = expected("cash");
  const expectedPos = expected("pos");
  const [countedCash, setCountedCash] = useState("");
  const [countedPos, setCountedPos] = useState("");
  const [note, setNote] = useState("");
  const [closed, setClosed] = useState(false);
  const cashDiff = countedCash === "" ? null : Number(countedCash) - expectedCash;
  const posDiff = countedPos === "" ? null : Number(countedPos) - expectedPos;
  const hasDiff = (cashDiff ?? 0) !== 0 || (posDiff ?? 0) !== 0;
  const ready = cashDiff !== null && posDiff !== null && (!hasDiff || note.trim().length > 0);
  const todaysSales = SALES.filter((sale) => sale.channel === "in_store" && sale.at.startsWith(TODAY)).length;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Store sales"
        title="End-of-day cash-up"
        description="At closing, count the cash in the drawer and read the total on the POS terminal's end-of-day slip. Any difference from recorded sales is flagged."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="grid content-start gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Today · 1 Dec 2026</h2>
            {closed ? <Badge tone="success">Closed</Badge> : <Badge tone="warning">Open</Badge>}
          </div>
          <p className="text-sm text-muted">{todaysSales} in-store sales recorded today.</p>
          <dl className="grid gap-2 rounded-md bg-surface p-4 text-sm">
            <div className="flex justify-between"><dt>Cash expected</dt><dd className="font-semibold tabular-nums">{formatNaira(expectedCash)}</dd></div>
            <div className="flex justify-between"><dt>POS expected</dt><dd className="font-semibold tabular-nums">{formatNaira(expectedPos)}</dd></div>
            <p className="text-xs text-muted">Split payments are counted under both, by amount.</p>
          </dl>
        </Card>
        <Card className="grid content-start gap-4">
          <h2 className="text-lg font-semibold">What you counted</h2>
          <div className="grid gap-1">
            <Input disabled={closed} id="count-cash" label="Cash in the drawer" onChange={(event) => setCountedCash(event.target.value)} type="number" value={countedCash} />
            {cashDiff !== null && <p className="text-sm"><Difference diff={cashDiff} /></p>}
          </div>
          <div className="grid gap-1">
            <Input disabled={closed} id="count-pos" label="POS terminal total" onChange={(event) => setCountedPos(event.target.value)} type="number" value={countedPos} />
            {posDiff !== null && <p className="text-sm"><Difference diff={posDiff} /></p>}
          </div>
          {hasDiff && (
            <Textarea disabled={closed} id="cash-note" label="What happened? (needed when it doesn't balance)" onChange={(event) => setNote(event.target.value)} required rows={3} value={note} />
          )}
          <Button
            disabled={!ready || closed}
            onClick={() => {
              setClosed(true);
              toast(hasDiff ? "Day closed with a difference. The owner has been notified." : "Day closed. Everything balances.", { tone: hasDiff ? "warning" : "success", title: "Cash-up saved" });
            }}
            variant="secondary"
          >
            Close the day
          </Button>
          <p className="text-xs text-muted">Closed by {STAFF.name}. Once closed, today's in-store sales can't be edited without a manager.</p>
        </Card>
      </div>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Previous days</h2>
        <DataTable
          caption="Past cash-ups"
          columns={[
            { id: "day", header: "Day", render: (row) => new Date(row.day).toLocaleDateString("en-NG", { dateStyle: "medium" }) },
            { id: "by", header: "Closed by", hideBelow: "sm", render: (row) => row.closedBy },
            { id: "cash", header: "Cash (expected / counted)", cellClass: "tabular-nums", render: (row) => `${formatNaira(row.expectedCash)} / ${formatNaira(row.countedCash)}` },
            { id: "pos", header: "POS (expected / counted)", hideBelow: "md", cellClass: "tabular-nums", render: (row) => `${formatNaira(row.expectedPos)} / ${formatNaira(row.countedPos)}` },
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
