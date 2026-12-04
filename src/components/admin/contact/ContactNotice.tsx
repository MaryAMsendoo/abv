"use client";

// Dashboard: new messages from the Contact page.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { fetchUnreadContactCount } from "@/services/contactApi";

export function ContactNotice() {
  const { account } = useAuth();
  const canRead = account?.permissions.includes("contact_messages.read") ?? false;
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!canRead) return;
    let active = true;
    fetchUnreadContactCount()
      .then((count) => active && setUnread(count))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canRead]);

  if (!unread) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-brand-copper/40 bg-brand-copper/5 px-4 py-3 text-sm" role="status">
      <p>
        <span className="font-semibold">
          {unread} new contact message{unread === 1 ? "" : "s"}
        </span>{" "}
        from the shop&apos;s Contact page.
      </p>
      <Link className="font-semibold text-brand-copper" href="/admin/contact-messages?status=unread">
        Read {unread === 1 ? "it" : "them"} →
      </Link>
    </div>
  );
}
