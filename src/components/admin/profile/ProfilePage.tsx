"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { Difference, naira, timeOf } from "@/components/admin/store/StoreBits";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { permissionLabel } from "@/services/staffApi";
import { activityLabel, fetchMySummary, type MyTill, type StaffSummary } from "@/services/staffProfileApi";
import { changePassword, updateCustomerProfile } from "@/services/storefrontApi";

function day(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function when(iso: string): string {
  return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
}

function PersonalDetails() {
  const toast = useToast();
  const { account, setAccount } = useAuth();
  const [fullName, setFullName] = useState(account?.fullName ?? "");
  const [phone, setPhone] = useState(account?.phone ?? "");
  const [saving, setSaving] = useState(false);
  if (!account) return null;
  const changed = fullName.trim() !== account.fullName || phone.trim() !== (account.phone ?? "");
  const superAdmin = account.roles.includes("admin");

  async function save() {
    setSaving(true);
    try {
      const { account: updated } = await updateCustomerProfile({ fullName: fullName.trim(), phone: phone.trim() });
      setAccount({ ...account!, fullName: updated.fullName, phone: updated.phone });
      toast("Your details are saved.", { tone: "success", title: "Profile" });
    } catch (error) {
      toast(error instanceof Error ? error.message : "Your details weren't saved.", { tone: "error", title: "Profile" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="grid content-start gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Personal details</h2>
        <Badge tone={superAdmin ? "brand" : "neutral"}>{superAdmin ? "Super Admin" : "Sub-admin"}</Badge>
      </div>
      <Input id="profile-name" label="Full name" maxLength={120} onChange={(event) => setFullName(event.target.value)} required value={fullName} />
      <Input id="profile-phone" inputMode="tel" label="Phone" maxLength={30} onChange={(event) => setPhone(event.target.value)} value={phone} />
      <div className="grid gap-1 text-sm">
        <span className="font-medium">Email</span>
        <span className="rounded-md bg-surface px-4 py-2.5 text-muted">{account.email}</span>
        <span className="text-xs text-muted">Your sign-in email. Ask the Super Admin if it needs to change.</span>
      </div>
      <Button className="justify-self-start" disabled={!changed || !fullName.trim() || saving} onClick={() => void save()} variant="secondary">
        {saving ? "Saving…" : "Save details"}
      </Button>
    </Card>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const mismatch = confirm.length > 0 && confirm !== next;
  const ready = current && next.length >= 8 && next === confirm && next !== current;

  async function save() {
    setSaving(true);
    try {
      await changePassword(current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      toast("Password changed. You stay signed in here; other devices are signed out.", { tone: "success", title: "Password" });
    } catch (error) {
      toast(error instanceof Error ? error.message : "The password wasn't changed.", { tone: "error", title: "Password" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="grid content-start gap-4">
      <h2 className="text-lg font-semibold">Password</h2>
      <Input autoComplete="current-password" id="pw-current" label="Current password" onChange={(event) => setCurrent(event.target.value)} type="password" value={current} />
      <Input autoComplete="new-password" id="pw-new" label="New password (8 or more characters)" onChange={(event) => setNext(event.target.value)} type="password" value={next} />
      <Input
        autoComplete="new-password"
        error={mismatch ? "The two new passwords don't match." : undefined}
        id="pw-confirm"
        label="New password again"
        onChange={(event) => setConfirm(event.target.value)}
        type="password"
        value={confirm}
      />
      <Button className="justify-self-start" disabled={!ready || saving} onClick={() => void save()} variant="secondary">
        {saving ? "Changing…" : "Change password"}
      </Button>
    </Card>
  );
}

function SecurityCard() {
  const { account } = useAuth();
  if (!account) return null;
  const row = (label: string, on: boolean | undefined, hint: string, optional = false) => (
    <div className="flex items-start justify-between gap-3 border-t border-border pt-3 first:border-0 first:pt-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted">{hint}</p>
      </div>
      <Badge tone={on ? "success" : optional ? "neutral" : "warning"}>{on ? "On" : optional ? "Off" : "Not set"}</Badge>
    </div>
  );
  return (
    <Card className="grid content-start gap-3">
      <h2 className="text-lg font-semibold">Security</h2>
      {row("Two-step login (optional)", account.mfaEnabled, "A code from your authenticator app when you sign in.", true)}
      {row("Transaction PIN", account.pinSet, "Approves refunds and other money actions.")}
      <Link className="text-sm font-semibold text-brand-copper" href="/admin/security">Manage security →</Link>
    </Card>
  );
}

function TillTable({ tills }: { tills: MyTill[] }) {
  return (
    <DataTable
      caption="My tills"
      columns={[
        {
          id: "day",
          header: "Day",
          render: (till) => (
            <div>
              <p className="font-medium">{day(till.businessDay)}</p>
              <p className="text-xs text-muted">{timeOf(till.openedAt)} → {till.closedAt ? timeOf(till.closedAt) : "still open"}</p>
            </div>
          ),
        },
        { id: "sales", header: "Sales", cellClass: "tabular-nums", render: (till) => `${till.sales} · ${naira(till.salesKobo)}` },
        { id: "float", header: "Float", hideBelow: "md", cellClass: "tabular-nums", render: (till) => naira(till.openingFloatKobo) },
        {
          id: "cash",
          header: "Cash",
          render: (till) => (till.cashDifferenceKobo === null ? <Badge tone="brand">Open</Badge> : <Difference kobo={till.cashDifferenceKobo} />),
        },
        {
          id: "pos",
          header: "POS",
          hideBelow: "sm",
          render: (till) => (till.posDifferenceKobo === null ? "—" : <Difference kobo={till.posDifferenceKobo} />),
        },
        { id: "note", header: "Note", hideBelow: "lg", render: (till) => till.note ?? "—" },
      ]}
      emptyState={<EmptyState description="Tills you open and close appear here." title="No tills yet" />}
      rowKey={(till) => till.id}
      rows={tills}
    />
  );
}

export function ProfilePage() {
  const { account } = useAuth();
  const [summary, setSummary] = useState<StaffSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchMySummary()
      .then(setSummary)
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : "Your record didn't load."));
  }, []);

  if (!account) return null;
  const superAdmin = account.roles.includes("admin");
  const short = summary?.last30Days.shortKobo ?? 0;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading description="Your details, your security, and your own work in the shop." eyebrow="My account" title={account.fullName} />

      <div className="grid gap-6 lg:grid-cols-3">
        <PersonalDetails />
        <PasswordCard />
        <SecurityCard />
      </div>

      <section className="grid gap-4">
        <h2 className="text-xl font-semibold">My work</h2>
        {error ? (
          <p className="text-sm text-danger" role="alert">{error}</p>
        ) : !summary ? (
          <div aria-busy className="h-28 animate-pulse rounded-lg bg-border/60" />
        ) : (
          <>
            <StatGrid>
              <StatCard hint={`${summary.today.sales} sale${summary.today.sales === 1 ? "" : "s"}`} label="Sold today" value={naira(summary.today.salesKobo)} />
              <StatCard hint={`${summary.last30Days.sales} sales in the shop`} label="Last 30 days" value={naira(summary.last30Days.salesKobo)} />
              <StatCard
                hint={`${summary.last30Days.unbalanced} of ${summary.last30Days.tillsClosed} till(s) didn't balance`}
                label="Till shortages"
                value={short === 0 ? "None" : naira(-short)}
              />
              <StatCard hint="Counted more than expected" label="Till overs" value={summary.last30Days.overKobo === 0 ? "None" : naira(summary.last30Days.overKobo)} />
            </StatGrid>
            {summary.openTill && (
              <p className="rounded-md bg-surface px-4 py-3 text-sm">
                Your till is open since {when(summary.openTill.openedAt)}. <Link className="font-semibold text-brand-copper" href="/admin/store/till">Go to Till →</Link>
              </p>
            )}
          </>
        )}
      </section>

      <section className="grid scroll-mt-24 gap-3" id="my-tills">
        <h2 className="text-xl font-semibold">My tills <span className="text-sm font-normal text-muted">(last 90 days)</span></h2>
        {summary && <TillTable tills={summary.tills} />}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="grid content-start gap-3">
          <h2 className="text-lg font-semibold">What I can do</h2>
          {superAdmin ? (
            <p className="text-sm text-muted">Everything, as the Super Admin.</p>
          ) : account.permissions.length === 0 ? (
            <p className="text-sm text-muted">No permissions yet. Ask the Super Admin.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {account.permissions.map((code) => (
                <li className="rounded-full bg-surface px-3 py-1 text-xs font-medium" key={code}>{permissionLabel(code)}</li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="grid content-start gap-3">
          <h2 className="text-lg font-semibold">My recent activity</h2>
          {!summary ? null : summary.recentActivity.length === 0 ? (
            <p className="text-sm text-muted">Nothing yet.</p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {summary.recentActivity.map((entry, index) => (
                <li className="flex justify-between gap-3" key={`${entry.at}-${index}`}>
                  <span>{activityLabel(entry.action)}</span>
                  <span className="shrink-0 text-xs text-muted">{when(entry.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
