"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Adds .is-in when the element scrolls into view (once). Pairs with .oo-reveal in store.css. */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "li" | "article";
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as React.Ref<never>} className={cn("oo-reveal", className)} style={{ ...style, ["--oo-delay" as string]: `${delay}ms` }}>
      {children}
    </Tag>
  );
}
