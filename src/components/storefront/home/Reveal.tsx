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
    const box = element.getBoundingClientRect();
    // Already on screen when the page opens: animate straight away.
    setState(box.top < window.innerHeight && box.bottom > 0 ? "shown" : "waiting");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState("shown");
          observer.disconnect();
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
