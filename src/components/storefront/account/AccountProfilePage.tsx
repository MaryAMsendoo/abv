"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AccountAvatar } from "@/components/storefront/account/AccountShell";
import { VerifyEmailBanner } from "@/components/storefront/account/VerifyEmailBanner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import {
  fetchCustomerAddresses,
  fetchCustomerProfile,
  updateCustomerProfile,
  type BackendAddress,
} from "@/services/storefrontApi";

type Profile = {
  fullName: string;
  email: string;
  phone: string;
  memberSince: string | null;
  emailVerified: boolean;
};

function joined(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("en-NG", { month: "long", year: "numeric" }) : null;
}

/** The customer's profile: who they are, and their personal details to edit. */
export function AccountProfilePage() {
  const { account, setAccount } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [defaultAddress, setDefaultAddress] = useState<BackendAddress | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchCustomerProfile()
      .then(({ account: loaded }) => {
        if (!active) return;
        setProfile({
          fullName: loaded.fullName ?? "",
          email: loaded.email,
          phone: loaded.phone ?? "",
          memberSince: loaded.memberSince ?? null,
          emailVerified: loaded.emailVerified ?? account?.emailVerified ?? false,
        });
        setFullName(loaded.fullName ?? "");
        setPhone(loaded.phone ?? "");
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Your profile didn't load. Refresh to try again.");
      });
    fetchCustomerAddresses()
      .then((addresses) => {
        if (active) setDefaultAddress(addresses.find((address) => address.isDefault) ?? addresses[0] ?? null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // Loaded once; the account in context only fills the verified flag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changed = profile !== null && (fullName.trim() !== profile.fullName || phone.trim() !== profile.phone);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setError("");
    if (fullName.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[+0-9().\-\s]{7,32}$/.test(phone.trim())) {
      setError("Enter a phone number we can call, e.g. 0803 000 0000.");
      return;
    }
    setSaving(true);
    try {
      const { account: saved } = await updateCustomerProfile({ fullName: fullName.trim(), phone: phone.trim() });
      setProfile({ ...profile, fullName: saved.fullName, phone: saved.phone ?? "" });
      setFullName(saved.fullName);
      setPhone(saved.phone ?? "");
      if (account) setAccount({ ...account, fullName: saved.fullName, phone: saved.phone ?? "" });
      toast("Profile saved");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your changes weren't saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6">
      <PageHeading description="How we know you, and how we reach you about your orders." eyebrow="Settings" title="Profile" />

      <VerifyEmailBanner />

      {!profile ? (
        <p className={`text-sm ${error ? "text-danger" : "text-muted"}`} role={error ? "alert" : "status"}>
          {error || "Loading your profile…"}
        </p>
      ) : (
        <>
          <section
            aria-label="Your profile"
            className="flex flex-col gap-5 rounded-lg border border-border bg-white p-5 sm:flex-row sm:items-center sm:p-6"
          >
            <AccountAvatar size="lg" />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-semibold text-foreground">{profile.fullName || "Your name"}</h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                <span className="break-all">{profile.email}</span>
                {profile.emailVerified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Not verified</Badge>}
              </p>
              {profile.memberSince && (
                <p className="mt-1 text-sm text-muted">Shopping with us since {joined(profile.memberSince)}</p>
              )}
            </div>
          </section>

          <form className="rounded-lg border border-border bg-white p-5 sm:p-6" noValidate onSubmit={save}>
            <h2 className="text-lg font-semibold text-foreground">Personal details</h2>
            <p className="mt-1 text-sm text-muted">Used on your orders and by our delivery team.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input
                autoComplete="name"
                id="profile-full-name"
                label="Full name"
                maxLength={120}
                onChange={(event) => setFullName(event.target.value)}
                required
                value={fullName}
              />
              <Input
                autoComplete="tel"
                id="profile-phone"
                inputMode="tel"
                label="Phone number"
                maxLength={32}
                onChange={(event) => setPhone(event.target.value)}
                required
                type="tel"
                value={phone}
              />
              <div className="sm:col-span-2">
                <Input disabled id="profile-email" label="Email address" readOnly type="email" value={profile.email} />
                <p className="mt-1.5 text-xs text-muted">
                  You sign in with this address. To change it, <Link className="font-medium text-brand-copper underline" href="/contact">contact us</Link>.
                </p>
              </div>
            </div>
            {error && (
              <p className="mt-4 text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Button disabled={saving || !changed} type="submit" variant="secondary">
                {saving ? "Saving…" : "Save changes"}
              </Button>
              {changed && (
                <Button
                  disabled={saving}
                  onClick={() => {
                    setFullName(profile.fullName);
                    setPhone(profile.phone);
                    setError("");
                  }}
                  type="button"
                  variant="outline"
                >
                  Undo
                </Button>
              )}
            </div>
          </form>

          <section className="rounded-lg border border-border bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">Default delivery address</h2>
              <Link className="text-sm font-semibold text-brand-copper hover:underline" href="/account/addresses">
                {defaultAddress ? "Manage addresses" : "Add an address"}
              </Link>
            </div>
            {defaultAddress ? (
              <address className="mt-3 text-sm not-italic leading-6 text-foreground">
                {defaultAddress.recipientName} · {defaultAddress.recipientPhone}
                <br />
                {defaultAddress.street}
                {defaultAddress.apartment ? `, ${defaultAddress.apartment}` : ""}
                <br />
                {defaultAddress.city}, {defaultAddress.state}
              </address>
            ) : (
              <p className="mt-3 text-sm text-muted">Save an address to check out faster.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
