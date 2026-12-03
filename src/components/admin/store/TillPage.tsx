"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import {
  closeMyTill,
  fetchMyTill,
  fetchTerminalDay,
  fetchTills,
  fetchTillsToReview,
  lagosToday,
  nairaToKobo,
  openMyTill,
  recordTerminalCheck,
  reviewTill,
  type TerminalDay,
  type TillSummary,
  type TillToReview,
} from "@/services/storeSalesApi";
import { MyTillNotice } from "@/components/admin/profile/MyTillNotice";
import { StockCheck } from "./StockCheck";
import { dateTimeOf, Difference, naira, PaymentBadges, timeOf } from "./StoreBits";

function message(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

/** Shown wherever a sale can't be recorded yet: open your till first. */
export function OpenTillCard({ compact = false, onOpened }: { compact?: boolean; onOpened: (till: TillSummary) => void }) {
  const toast = useToast();
  const { account } = useAuth();
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);

  async function open() {
    setSaving(true);
    try {
      const till = await openMyTill();
      toast("Till open with an empty drawer. Sales you record are now under your name.", { tone: "success", title: "Till open" });
      onOpened(till);
    } catch (error) {
      toast(message(error, "Couldn't open the till."), { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="grid max-w-xl gap-4">
      <div>
        <h2 className="text-lg font-semibold">{compact ? "Open your till first" : "Open your till"}</h2>
        <p className="mt-1 text-sm text-muted">
          Every in-store sale is recorded under the person whose till is open. The drawer starts empty: whoever used it
          before takes out their cash, and you keep your own money apart. At closing, every naira in the drawer should
          come from your sales.
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-2 rounded-md bg-surface px-4 py-3 text-sm">
        <dt className="text-muted">Opened by</dt>
        <dd className="font-semibold">{account?.fullName}</dd>
        <dt className="text-muted">Business day</dt>
        <dd className="font-semibold">{new Date(`${lagosToday()}T12:00:00`).toLocaleDateString("en-NG", { dateStyle: "medium" })}</dd>
        <dt className="text-muted">Cash in the drawer</dt>
        <dd className="font-semibold">{naira(0)}</dd>
      </dl>
      <label className="flex items-start gap-2 text-sm">
        <input checked={confirmed} className="mt-1" onChange={(event) => setConfirmed(event.target.checked)} type="checkbox" />
        The drawer is empty, and my own money is kept apart.
      </label>
      <Button disabled={!confirmed || saving} onClick={() => void open()} variant="secondary">
        {saving ? "Opening…" : "Open till"}
      </Button>
    </Card>
  );
}

function CloseTill({ till, onClosed }: { till: TillSummary; onClosed: () => void }) {
  const toast = useToast();
  const [counted, setCounted] = useState("");
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const countedKobo = nairaToKobo(counted);
  const cashDiff = countedKobo === null ? null : countedKobo - till.expectedCashKobo;
  const unticked = till.posPayments.filter((payment) => !ticked[payment.id]);
  const problem = cashDiff !== 0 || unticked.length > 0;
  const ready = countedKobo !== null && (!problem || note.trim().length > 0);

  async function close() {
    if (countedKobo === null) return;
    setSaving(true);
    try {
      await closeMyTill({
        countedCashKobo: countedKobo,
        confirmedPaymentIds: till.posPayments.filter((payment) => ticked[payment.id]).map((payment) => payment.id),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      // Everything starts empty for the next session.
      setCounted("");
      setTicked({});
      setNote("");
      toast(problem ? "Till closed with a difference. It's recorded with your note." : "Till closed. Everything balances.", {
        tone: problem ? "warning" : "success",
        title: "Till closed",
      });
      onClosed();
    } catch (error) {
      toast(message(error, "Couldn't close the till."), { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="grid gap-5">
      <h2 className="text-lg font-semibold">Close your till</h2>
      <div className="grid gap-4 sm:grid-cols-[1fr_14rem] sm:items-end">
        <dl className="grid gap-1 text-sm">
          {till.openingFloatKobo > 0 && (
            <div className="flex justify-between gap-3"><dt className="text-muted">Opening cash</dt><dd className="tabular-nums">{naira(till.openingFloatKobo)}</dd></div>
          )}
          <div className="flex justify-between gap-3"><dt className="text-muted">{till.openingFloatKobo > 0 ? "+ Cash sales" : "Cash sales"}</dt><dd className="tabular-nums">{naira(till.cashSalesKobo)}</dd></div>
          <div className="flex justify-between gap-3 border-t border-border pt-1 font-semibold">
            <dt>Cash you should have</dt>
            <dd className="tabular-nums">{naira(till.expectedCashKobo)}</dd>
          </div>
          {cashDiff !== null && <div className="pt-1"><Difference kobo={cashDiff} /></div>}
        </dl>
        <Input id="close-cash" label="Cash counted now (naira)" onChange={(event) => setCounted(event.target.value)} step="any" type="number" value={counted} />
      </div>

      <fieldset className="grid gap-2 border-t border-border pt-4">
        <legend className="text-sm font-semibold">Your POS payments ({naira(till.posRecordedKobo)})</legend>
        <p className="text-xs text-muted">Find each one on the terminal&apos;s transaction list by its reference and tick it.</p>
        {till.posPayments.length === 0 ? (
          <p className="text-sm text-muted">No POS payments in this session.</p>
        ) : (
          till.posPayments.map((payment) => (
            <label className="flex flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2 text-sm" key={payment.id}>
              <input
                checked={Boolean(ticked[payment.id])}
                onChange={(event) => setTicked((current) => ({ ...current, [payment.id]: event.target.checked }))}
                type="checkbox"
              />
              <span className="font-medium">{payment.terminalName}</span>
              <span className="text-muted">Ref {payment.reference} · {payment.orderNumber}</span>
              <span className="ml-auto font-semibold tabular-nums">{naira(payment.amountKobo)}</span>
            </label>
          ))
        )}
      </fieldset>

      {problem && countedKobo !== null && (
        <Textarea
          id="close-note"
          label="What happened? (needed when the cash is off or a POS payment can't be found)"
          maxLength={1000}
          onChange={(event) => setNote(event.target.value)}
          required
          rows={3}
          value={note}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">After closing, a new sale needs the till opened again.</p>
        <Button disabled={!ready || saving} onClick={() => void close()} variant="secondary">
          {saving ? "Closing…" : `Close till & hand over ${naira(countedKobo ?? 0)}`}
        </Button>
      </div>
    </Card>
  );
}

function TerminalChecks({ day, terminals, onSaved }: { day: string; terminals: TerminalDay[]; onSaved: () => void }) {
  const toast = useToast();
  const [slips, setSlips] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const shown = terminals.filter((terminal) => terminal.isActive || terminal.payments > 0 || terminal.check);

  async function save(terminal: TerminalDay) {
    const slipKobo = nairaToKobo(slips[terminal.terminalId] ?? "");
    if (slipKobo === null) return;
    setSaving(terminal.terminalId);
    try {
      const note = notes[terminal.terminalId]?.trim();
      await recordTerminalCheck(terminal.terminalId, { day, slipTotalKobo: slipKobo, ...(note ? { note } : {}) });
      toast(`${terminal.name} checked for the day.`, { tone: "success", title: "POS check saved" });
      setSlips((current) => ({ ...current, [terminal.terminalId]: "" }));
      onSaved();
    } catch (error) {
      toast(message(error, "Couldn't save the check."), { tone: "error" });
    } finally {
      setSaving(null);
    }
  }

  return (
    <Card className="grid gap-4">
      <div>
        <h2 className="text-lg font-semibold">Check each POS terminal</h2>
        <p className="text-sm text-muted">
          Several people may use the same POS, so each terminal is checked once a day: the total on its end-of-day slip
          against every POS payment recorded on it that day.
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-muted">
          No POS terminals yet. <Link className="font-semibold text-brand-copper" href="/admin/settings/pos">Add them in Settings</Link>.
        </p>
      ) : (
        shown.map((terminal) => {
          const slip = slips[terminal.terminalId] ?? "";
          const slipKobo = nairaToKobo(slip);
          return (
            <div className="grid gap-3 border-t border-border pt-3 md:grid-cols-[1fr_22rem] md:items-start" key={terminal.terminalId}>
              <div className="grid gap-1 text-sm">
                <p className="font-semibold">{terminal.name} · {terminal.location}</p>
                <p className="text-muted">
                  Recorded: {naira(terminal.recordedKobo)} ({terminal.payments} payment{terminal.payments === 1 ? "" : "s"})
                </p>
                {terminal.check && (
                  <p>
                    Slip {naira(terminal.check.slipTotalKobo)} · <Difference kobo={terminal.check.slipTotalKobo - terminal.check.recordedKobo} />
                    <span className="block text-xs text-muted">
                      Checked by {terminal.check.checkedBy}, {dateTimeOf(terminal.check.checkedAt)}
                      {terminal.check.note ? ` · ${terminal.check.note}` : ""}
                    </span>
                  </p>
                )}
                {slipKobo !== null && <Difference kobo={slipKobo - terminal.recordedKobo} />}
              </div>
              <div className="grid gap-2">
                <Input
                  id={`slip-${terminal.terminalId}`}
                  label={terminal.check ? "Correct the slip total (naira)" : "Total on its end-of-day slip (naira)"}
                  onChange={(event) => setSlips((current) => ({ ...current, [terminal.terminalId]: event.target.value }))}
                  step="any"
                  type="number"
                  value={slip}
                />
                {slipKobo !== null && slipKobo !== terminal.recordedKobo && (
                  <input
                    aria-label={`Note for ${terminal.name}`}
                    className="min-h-10 rounded-md border border-border bg-surface px-3 text-sm"
                    maxLength={1000}
                    onChange={(event) => setNotes((current) => ({ ...current, [terminal.terminalId]: event.target.value }))}
                    placeholder="Why it differs (optional)"
                    value={notes[terminal.terminalId] ?? ""}
                  />
                )}
                <Button
                  className="min-h-10"
                  disabled={slipKobo === null || saving === terminal.terminalId}
                  onClick={() => void save(terminal)}
                  variant="outline"
                >
                  {saving === terminal.terminalId ? "Saving…" : "Save check"}
                </Button>
              </div>
            </div>
          );
        })
      )}
    </Card>
  );
}

function DayTills({ tills }: { tills: TillSummary[] }) {
  return (
    <DataTable
      caption="Tills for the day"
      columns={[
        {
          id: "who",
          header: "Opened by",
          render: (till) => (
            <div>
              <p className="font-semibold">{till.openedBy.name}</p>
              <p className="text-xs text-muted">{timeOf(till.openedAt)} → {till.closedAt ? timeOf(till.closedAt) : "still open"}</p>
            </div>
          ),
        },
        { id: "sales", header: "Sales", cellClass: "tabular-nums", render: (till) => till.sales.length },
        {
          id: "cash",
          header: "Cash (expected / counted)",
          cellClass: "tabular-nums",
          render: (till) => `${naira(till.expectedCashKobo)} / ${till.counted ? naira(till.counted.cashKobo) : "—"}`,
        },
        {
          id: "pos",
          header: "POS (recorded / found)",
          hideBelow: "lg",
          cellClass: "tabular-nums",
          render: (till) => `${naira(till.posRecordedKobo)} / ${till.counted ? naira(till.counted.posConfirmedKobo) : "—"}`,
        },
        {
          id: "result",
          header: "Result",
          render: (till) =>
            !till.counted ? (
              <Badge tone="brand">Open</Badge>
            ) : (
              <div>
                <Difference kobo={till.counted.cashKobo - till.expectedCashKobo + till.counted.posConfirmedKobo - till.posRecordedKobo} />
                {till.review && (
                  <p className="text-xs text-muted">
                    Accepted by {till.review.by}
                    {till.review.note ? `: ${till.review.note}` : ""}
                  </p>
                )}
              </div>
            ),
        },
        { id: "note", header: "Note", hideBelow: "md", render: (till) => till.counted?.note ?? "—" },
      ]}
      emptyState={<EmptyState description="Nobody opened a till on this day." title="No tills" />}
      rowKey={(till) => till.id}
      rows={tills}
    />
  );
}

/** Tills that closed short: the Super Admin accepts each one (or follows it up first). */
function ShortTills({ onChanged }: { onChanged: () => void }) {
  const toast = useToast();
  const [tills, setTills] = useState<TillToReview[] | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setTills(await fetchTillsToReview());
    } catch {
      setTills([]);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function accept(till: TillToReview) {
    setSaving(till.id);
    try {
      await reviewTill(till.id, notes[till.id] ?? "");
      toast(`${till.openedBy}'s till is accepted.`, { tone: "success", title: "Till accepted" });
      await load();
      onChanged();
    } catch (error) {
      toast(message(error, "Couldn't accept the till."), { tone: "error" });
    } finally {
      setSaving(null);
    }
  }

  if (!tills || tills.length === 0) return null;
  return (
    <Card className="grid gap-4 border-danger/40" id="short-tills">
      <div>
        <h2 className="text-lg font-semibold">Tills that didn&apos;t balance ({tills.length})</h2>
        <p className="text-sm text-muted">Read the note, talk to the person if needed, then accept it. Accepted tills leave this list.</p>
      </div>
      {tills.map((till) => (
        <div className="grid gap-3 border-t border-border pt-3 md:grid-cols-[1fr_20rem] md:items-start" key={till.id}>
          <div className="grid gap-1 text-sm">
            <p className="font-semibold">
              {till.openedBy} · {new Date(`${till.businessDay}T12:00:00Z`).toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "UTC" })}
            </p>
            <p>
              {till.cashDifferenceKobo !== 0 && <>Cash: <Difference kobo={till.cashDifferenceKobo} /> </>}
              {till.posDifferenceKobo !== 0 && <>POS: <Difference kobo={till.posDifferenceKobo} /></>}
            </p>
            <p className="text-muted">Their note: {till.note ?? "none"}</p>
            {till.shortagesIn30Days > 1 && (
              <p className="font-semibold text-danger">{till.shortagesIn30Days} short tills from {till.openedBy} in the last 30 days.</p>
            )}
          </div>
          <div className="grid gap-2">
            <input
              aria-label={`Your note on ${till.openedBy}'s till`}
              className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
              maxLength={1000}
              onChange={(event) => setNotes((current) => ({ ...current, [till.id]: event.target.value }))}
              placeholder="Your note (optional), e.g. deducted from pay"
              value={notes[till.id] ?? ""}
            />
            <Button disabled={saving === till.id} onClick={() => void accept(till)} variant="outline">
              {saving === till.id ? "Saving…" : "Accept"}
            </Button>
          </div>
        </div>
      ))}
    </Card>
  );
}

export function TillPage() {
  const { account } = useAuth();
  const canSell = account?.permissions.includes("store_sales.record") ?? false;
  const canReview = account?.permissions.includes("store_sales.review") ?? false;
  const canApprove = account?.permissions.includes("store_controls.approve") ?? false;
  const canStock = (account?.permissions.includes("inventory.read") ?? false) || canReview;
  const canTill = canSell || canReview;
  const [tab, setTab] = useState<"till" | "stock">("till");
  // #stock-check opens the stock check straight away (links from elsewhere).
  useEffect(() => {
    const follow = () => {
      if (window.location.hash === "#stock-check" || !canTill) setTab("stock");
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [canTill]);
  const [till, setTill] = useState<TillSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [day, setDay] = useState(lagosToday());
  const [tills, setTills] = useState<TillSummary[]>([]);
  const [terminals, setTerminals] = useState<TerminalDay[]>([]);
  const [reviewError, setReviewError] = useState("");

  const loadMine = useCallback(async () => {
    if (!canSell) {
      setLoading(false);
      return;
    }
    setError("");
    try {
      setTill(await fetchMyTill());
    } catch (requestError) {
      setError(message(requestError, "Couldn't load your till."));
    } finally {
      setLoading(false);
    }
  }, [canSell]);

  const loadDay = useCallback(async () => {
    if (!canReview) return;
    setReviewError("");
    try {
      const [dayTills, dayTerminals] = await Promise.all([fetchTills(day), fetchTerminalDay(day)]);
      setTills(dayTills);
      setTerminals(dayTerminals);
    } catch (requestError) {
      setReviewError(message(requestError, "Couldn't load the day's tills."));
    }
  }, [canReview, day]);

  useEffect(() => {
    void loadMine();
  }, [loadMine]);
  useEffect(() => {
    void loadDay();
  }, [loadDay]);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Store sales"
        title="Till"
        description="Open your till before selling and close it when you finish. Sales are recorded under your open till, so closing shows exactly what you should hand over."
      />

      {canStock && canTill && (
        <div aria-label="Till or stock" className="inline-flex justify-self-start rounded-lg border border-border bg-white p-1" role="group">
          {([["till", "Till"], ["stock", "Stock check"]] as const).map(([key, label]) => (
            <button
              aria-pressed={tab === key}
              className={`min-h-9 rounded-md px-4 text-sm font-medium transition-colors ${tab === key ? "bg-foreground text-white" : "text-muted hover:text-foreground"}`}
              key={key}
              onClick={() => setTab(key)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {tab === "stock" && canStock && <StockCheck />}

      {tab === "till" && <MyTillNotice />}

      {tab === "till" && canApprove && <ShortTills onChanged={() => void loadDay()} />}

      {tab === "till" && canSell &&
        (loading ? (
          <div aria-busy className="h-48 animate-pulse rounded-lg bg-border/60" />
        ) : error ? (
          <EmptyState action={<Button onClick={() => void loadMine()} variant="outline">Try again</Button>} description={error} title="Your till didn't load" />
        ) : !till ? (
          <OpenTillCard onOpened={(opened) => { setTill(opened); void loadDay(); }} />
        ) : (
          <>
            {till.fromEarlierDay && (
              <p className="rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm" role="alert">
                <strong>This till was opened on {till.businessDay} and never closed.</strong> Close it below before you
                record new sales; each till belongs to one day.
              </p>
            )}
            <Card className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Your till · {till.openedBy.name}</h2>
                  <p className="text-sm text-muted">
                    Open since {dateTimeOf(till.openedAt)}
                    {till.openingFloatKobo > 0 ? ` · opening cash ${naira(till.openingFloatKobo)}` : ""} · {till.sales.length} sale(s)
                  </p>
                </div>
                <Badge tone="success">Open</Badge>
              </div>
              {till.sales.length === 0 ? (
                <p className="rounded-md bg-surface px-4 py-3 text-sm text-muted">
                  No sales yet.{" "}
                  {!till.fromEarlierDay && <Link className="font-semibold text-brand-copper" href="/admin/store/sell">Record a sale →</Link>}
                </p>
              ) : (
                <DataTable
                  caption="Sales in this till"
                  columns={[
                    { id: "n", header: "Sale", render: (sale) => <span className="font-semibold">{sale.orderNumber}</span> },
                    { id: "t", header: "Time", render: (sale) => timeOf(sale.createdAt) },
                    {
                      id: "p",
                      header: "Paid by",
                      render: (sale) => (
                        <PaymentBadges
                          payments={sale.payments.map((payment) => ({ method: payment.method, amountKobo: payment.amountKobo, terminal: payment.terminalName }))}
                          showAmounts
                        />
                      ),
                    },
                    { id: "a", header: "Total", cellClass: "tabular-nums font-semibold", render: (sale) => naira(sale.totalKobo) },
                  ]}
                  rowKey={(sale) => sale.orderId}
                  rows={till.sales}
                />
              )}
            </Card>
            <CloseTill onClosed={() => { setTill(null); void loadDay(); }} till={till} />
          </>
        ))}

      {tab === "till" && canReview && (
        <section className="grid gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-6">
            <div>
              <h2 className="text-xl font-semibold">Every till for the day</h2>
              <p className="text-sm text-muted">Each till is recorded under the person who opened it.</p>
            </div>
            <label className="grid gap-1 text-sm font-medium">
              Day
              <input
                className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
                max={lagosToday()}
                onChange={(event) => event.target.value && setDay(event.target.value)}
                type="date"
                value={day}
              />
            </label>
          </div>
          {reviewError ? (
            <EmptyState action={<Button onClick={() => void loadDay()} variant="outline">Try again</Button>} description={reviewError} title="The day didn't load" />
          ) : (
            <>
              <DayTills tills={tills} />
              <TerminalChecks day={day} onSaved={() => void loadDay()} terminals={terminals} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
