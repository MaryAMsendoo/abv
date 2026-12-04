"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Fades and lifts its content in the first time it scrolls into view,
 * like cards appearing in an advert. `index` staggers items in a row.
 * Content is visible without JavaScript, and nothing moves for people who
 * ask their phone for reduced motion.
 */
export function Reveal({
  children,
  index = 0,
  className = "",
}: {
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // "idle" until the browser takes over, so server-rendered content is never hidden.
  const [state, setState] = useState<"idle" | "waiting" | "shown">("idle");

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The observer's first report says whether the card is on screen, without
    // measuring the page for every card while it loads (slow on phones).
    // On screen: it stays as it is. Off screen: hidden until scrolled to.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState("shown");
          observer.disconnect();
        } else {
          setState((current) => (current === "idle" ? "waiting" : current));
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.1 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const hidden = state === "waiting";
  return (
    <div
      className={`transition duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none ${
        hidden ? "translate-y-6 scale-[0.97] opacity-0" : "translate-y-0 scale-100 opacity-100"
      } ${className}`}
      ref={ref}
      style={{ transitionDelay: state === "shown" ? `${Math.min(index, 8) * 70}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}
