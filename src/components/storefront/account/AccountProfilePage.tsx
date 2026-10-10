"use client";

import { useState, type FormEvent } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";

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
  const [profile, setProfile] = useState<ProfileFields>(blankProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setProfile({
      fullName: String(form.get("fullName") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
    });
    setIsEditing(false);
    setMessage("Profile details updated in this page only; nothing was saved or sent.");
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Preview the customer profile interface without creating or signing in to an account."
          eyebrow="Customer account"
          title="Profile"
          action={
            !isEditing ? (
              <Button onClick={() => setIsEditing(true)} variant="secondary">
                {profile.fullName ? "Edit profile" : "Add demo details"}
              </Button>
            ) : undefined
          }
        />
        <p className="mt-4 rounded-md border border-brand-copper/25 bg-brand-copper/5 p-3 text-sm leading-5 text-foreground">
          Demo profile only. Details stay in this page&apos;s temporary memory
          and clear when you leave or refresh.
        </p>
        <div className="mt-6">
          <AccountNavigation currentPath="/account/profile" />
        </div>
        {message && (
          <p
            aria-live="polite"
            className="mt-5 text-sm text-brand-copper"
            role="status"
          >
            {message}
          </p>
        )}

        {isEditing ? (
          <form
            className="mt-6 max-w-2xl rounded-lg border border-border bg-white p-5 sm:p-6"
            onSubmit={handleSubmit}
          >
            <div className="grid gap-4">
              <Input
                autoComplete="name"
                id="profile-full-name"
                label="Full name"
                name="fullName"
                required
                defaultValue={profile.fullName}
              />
              <Input
                autoComplete="email"
                id="profile-email"
                label="Email address"
                name="email"
                required
                type="email"
                defaultValue={profile.email}
              />
              <Input
                autoComplete="tel"
                id="profile-phone"
                label="Phone number"
                name="phone"
                required
                type="tel"
                defaultValue={profile.phone}
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button type="submit" variant="secondary">
                Update demo profile
              </Button>
              <Button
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
            aria-label="Demo profile details"
            className="mt-6 max-w-2xl rounded-lg border border-border bg-white p-5 sm:p-6"
          >
            {profile.fullName ? (
              <dl className="grid gap-5 sm:grid-cols-2">
                {[
                  ["Full name", profile.fullName],
                  ["Email address", profile.email],
                  ["Phone number", profile.phone],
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
              <p className="text-sm leading-6 text-muted">
                No profile details have been entered. Add demo details to
                preview how profile editing works.
              </p>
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
