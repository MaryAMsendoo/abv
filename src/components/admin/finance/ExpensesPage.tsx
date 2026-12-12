"use client";

// Finance → Expenses (Super Admin only: expenses.manage). Record what the shop
// spends that isn't stock (rent, transport, salaries, power...): the date, what
// it was for and how much; who recorded it is saved automatically. The Finance
// page takes these off the profit to show net profit.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { DataTable } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { useStepUp } from "@/components/admin/security/StepUpProvider";
import { DateFilter, rangeFor } from "@/components/admin/store/ReportBits";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  EXPENSE_CATEGORIES,
  expenseCategoryLabel,
  fetchExpenses,
  recordExpense,
  removeExpense,
  type Expense,
  type ExpenseCategory,
  type ExpenseList,
} from "@/services/financeApi";
import { nairaToKobo } from "@/services/storeSalesApi";

const naira = (kobo: number) => formatNaira(kobo / 100);

/** Today in Lagos, YYYY-MM-DD. */
function lagosToday() {
  return new Date(Date.now() + 3_600_000).toISOString().slice(0, 10);
}

const niceDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export function ExpensesPage() {
  const toast = useToast();
  const stepUp = useStepUp();
  const [range, setRange] = useState(() => rangeFor("30"));
  const [list, setList] = useState<ExpenseList | null>(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<Expense | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setList(await fetchExpenses(range.from, range.to));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Couldn't load the expenses.");
    }
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(expense: Expense) {
    setConfirming(null);
    setRemoving(expense.id);
    try {
      await stepUp(() => removeExpense(expense.id));
      toast("Expense removed.", { tone: "success", title: "Expenses" });
      await load();
    } catch (removeError) {
      toast(removeError instanceof Error ? removeError.message : "The expense wasn't removed.", { tone: "error" });
    } finally {
      setRemoving(null);
    }
  }

  const top = list?.byCategory.length ? [...list.byCategory].sort((a, b) => b.amountKobo - a.amountKobo)[0] : null;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={<ButtonLink href="/admin/finance#profit" variant="outline">See profit</ButtonLink>}
        eyebrow="Finance"
        title="Expenses"
        description="Money the shop spends that isn't stock: rent, transport, salaries, electricity and more. Only you can see and record them. The Finance page takes them off your profit."
      />

      <ExpenseForm
        onSaved={async () => {
          await load();
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Recorded expenses</h2>
        <DateFilter onChange={setRange} value={range} />
      </div>

      {error && (
        <EmptyState action={<Button onClick={() => void load()} variant="outline">Try again</Button>} description={error} title="Expenses unavailable" />
      )}
      {!list && !error && <p className="text-sm text-muted" role="status">Loading expenses...</p>}

      {list && (
        <>
          <StatGrid>
            <StatCard hint={range.label} label="Total spent" value={naira(list.totalKobo)} />
            <StatCard hint="In this period" label="Expenses" value={String(list.expenses.length)} />
            <StatCard
              hint={top ? naira(top.amountKobo) : "Nothing yet"}
              label="Biggest type"
              value={top ? expenseCategoryLabel(top.category) : "—"}
            />
          </StatGrid>

          {list.byCategory.length > 0 && (
            <section className="grid gap-3">
              <h3 className="text-base font-semibold text-foreground">By type</h3>
              <DataTable
                caption="Expenses by type"
                columns={[
                  { id: "type", header: "Type", render: (row) => expenseCategoryLabel(row.category) },
                  { id: "count", header: "Expenses", cellClass: "tabular-nums", render: (row) => row.count },
                  { id: "amount", header: "Amount", cellClass: "tabular-nums font-semibold", render: (row) => naira(row.amountKobo) },
                  {
                    id: "share",
                    header: "Share",
                    hideBelow: "sm",
                    cellClass: "tabular-nums",
                    render: (row) => `${list.totalKobo ? Math.round((row.amountKobo / list.totalKobo) * 100) : 0}%`,
                  },
                ]}
                rowKey={(row) => row.category}
                rows={[...list.byCategory].sort((a, b) => b.amountKobo - a.amountKobo)}
              />
            </section>
          )}

          <section className="grid gap-3">
            <h3 className="text-base font-semibold text-foreground">Every expense</h3>
            <DataTable
              caption="Every expense in the period"
              columns={[
                { id: "date", header: "Date", render: (row) => niceDay(row.spentOn) },
                {
                  id: "for",
                  header: "What it was for",
                  render: (row) => (
                    <span className="grid">
                      <span className="font-medium text-foreground">{row.description}</span>
                      <span className="text-xs text-muted">{expenseCategoryLabel(row.category)}</span>
                    </span>
                  ),
                },
                { id: "amount", header: "Amount", cellClass: "tabular-nums font-semibold", render: (row) => naira(row.amountKobo) },
                {
                  id: "by",
                  header: "Recorded by",
                  hideBelow: "md",
                  render: (row) => (
                    <span className="grid">
                      <span>{row.recordedBy}</span>
                      <span className="text-xs text-muted">{formatDateTime(row.createdAt)}</span>
                    </span>
                  ),
                },
                {
                  id: "remove",
                  header: "",
                  render: (row) => (
                    <Button disabled={removing === row.id} onClick={() => setConfirming(row)} variant="outline">
                      {removing === row.id ? "Removing..." : "Remove"}
                    </Button>
                  ),
                },
              ]}
              emptyState={<EmptyState description="Expenses you record for these dates show here." title="No expenses yet" />}
              rowKey={(row) => row.id}
              rows={list.expenses}
            />
          </section>
        </>
      )}

      <ConfirmDialog
        confirmLabel="Remove expense"
        description={
          confirming
            ? `"${confirming.description}" (${naira(confirming.amountKobo)}, ${niceDay(confirming.spentOn)}) will no longer count against profit. You'll be asked for your PIN.`
            : ""
        }
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming) void remove(confirming);
        }}
        open={confirming !== null}
        title="Remove this expense?"
      />
    </div>
  );
}

function ExpenseForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const toast = useToast();
  const today = lagosToday();
  const [spentOn, setSpentOn] = useState(today);
  const [category, setCategory] = useState<ExpenseCategory | "">("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);

  const amountKobo = nairaToKobo(amount);
  const errors = {
    spentOn: !spentOn ? "Choose the date." : spentOn > today ? "The date can't be in the future." : "",
    category: category ? "" : "Choose the type of expense.",
    description: description.trim() ? "" : "Say what the money was for.",
    amount: amountKobo !== null && amountKobo > 0 ? "" : "Enter how much was spent.",
  };
  const valid = !Object.values(errors).some(Boolean);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (!valid || !category || amountKobo === null) return;
    setSaving(true);
    try {
      await recordExpense({ spentOn, amountKobo, category, description: description.trim() });
      toast(`${description.trim()}: ${naira(amountKobo)} recorded.`, { tone: "success", title: "Expenses" });
      setDescription("");
      setAmount("");
      setCategory("");
      setTried(false);
      await onSaved();
    } catch (saveError) {
      toast(saveError instanceof Error ? saveError.message : "The expense wasn't saved.", { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold text-foreground">Record an expense</h2>
      <p className="mt-1 text-sm text-muted">Your name and the time are saved with it.</p>
      <form className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-[10rem_14rem_minmax(0,1fr)_11rem_auto] xl:items-start" noValidate onSubmit={(event) => void submit(event)}>
        <Input
          error={tried ? errors.spentOn : undefined}
          id="expense-date"
          label="Date"
          max={today}
          onChange={(event) => setSpentOn(event.target.value)}
          required
          type="date"
          value={spentOn}
        />
        <div className="grid gap-1.5">
          <Select id="expense-type" label="Type" onChange={(event) => setCategory(event.target.value as ExpenseCategory)} required value={category}>
            <option value="">Choose…</option>
            {EXPENSE_CATEGORIES.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.label}
              </option>
            ))}
          </Select>
          {tried && errors.category && <p className="text-sm text-danger">{errors.category}</p>}
        </div>
        <Input
          error={tried ? errors.description : undefined}
          id="expense-for"
          label="What it was for"
          maxLength={300}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="e.g. Dispatch rider to Lekki"
          required
          value={description}
        />
        <Input
          error={tried ? errors.amount : undefined}
          id="expense-amount"
          label="Amount (NGN)"
          onChange={(event) => setAmount(event.target.value)}
          placeholder="e.g. 5,000"
          required
          step="any"
          type="number"
          value={amount}
        />
        <div className="grid gap-1.5">
          <span aria-hidden="true" className="hidden text-sm xl:block">&nbsp;</span>
          <Button disabled={saving} type="submit">
            {saving ? "Saving..." : "Save expense"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
