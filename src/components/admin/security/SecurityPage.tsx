"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { SignedInDevices } from "@/components/account/SignedInDevices";
import { TransactionPinCard } from "@/components/admin/security/TransactionPinCard";
import { useAuth } from "@/context/auth-context";
import {
  beginMfaSetup,
  confirmMfaSetup,
  disableMfa,
  fetchMfaStatus,
  type MfaStatus,
} from "@/services/mfaApi";

/** Two-step login for the signed-in staff member. */
export function SecurityPage() {
  const { account, setAccount } = useAuth();
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [setup, setSetup] = useState<{ secret: string; qrSvg: string } | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [savedCodes, setSavedCodes] = useState(false);
  const [disabling, setDisabling] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setStatus(await fetchMfaStatus());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your security settings.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function downloadCodes(codes: string[]) {
    const text = `Attractions by Vera: two-step login recovery codes for ${account?.email ?? "your account"}\n\nEach code works once. Keep them somewhere safe and private.\n\n${codes.join("\n")}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "abv-recovery-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <PageHeading
        eyebrow="Your account"
        title="Security"
        description="Two-step login protects your account with your phone. Once it's on, set a transaction PIN for everyday sign-ins and to approve refunds, transfers, money settings and staff changes."
      />

      {error && <p className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

      {recoveryCodes ? (
        <Card className="grid gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Save your recovery codes</h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              If you lose your phone, each of these lets you sign in once. They won&apos;t be shown again. Download or
              copy them now and keep them somewhere safe, not on the same phone.
            </p>
          </div>
          <ol className="grid grid-cols-2 gap-2 rounded-md bg-surface-subtle p-4 font-mono text-sm sm:grid-cols-5">
            {recoveryCodes.map((value) => <li key={value}>{value}</li>)}
          </ol>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => downloadCodes(recoveryCodes)} variant="outline">Download as a file</Button>
            <Button onClick={() => void navigator.clipboard?.writeText(recoveryCodes.join("\n"))} variant="outline">Copy</Button>
          </div>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input checked={savedCodes} onChange={(event) => setSavedCodes(event.target.checked)} type="checkbox" />
            I&apos;ve saved my recovery codes
          </label>
          <div>
            <Button disabled={!savedCodes} onClick={() => setRecoveryCodes(null)}>Done</Button>
          </div>
        </Card>
      ) : !status ? (
        <p className="text-sm text-muted" role="status">Loading...</p>
      ) : status.enabled ? (
        <Card className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">Two-step login</h2>
            <Badge tone="success">On</Badge>
          </div>
          <p className="text-sm leading-6 text-muted">
            On since {status.enabledAt ? new Date(status.enabledAt).toLocaleDateString("en-NG", { dateStyle: "medium" }) : "setup"}.
            You have {status.recoveryCodesLeft} unused recovery code{status.recoveryCodesLeft === 1 ? "" : "s"}.
            {status.recoveryCodesLeft <= 3 &&
              " That's getting low: turn two-step login off and on again to get a new set."}
          </p>
          {disabling ? (
            <form
              className="grid max-w-sm gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void run(async () => {
                  await disableMfa(password, code.trim());
                  setDisabling(false);
                  setPassword("");
                  setCode("");
                  if (account) setAccount({ ...account, mfaEnabled: false, pinSet: false });
                  await load();
                });
              }}
            >
              <p className="text-sm text-danger">
                Without two-step login you can&apos;t refund, approve transfers, change money settings or manage staff.
              </p>
              <Input autoComplete="current-password" id="mfa-off-password" label="Password" onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
              <Input autoComplete="one-time-code" id="mfa-off-code" inputMode="numeric" label="Code from your app" onChange={(event) => setCode(event.target.value)} value={code} />
              <div className="flex flex-wrap gap-3">
                <Button disabled={busy || !password || code.trim().length < 6} type="submit" variant="outline">Turn off</Button>
                <Button onClick={() => setDisabling(false)} type="button" variant="outline">Keep it on</Button>
              </div>
            </form>
          ) : (
            <div>
              <Button onClick={() => setDisabling(true)} variant="outline">Turn off two-step login</Button>
            </div>
          )}
        </Card>
      ) : setup ? (
        <Card className="grid gap-5">
          <h2 className="text-lg font-semibold text-foreground">Set up two-step login</h2>
          <ol className="grid gap-4 text-sm leading-6 text-foreground">
            <li>
              <span className="font-semibold">1. Install an authenticator app</span> on your phone if you don&apos;t have one:
              Google Authenticator, Microsoft Authenticator or 1Password all work.
            </li>
            <li className="grid gap-3">
              <span><span className="font-semibold">2. Scan this code</span> with the app.</span>
              {/* Rendered as an image, so the server's SVG can't run anything in the page. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="QR code for your authenticator app"
                className="size-48 rounded-md border border-border bg-white p-2"
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(setup.qrSvg)}`}
              />
              <span className="text-xs text-muted">
                Can&apos;t scan? Enter this key in the app instead:{" "}
                <span className="break-all font-mono text-foreground">{setup.secret.match(/.{1,4}/g)?.join(" ")}</span>
              </span>
            </li>
            <li className="grid max-w-xs gap-2">
              <span><span className="font-semibold">3. Enter the 6-digit code</span> the app shows.</span>
              <Input autoComplete="one-time-code" id="mfa-setup-code" inputMode="numeric" label="Code" onChange={(event) => setCode(event.target.value)} value={code} />
              <Button
                disabled={busy || code.trim().length < 6}
                onClick={() =>
                  void run(async () => {
                    const codes = await confirmMfaSetup(code.trim());
                    setRecoveryCodes(codes);
                    setSetup(null);
                    setCode("");
                    if (account) setAccount({ ...account, mfaEnabled: true });
                    await load();
                  })
                }
              >
                {busy ? "Checking..." : "Turn on two-step login"}
              </Button>
            </li>
          </ol>
        </Card>
      ) : (
        <Card className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">Two-step login</h2>
            <Badge tone="warning">Off</Badge>
          </div>
          <p className="text-sm leading-6 text-muted">
            Protect your account with a code from your phone. It&apos;s needed for refunds, bank transfer approvals,
            money settings and staff changes.
          </p>
          <div>
            <Button disabled={busy} onClick={() => void run(async () => setSetup(await beginMfaSetup()))}>
              Set up two-step login
            </Button>
          </div>
        </Card>
      )}

      {!recoveryCodes && status?.enabled && (
        <TransactionPinCard
          onSaved={async () => {
            await load();
            if (account) setAccount({ ...account, pinSet: true });
          }}
          status={status}
        />
      )}

      <SignedInDevices />
    </div>
  );
}
