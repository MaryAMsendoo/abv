"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type AuthFormProps = {
  mode: "login" | "register";
};

export function AuthForm({ mode }: AuthFormProps) {
  const isRegistration = mode === "register";
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (isRegistration && password !== confirmPassword) {
      setError("The passwords do not match. Please check and try again.");
      return;
    }

    form.reset();
    setMessage(
      isRegistration
        ? "The form passed local validation. No account was created and no details were saved or sent."
        : "This is a demo sign-in form. No sign-in was performed; your credentials were not saved or sent.",
    );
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
              {isRegistration ? "Create an account" : "Welcome back"}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/75">
              Sign-in and registration are interface demonstrations only.
            </p>
          </div>
        </section>

        <section className="flex min-h-[32rem] items-center">
          <div className="mx-auto w-full max-w-lg">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-copper">
              Prototype account
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {isRegistration ? "Create an account" : "Log in"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {isRegistration
                ? "Enter details to preview registration form validation."
                : "Enter details to preview the sign-in form."}{" "}
              No real account is created or authenticated.
            </p>

            <form className="mt-7 grid gap-5" onSubmit={handleSubmit}>
              {isRegistration && (
                <Input
                  autoComplete="name"
                  id="auth-name"
                  label="Full name"
                  name="name"
                  placeholder="Your name"
                  required
                />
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
                minLength={8}
                name="password"
                placeholder="At least 8 characters"
                required
                type="password"
              />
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
              {error && (
                <p className="text-sm text-danger" role="alert">
                  {error}
                </p>
              )}
              {message && (
                <p
                  aria-live="polite"
                  className="rounded-md border border-brand-copper/25 bg-brand-copper/5 p-3 text-sm leading-5 text-foreground"
                  role="status"
                >
                  {message}
                </p>
              )}
              <Button className="w-full" type="submit">
                {isRegistration ? "Create demo account" : "Continue"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              {isRegistration ? "Already have an account?" : "New to ABV?"}{" "}
              <Link
                className="font-semibold text-foreground underline underline-offset-4 hover:text-brand-copper"
                href={isRegistration ? "/login" : "/register"}
              >
                {isRegistration ? "Log in" : "Create an account"}
              </Link>
            </p>
            <p className="mt-3 text-center text-sm text-muted">
              <Link
                className="underline underline-offset-4 hover:text-brand-copper"
                href="/account"
              >
                View the demo account dashboard
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
