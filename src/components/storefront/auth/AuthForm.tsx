"use client";

import { useIsAdminHost } from "@/lib/admin-host";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PinInput } from "@/components/ui/PinInput";
import { QuickPinSignIn, type QuickSignInInfo } from "@/components/storefront/auth/QuickPinSignIn";
import { api } from "@/lib/api";
import { useAuth, type Account } from "@/context/auth-context";

import { useNoticeToast } from "@/components/ui/Toast";
type AuthFormProps = {
  mode: "login" | "register";
};

export function AuthForm({ mode }: AuthFormProps) {
  const staffAddress = useIsAdminHost();
  const isRegistration = mode === "register";
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAccount } = useAuth();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Two-step login: after a correct password, the code from the app.
  const [challenge, setChallenge] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  // "pin" on a device used recently; "totp" (authenticator) otherwise.
  const [method, setMethod] = useState<"pin" | "totp">("totp");
  // A recovery code is longer than 6 digits, so it gets a normal field.
  const [useRecovery, setUseRecovery] = useState(false);
  const [signInEmail, setSignInEmail] = useState("");
  // Staff who signed in fully on this browser in the last 24 hours: PIN only.
  const [quick, setQuick] = useState<QuickSignInInfo | null>(null);
  const [notice, setNotice] = useNoticeToast();
  // Signed out by the admin's 30-minute inactivity rule: say so on the form.
  const idleSignOut = searchParams.get("idle") === "1";

  useEffect(() => {
    if (isRegistration) return;
    let active = true;
    api<{ data: { available: boolean; fullName?: string; emailHint?: string } }>("/auth/quick")
      .then(({ data }) => {
        if (active && data.available && data.fullName) {
          setQuick({ fullName: data.fullName, emailHint: data.emailHint ?? "" });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isRegistration]);

  function goOn() {
    const returnUrl = searchParams.get("returnUrl");
    const safeDest = returnUrl && returnUrl.startsWith("/") && !returnUrl.startsWith("//") ? returnUrl : "/account";
    router.push(safeDest);
    router.refresh();
  }

  async function submitCode(event?: FormEvent<HTMLFormElement>, typed?: string) {
    event?.preventDefault();
    if (!challenge || submitting) return;
    const code = (typed ?? mfaCode).trim();
    if (code.length < 6) return;
    setError("");
    setSubmitting(true);
    try {
      const { account } = await api<{ account: Account }>("/auth/login/mfa", {
        method: "POST",
        body: JSON.stringify({ challenge, code }),
      });
      setAccount(account);
      goOn();
    } catch (err) {
      if (err instanceof Error && /expired|sign in again/i.test(err.message)) {
        setChallenge(null);
        setMfaCode("");
      }
      setMfaCode("");
      setError(
        err instanceof Error
          ? err.message
          : method === "pin"
            ? "That PIN didn't work. Try again."
            : "That code didn't work. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (isRegistration && password !== confirmPassword) {
      setError("The two passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      const body = isRegistration
        ? {
            email,
            password,
            first_name: String(formData.get("firstName") ?? "").trim(),
            last_name: String(formData.get("lastName") ?? "").trim(),
            phone: String(formData.get("phone") ?? "").trim(),
            marketing_opt_in: formData.get("offers") === "yes",
          }
        : { email, password };

      const result = await api<{ account?: Account; mfaRequired?: boolean; challenge?: string; method?: "pin" | "totp" }>(
        isRegistration ? "/auth/register" : "/auth/login",
        { method: "POST", body: JSON.stringify(body) },
      );
      if (result.mfaRequired && result.challenge) {
        setChallenge(result.challenge);
        setMethod(result.method === "pin" ? "pin" : "totp");
        setUseRecovery(false);
        setMfaCode("");
        setSignInEmail(typeof body.email === "string" ? body.email : "");
        return;
      }
      if (result.account) setAccount(result.account);
      goOn();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:items-stretch lg:gap-12 lg:px-8">
        <section className="relative hidden min-h-[32rem] overflow-hidden rounded-lg bg-[#101010] p-8 text-white sm:p-10 lg:flex lg:flex-col lg:justify-end">
          <Image
            alt=""
            className="object-contain p-12 opacity-90"
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 50vw"
            src="/assets/gucchi-bag.png"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent"
          />
          <div className="relative z-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-gold">
              Attractions by Vera
            </p>
            <h1 className="mt-3 max-w-md text-3xl font-semibold tracking-tight sm:text-4xl">
              {isRegistration ? "Create an account" : staffAddress ? "Staff sign-in" : "Welcome back"}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/75">
              New arrivals and favourites, delivered across Nigeria.
            </p>
          </div>
        </section>

        <section className="flex min-h-[32rem] items-center">
          <div className="mx-auto w-full max-w-lg">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-copper">
              Your account
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {isRegistration ? "Create an account" : quick ? "Quick sign-in" : challenge ? "One more step" : "Log in"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {isRegistration
                ? "Enter your details to create an account."
                : quick
                  ? "You signed in on this device today, so your PIN is enough."
                  : challenge
                    ? "Your password was right."
                    : "Enter your email and password to sign in."}
            </p>

            {idleSignOut && !isRegistration && !challenge && (
              <p className="mt-4 rounded-md border border-brand-copper/30 bg-brand-copper/5 px-3 py-2 text-sm text-foreground" role="status">
                You were signed out after 30 minutes without activity. Sign in again to continue.
              </p>
            )}
            {notice && !quick && (
              <p className="mt-5 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-foreground" role="status">
                {notice}
              </p>
            )}
            {quick ? (
              <QuickPinSignIn
                info={quick}
                onSignedIn={(account) => {
                  setAccount(account);
                  // Quick sign-in is for staff: straight back to the admin area.
                  const returnUrl = searchParams.get("returnUrl");
                  const safe = returnUrl && returnUrl.startsWith("/") && !returnUrl.startsWith("//") ? returnUrl : "/admin";
                  router.push(safe);
                  router.refresh();
                }}
                onUseFullSignIn={(message) => {
                  setQuick(null);
                  setNotice(message ?? "");
                }}
              />
            ) : challenge ? (
              <form className="mt-7 grid gap-6" onSubmit={(event) => void submitCode(event)}>
                <div>
                  <h3 className="text-xl font-semibold text-foreground">
                    {method === "pin" ? "Enter your PIN" : useRecovery ? "Use a recovery code" : "Enter your app code"}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    {method === "pin"
                      ? "Enter your 6-digit transaction PIN to finish signing in."
                      : useRecovery
                        ? "Type one of the recovery codes you saved when you set up two-step login. Each works once."
                        : "This device is new to your account, or it's been a while. Enter the 6-digit code from your authenticator app."}
                    {signInEmail && <span className="block text-foreground">{signInEmail}</span>}
                  </p>
                </div>

                {useRecovery ? (
                  <Input
                    autoComplete="one-time-code"
                    autoFocus
                    id="auth-recovery-code"
                    label="Recovery code"
                    maxLength={12}
                    onChange={(event) => setMfaCode(event.target.value)}
                    placeholder="abcde-12345"
                    value={mfaCode}
                  />
                ) : (
                  <PinInput
                    autoFocus
                    disabled={submitting}
                    id="auth-mfa-code"
                    invalid={Boolean(error)}
                    key={method}
                    label={method === "pin" ? "Transaction PIN" : "Authenticator code"}
                    masked={method === "pin"}
                    onChange={(next) => {
                      setMfaCode(next);
                      if (error) setError("");
                    }}
                    onComplete={(full) => void submitCode(undefined, full)}
                    value={mfaCode}
                  />
                )}

                {error && (
                  <p className="text-sm text-danger" role="alert">
                    {error}
                  </p>
                )}
                <Button className="w-full" disabled={submitting || mfaCode.trim().length < 6} type="submit">
                  {submitting ? "Checking..." : "Continue"}
                </Button>

                <div className="grid justify-items-start gap-2 text-sm">
                  {method === "pin" ? (
                    <button
                      className="text-muted underline underline-offset-4 hover:text-foreground"
                      onClick={() => {
                        setMethod("totp");
                        setMfaCode("");
                        setError("");
                      }}
                      type="button"
                    >
                      Forgot your PIN? Use the authenticator code instead
                    </button>
                  ) : (
                    <button
                      className="text-muted underline underline-offset-4 hover:text-foreground"
                      onClick={() => {
                        setUseRecovery((current) => !current);
                        setMfaCode("");
                        setError("");
                      }}
                      type="button"
                    >
                      {useRecovery ? "Use the authenticator code instead" : "Lost your phone? Use a recovery code"}
                    </button>
                  )}
                  <button
                    className="text-muted underline underline-offset-4 hover:text-foreground"
                    onClick={() => {
                      setChallenge(null);
                      setMfaCode("");
                      setError("");
                    }}
                    type="button"
                  >
                    Use a different account
                  </button>
                </div>
              </form>
            ) : (
            <form className="mt-7 grid gap-5" onSubmit={handleSubmit}>
              {isRegistration && (
                <>
                  <Input
                    autoComplete="given-name"
                    id="auth-first-name"
                    label="First name"
                    name="firstName"
                    required
                  />
                  <Input
                    autoComplete="family-name"
                    id="auth-last-name"
                    label="Last name"
                    name="lastName"
                    required
                  />
                  <Input
                    autoComplete="tel"
                    id="auth-phone"
                    label="Phone number"
                    name="phone"
                    pattern="[+0-9().\-\s]{7,32}"
                    required
                    title="7 to 32 characters: digits, spaces, and + ( ) . -"
                    type="tel"
                  />
                </>
              )}
              <Input
                autoComplete="email"
                id="auth-email"
                label="Email address"
                name="email"
                placeholder="you@example.com"
                required
                type="email"
              />
              <Input
                autoComplete={isRegistration ? "new-password" : "current-password"}
                id="auth-password"
                label="Password"
                maxLength={128}
                minLength={isRegistration ? 8 : undefined}
                name="password"
                placeholder={isRegistration ? "At least 8 characters" : "Your password"}
                required
                type="password"
              />
              {!isRegistration && (
                <Link
                  className="-mt-2 justify-self-end text-sm font-semibold text-foreground underline underline-offset-4 hover:text-brand-copper"
                  href="/forgot-password"
                >
                  Forgot your password?
                </Link>
              )}
              {isRegistration && (
                <Input
                  autoComplete="new-password"
                  id="auth-confirm-password"
                  label="Confirm password"
                  minLength={8}
                  name="confirmPassword"
                  placeholder="Re-enter your password"
                  required
                  type="password"
                />
              )}
              {isRegistration && (
                // Not ticked by default: offers only with the customer's clear yes.
                <label className="flex items-start gap-3 text-sm leading-6 text-foreground" htmlFor="auth-offers">
                  <input
                    className="mt-1 size-4 shrink-0 accent-[var(--brand-copper)]"
                    id="auth-offers"
                    name="offers"
                    type="checkbox"
                    value="yes"
                  />
                  <span>
                    Send me offers and new arrivals by email.{" "}
                    <span className="text-muted">Optional; turn it off any time.</span>
                  </span>
                </label>
              )}
              {error && (
                <p className="text-sm text-danger" role="alert">
                  {error}
                </p>
              )}
              <Button className="w-full" disabled={submitting} type="submit">
                {submitting
                  ? "Please wait..."
                  : isRegistration
                    ? "Create account"
                    : "Log in"}
              </Button>
            </form>
            )}

            {/* The staff address never offers to create an account. */}
            {!staffAddress && (
            <p className="mt-6 text-center text-sm text-muted">
              {isRegistration ? "Already have an account?" : "New to ABV?"}{" "}
              <Link
                className="font-semibold text-foreground underline underline-offset-4 hover:text-brand-copper"
                href={isRegistration ? "/login" : "/register"}
              >
                {isRegistration ? "Log in" : "Create an account"}
              </Link>
            </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
