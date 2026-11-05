"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import {
  fetchCustomerProfile,
  updateCustomerProfile,
} from "@/services/storefrontApi";

type ProfileFields = {
  fullName: string;
  email: string;
  phone: string;
};

const blankProfile: ProfileFields = {
  fullName: "",
  email: "",
  phone: "",
};

export function AccountProfilePage() {
  const { account, setAccount } = useAuth();
  const [profile, setProfile] = useState<ProfileFields>(blankProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCustomerProfile()
      .then((res) => {
        setProfile({
          fullName: res.account.fullName ?? "",
          email: res.account.email ?? "",
          phone: res.account.phone ?? "",
        });
      })
      .catch(() => {
        if (account) {
          setProfile({
            fullName: account.fullName ?? "",
            email: account.email ?? "",
            phone: account.phone ?? "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [account]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();

    setSubmitting(true);
    try {
      const res = await updateCustomerProfile({ fullName, phone });
      setProfile({
        fullName: res.account.fullName,
        email: res.account.email,
        phone: res.account.phone ?? "",
      });
      if (account) {
        setAccount({
          ...res.account,
          roles: account.roles,
          permissions: account.permissions,
        });
      }
      setIsEditing(false);
      setMessage("Your profile has been saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="View and update your verified contact details."
          eyebrow="Customer account"
          title="Profile"
          action={
            !isEditing && !loading ? (
              <Button onClick={() => setIsEditing(true)} variant="secondary">
                {profile.fullName ? "Edit profile" : "Add details"}
              </Button>
            ) : undefined
          }
        />
        <div className="mt-6">
          <AccountNavigation currentPath="/account/profile" />
        </div>

        {message && (
          <p
            aria-live="polite"
            className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
            role="status"
          >
            {message}
          </p>
        )}
        {error && (
          <p
            aria-live="assertive"
            className="mt-5 rounded-md border border-danger/20 bg-danger/5 p-3 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-6 text-sm text-muted">Loading your profile…</p>
        ) : isEditing ? (
          <form
            className="mt-6 max-w-2xl rounded-lg border border-border bg-white p-5 sm:p-6"
            onSubmit={handleSubmit}
          >
            <div className="grid gap-4">
              <Input
                autoComplete="name"
                defaultValue={profile.fullName}
                id="profile-full-name"
                label="Full name"
                name="fullName"
                required
              />
              <Input
                autoComplete="email"
                defaultValue={profile.email}
                disabled
                id="profile-email"
                label="Email address (primary login)"
                name="email"
                type="email"
              />
              <Input
                autoComplete="tel"
                defaultValue={profile.phone}
                id="profile-phone"
                label="Phone number"
                name="phone"
                required
                type="tel"
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button disabled={submitting} type="submit" variant="secondary">
                {submitting ? "Saving…" : "Update profile"}
              </Button>
              <Button
                disabled={submitting}
                onClick={() => setIsEditing(false)}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <section
            aria-label="Profile details"
            className="mt-6 max-w-2xl rounded-lg border border-border bg-white p-5 sm:p-6"
          >
            {profile.fullName || profile.email ? (
              <dl className="grid gap-5 sm:grid-cols-2">
                {[
                  ["Full name", profile.fullName || "Not provided"],
                  ["Email address", profile.email],
                  ["Phone number", profile.phone || "Not provided"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium text-foreground">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="text-sm leading-6 text-muted">
                <p>Sign in to your account to view and update your profile details.</p>
                <div className="mt-4">
                  <ButtonLink href="/login" variant="secondary">
                    Sign in
                  </ButtonLink>
                </div>
              </div>
            )}
          </section>
        )}
        <div className="mt-6">
          <ButtonLink href="/account" variant="outline">
            Back to account overview
          </ButtonLink>
        </div>
      </Container>
    </main>
  );
}
