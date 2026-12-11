"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Sizes a single line of text so it spans its container exactly — the giant
 * OUTFIT® hero wordmark and matchayama's footer slogan both work this way
 * (matchayama writes an inline font-size, e.g. 100.914px, on resize).
 * Renders at a sane CSS fallback size before JS measures.
 */
export function FitText({
  children,
  className,
  as: Tag = "p",
  fallback = "12vw",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "p" | "h1" | "h2" | "span" | "div";
  fallback?: string;
}) {
  const box = useRef<HTMLElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = box.current;
    const inner = line.current;
    if (!el || !inner) return;
    // Width doesn't scale perfectly linearly with font-size (glyph rounding,
    // hinting), so refine with a couple of correction passes.
    const fit = () => {
      const target = el.clientWidth;
      let size = 100;
      for (let i = 0; i < 3; i++) {
        inner.style.fontSize = `${size}px`;
        const w = inner.getBoundingClientRect().width;
        if (!w || Math.abs(w - target) < 0.5) break;
        size *= target / w;
      }
      inner.style.fontSize = `${Math.floor(size * 100) / 100}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit).catch(() => {});
    document.fonts?.addEventListener?.("loadingdone", fit);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", fit);
    };
  }, []);

  return (
    <Tag ref={box as React.Ref<never>} className={className}>
      <span ref={line} style={{ fontSize: fallback, whiteSpace: "nowrap", display: "inline-block" }}>
        {children}
      </span>
    </Tag>
  );
}
