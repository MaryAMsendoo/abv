"use client";

import { SignedInDevices } from "@/components/account/SignedInDevices";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";

export function AccountSecurityPage() {
  const { account, loading } = useAuth();

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="See where you're signed in and sign out devices you don't use."
          eyebrow="Customer account"
          title="Security"
        />
        <div className="mt-6">
          <AccountNavigation currentPath="/account/security" />
        </div>
        <div className="max-w-2xl">
          {loading ? (
            <p className="text-sm text-muted" role="status">Loading...</p>
          ) : account ? (
            <div className="grid gap-6">
              <SignedInDevices />
              <section className="rounded-lg border border-border bg-white p-5 text-sm leading-6 text-muted sm:p-6">
                <h2 className="text-lg font-semibold text-foreground">Password</h2>
                <p className="mt-1">
                  We&apos;ll email you a link to choose a new password. Changing it signs you out on every device,
                  including this one.
                </p>
                <div className="mt-4">
                  <ButtonLink href="/forgot-password" variant="outline">Change my password</ButtonLink>
                </div>
              </section>
            </div>
          ) : (
            <div className="text-sm leading-6 text-muted">
              <p>Sign in to see your devices.</p>
              <div className="mt-4">
                <ButtonLink href="/login" variant="secondary">Sign in</ButtonLink>
              </div>
            </div>
          )}
        </div>
      </Container>
    </main>
  );
}
