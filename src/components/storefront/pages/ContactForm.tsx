"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { useAuth } from "@/context/auth-context";
import { sendContactMessage } from "@/services/contactApi";

const EMPTY = { name: "", email: "", phone: "", subject: "", message: "", website: "" };

/** "Send us a message": goes to the shop's admin inbox and emails the team. */
export function ContactForm() {
  const { account } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  // Signed-in customers don't retype their details.
  useEffect(() => {
    if (!account) return;
    setForm((current) => ({
      ...current,
      name: current.name || account.fullName,
      email: current.email || account.email,
      phone: current.phone || account.phone || "",
    }));
  }, [account]);

  const set = (field: keyof typeof EMPTY) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));
  const ready = form.name.trim() && /\S+@\S+\.\S+/.test(form.email) && form.message.trim().length >= 10;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || sending) return;
    setSending(true);
    setError("");
    try {
      await sendContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        ...(form.subject.trim() ? { subject: form.subject.trim() } : {}),
        ...(form.website ? { website: form.website } : {}),
      });
      setSent(true);
      setForm((current) => ({ ...EMPTY, name: current.name, email: current.email, phone: current.phone }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Your message wasn't sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="grid gap-3 rounded-lg border border-success/40 bg-success/5 p-6" role="status">
        <h2 className="text-xl font-semibold text-foreground">Thank you, your message is sent</h2>
        <p className="text-sm leading-6 text-muted">We&apos;ll reply to {form.email || "your email"} as soon as we can, usually within a day.</p>
        <Button className="justify-self-start" onClick={() => setSent(false)} variant="outline">
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form className="grid gap-4 rounded-lg border border-border bg-white p-5 sm:p-6" noValidate onSubmit={(event) => void submit(event)}>
      <div>
        <h2 className="text-xl font-semibold text-foreground">Send us a message</h2>
        <p className="mt-1 text-sm text-muted">We reply by email. If it&apos;s about an order, include the order number.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input autoComplete="name" id="contact-name" label="Your name" maxLength={120} onChange={set("name")} required value={form.name} />
        <Input autoComplete="email" id="contact-email" label="Email" maxLength={254} onChange={set("email")} required type="email" value={form.email} />
        <Input autoComplete="tel" id="contact-phone" inputMode="tel" label="Phone (optional)" maxLength={30} onChange={set("phone")} value={form.phone} />
        <Input id="contact-subject" label="Subject (optional)" maxLength={150} onChange={set("subject")} value={form.subject} />
      </div>
      <Textarea
        id="contact-message"
        label="Message"
        maxLength={4000}
        onChange={set("message")}
        placeholder="How can we help?"
        required
        rows={5}
        value={form.message}
      />
      {/* Spam trap: hidden from people, filled in by robots. */}
      <div aria-hidden className="absolute left-[-10000px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input autoComplete="off" id="contact-website" onChange={set("website")} tabIndex={-1} value={form.website} />
      </div>
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <Button className="justify-self-start" disabled={!ready || sending} type="submit" variant="secondary">
        {sending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
