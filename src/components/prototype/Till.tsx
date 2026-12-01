"use client";

import Link from "next/link";
import { useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { formatNaira } from "@/lib/currency";
import { saleTotal } from "./data";
import { PaymentBadges } from "./bits";
import { usePrototypeStore, useTerminalLabel } from "./store";

const time = (at: string) => new Date(at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
const dayTime = (at: string) => new Date(at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });

function Difference({ diff }: { diff: number }) {
  if (diff === 0) return <span className="font-semibold text-success">Balanced</span>;
  return diff < 0 ? <span className="font-semibold text-danger">Short by {formatNaira(-diff)}</span> : <span className="font-semibold text-amber-700">Over by {formatNaira(diff)}</span>;
}

/** Shown wherever a sale can't be recorded yet: open your till first. */
export function OpenTillCard({ compact = false }: { compact?: boolean }) {
  const toast = useToast();
  const { me, openShift } = usePrototypeStore();
  const [float, setFloat] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  return (
    <Card className="grid max-w-xl gap-4">
      <div>
        <h2 className="text-lg font-semibold">{compact ? "Open your till first" : "Open the till"}</h2>
        <p className="mt-1 text-sm text-muted">
          Every in-store sale is recorded under the person whose till is open. Count the cash you&apos;re starting with (change in the drawer) so closing knows what to expect from you.
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-2 rounded-md bg-surface px-4 py-3 text-sm">
        <dt className="text-muted">Opened by</dt><dd className="font-semibold">{me.name}</dd>
        <dt className="text-muted">Date</dt><dd className="font-semibold">{new Date().toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}</dd>
      </dl>
      <Input id="float" label="Opening cash in the drawer (float)" onChange={(event) => setFloat(event.target.value)} placeholder="0 if you start with no cash" type="number" value={float} />
      <label className="flex items-start gap-2 text-sm">
        <input checked={confirmed} className="mt-1" onChange={(event) => setConfirmed(event.target.checked)} type="checkbox" />
        I counted this cash myself.
      </label>
      <Button
        disabled={float === "" || !confirmed}
        onClick={() => {
          openShift(Number(float));
          toast(`Till open with ${formatNaira(Number(float))}. Sales you record are now under your name.`, { tone: "success", title: "Till open" });
        }}
        variant="secondary"
      >
        Open till
      </Button>
    </Card>
  );
}

export function Till() {
  const toast = useToast();
  const terminalLabel = useTerminalLabel();
  const { me, can, myShift, openShifts, closedShifts, closeShift, sales, terminals } = usePrototypeStore();
  const [countedCash, setCountedCash] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [slips, setSlips] = useState<Record<string, string>>({});

  const mySales = myShift ? sales.filter((sale) => myShift.sales.includes(sale.number)) : [];
  const myPayments = mySales.flatMap((sale) => sale.payments.map((payment, index) => ({ ...payment, sale: sale.number, key: `${sale.number}-${index}` })));
  const cashSales = myPayments.filter((payment) => payment.method === "cash").reduce((sum, payment) => sum + payment.amount, 0);
  const expectedCash = (myShift?.float ?? 0) + cashSales;
  const posPayments = myPayments.filter((payment) => payment.method === "pos");
  const posTotal = posPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const cashDiff = countedCash === "" ? null : Number(countedCash) - expectedCash;
  const unchecked = posPayments.filter((payment) => !checked[payment.key]);
  const problem = cashDiff !== 0 || unchecked.length > 0;
  const ready = cashDiff !== null && (!problem || note.trim().length > 0);

  // Today's POS money across everyone, per terminal (for admins' check against each slip).
  const todayPos = terminals.map((terminal) => {
    const payments = sales
      .filter((sale) => sale.channel === "in_store" && sale.at.startsWith("2026-12-01"))
      .flatMap((sale) => sale.payments.filter((payment) => payment.terminal === terminal.id));
    return { terminal, expected: payments.reduce((sum, payment) => sum + payment.amount, 0), count: payments.length };
  });

  function close() {
    closeShift({ cash: Number(countedCash), pos: posTotal - unchecked.reduce((sum, payment) => sum + payment.amount, 0) }, { cash: expectedCash, pos: posTotal }, note.trim());
    // Everything starts empty for the next session.
    setCountedCash("");
    setChecked({});
    setNote("");
    toast(problem ? "Till closed with a difference. The Super Admin has been notified." : "Till closed. Everything balances.", { tone: problem ? "warning" : "success", title: "Till closed" });
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Store sales"
        title="Till: open & close"
        description="Each person opens their till before selling and closes it when they finish. Sales are recorded under the open till, so closing shows exactly what that person should hand over."
      />

      {!myShift ? (
        <OpenTillCard />
      ) : (
        <>
          <Card className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Your till · {me.name}</h2>
                <p className="text-sm text-muted">Open since {time(myShift.openedAt)} · opening cash {formatNaira(myShift.float)} · {mySales.length} sale(s)</p>
              </div>
              <Badge tone="success">Open</Badge>
            </div>
            {mySales.length === 0 ? (
              <p className="rounded-md bg-surface px-4 py-3 text-sm text-muted">
                No sales yet. <Link className="font-semibold text-brand-copper" href="/prototype/sell">Record a sale →</Link>
              </p>
            ) : (
              <DataTable
                caption="Sales in this till session"
                columns={[
                  { id: "n", header: "Sale", render: (sale) => <span className="font-semibold">{sale.number}</span> },
                  { id: "t", header: "Time", render: (sale) => time(sale.at) },
                  { id: "p", header: "Paid by", render: (sale) => <PaymentBadges payments={sale.payments} showAmounts /> },
                  { id: "a", header: "Total", cellClass: "tabular-nums font-semibold", render: (sale) => formatNaira(saleTotal(sale)) },
                ]}
                rowKey={(sale) => sale.number}
                rows={mySales}
              />
            )}
          </Card>

          <Card className="grid gap-5">
            <h2 className="text-lg font-semibold">Close your till</h2>
            <div className="grid gap-4 sm:grid-cols-[1fr_14rem] sm:items-end">
              <dl className="grid gap-1 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted">Opening cash</dt><dd className="tabular-nums">{formatNaira(myShift.float)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">+ Cash sales</dt><dd className="tabular-nums">{formatNaira(cashSales)}</dd></div>
                <div className="flex justify-between gap-3 border-t border-border pt-1 font-semibold"><dt>Cash you should have</dt><dd className="tabular-nums">{formatNaira(expectedCash)}</dd></div>
                {cashDiff !== null && <div className="pt-1"><Difference diff={cashDiff} /></div>}
              </dl>
              <Input id="close-cash" label="Cash counted now" onChange={(event) => setCountedCash(event.target.value)} type="number" value={countedCash} />
            </div>

            <fieldset className="grid gap-2 border-t border-border pt-4">
              <legend className="text-sm font-semibold">Your POS payments ({formatNaira(posTotal)})</legend>
              <p className="text-xs text-muted">Find each one on the terminal&apos;s transaction list by its reference and tick it.</p>
              {posPayments.length === 0 ? (
                <p className="text-sm text-muted">No POS payments in this session.</p>
              ) : (
                posPayments.map((payment) => (
                  <label className="flex flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2 text-sm" key={payment.key}>
                    <input checked={Boolean(checked[payment.key])} onChange={(event) => setChecked((current) => ({ ...current, [payment.key]: event.target.checked }))} type="checkbox" />
                    <span className="font-medium">{terminalLabel(payment.terminal)}</span>
                    <span className="text-muted">Ref {payment.reference}</span>
                    <span className="ml-auto font-semibold tabular-nums">{formatNaira(payment.amount)}</span>
                  </label>
                ))
              )}
            </fieldset>

            {problem && countedCash !== "" && (
              <Textarea id="close-note" label="What happened? (needed when cash is off or a POS payment can't be found)" onChange={(event) => setNote(event.target.value)} required rows={3} value={note} />
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted">After closing, a new sale needs the till opened again.</p>
              <Button disabled={!ready} onClick={close} variant="secondary">Close till & hand over {formatNaira(Number(countedCash || 0))}</Button>
            </div>
          </Card>
        </>
      )}

      <Card className="grid gap-3">
        <h2 className="text-lg font-semibold">Tills open now</h2>
        {openShifts.length === 0 ? (
          <p className="text-sm text-muted">Nobody has a till open.</p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {openShifts.map((shift) => (
              <li className="flex flex-wrap justify-between gap-2 rounded-md bg-surface px-3 py-2" key={shift.id}>
                <span><strong>{shift.staff}</strong> · since {time(shift.openedAt)}</span>
                <span className="text-muted">{shift.sales.length} sale(s) · opening cash {formatNaira(shift.float)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {can.managePos && (
        <Card className="grid gap-4">
          <div>
            <h2 className="text-lg font-semibold">End of day · check each POS terminal <span className="text-sm font-normal text-muted">(admins)</span></h2>
            <p className="text-sm text-muted">Several people may use the same POS, so each terminal is checked once a day: the total on its end-of-day slip against every POS payment recorded on it today.</p>
          </div>
          {todayPos.map(({ terminal, expected, count }) => {
            const slip = slips[terminal.id];
            return (
              <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-[1fr_14rem] sm:items-end" key={terminal.id}>
                <div className="text-sm">
                  <p className="font-semibold">{terminal.name} · {terminal.location}</p>
                  <p className="text-muted">Recorded today: {formatNaira(expected)} ({count} payment{count === 1 ? "" : "s"})</p>
                  {slip !== undefined && slip !== "" && <Difference diff={Number(slip) - expected} />}
                </div>
                <Input id={`slip-${terminal.id}`} label="Total on its end-of-day slip" onChange={(event) => setSlips((current) => ({ ...current, [terminal.id]: event.target.value }))} type="number" value={slip ?? ""} />
              </div>
            );
          })}
        </Card>
      )}

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Closed tills</h2>
        <DataTable
          caption="Closed till sessions"
          columns={[
            { id: "who", header: "Staff", render: (shift) => shift.staff },
            { id: "when", header: "Open → closed", hideBelow: "md", render: (shift) => `${dayTime(shift.openedAt)} → ${shift.closedAt ? time(shift.closedAt) : "—"}` },
            { id: "cash", header: "Cash (expected / counted)", cellClass: "tabular-nums", render: (shift) => `${formatNaira(shift.expectedCash ?? 0)} / ${formatNaira(shift.countedCash ?? 0)}` },
            { id: "pos", header: "POS (recorded / found)", hideBelow: "lg", cellClass: "tabular-nums", render: (shift) => `${formatNaira(shift.expectedPos ?? 0)} / ${formatNaira(shift.countedPos ?? 0)}` },
            { id: "res", header: "Result", render: (shift) => <Difference diff={(shift.countedCash ?? 0) - (shift.expectedCash ?? 0) + (shift.countedPos ?? 0) - (shift.expectedPos ?? 0)} /> },
            { id: "note", header: "Note", hideBelow: "lg", render: (shift) => shift.note ?? "—" },
          ]}
          rowKey={(shift) => shift.id}
          rows={closedShifts}
        />
      </section>
    </div>
  );
}
