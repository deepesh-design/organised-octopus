"use client";

import { useEffect, useRef } from "react";
import { LEGAL_DOC } from "@/lib/store/legal";
import { Block, Rich } from "./LegalText";

/**
 * "Terms and policies" at checkout, as on Shopify's checkout: a window with a
 * dropdown of the four policies (terms of sale, shipping, returns, privacy),
 * the same text as /legal/terms. `open` is the policy's slug, or null.
 */
export function PoliciesModal({ open, onChange }: { open: string | null; onChange: (slug: string | null) => void }) {
  const part = LEGAL_DOC.parts.find((p) => p.slug === open) ?? null;
  // Links between policies ("see our returns policy") switch the dropdown.
  const goTo = (slug: string) => LEGAL_DOC.parts.some((p) => p.slug === slug) && onChange(slug);
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocus.current ??= document.activeElement;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onChange(null);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, onChange]);

  // Each policy starts at its top; focus moves into the window when it opens.
  useEffect(() => {
    if (!open) {
      (lastFocus.current as HTMLElement | null)?.focus?.({ preventScroll: true });
      lastFocus.current = null;
      return;
    }
    scroller.current?.scrollTo(0, 0);
    panel.current?.querySelector("select")?.focus({ preventScroll: true });
  }, [open]);

  return (
    <div
      data-lenis-prevent
      className={`fixed inset-0 z-50 grid place-items-center p-3 md:p-6 ${part ? "is-open" : "pointer-events-none"}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="oo-policies-title"
      aria-hidden={!part}
      inert={!part}
    >
      <div className="oo-scrim" onClick={() => onChange(null)} />
      <div ref={panel} className="oo-modal-panel relative flex max-h-[min(88vh,900px)] w-full max-w-[720px] flex-col bg-(--oo-bg) text-(--oo-fg) shadow-2xl">
        <div className="border-b border-(--oo-line) px-6 pt-6 pb-5 md:px-9 md:pt-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="oo-policies-title" className="text-[32px] leading-[0.95] font-semibold tracking-[-0.04em] md:text-[40px]">
              Terms and policies
            </h2>
            <button type="button" onClick={() => onChange(null)} aria-label="Close" className="-mt-1 -mr-2 p-2">
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M1 1l14 14M15 1L1 15" />
              </svg>
            </button>
          </div>
          <label className="mt-5 block">
            <span className="sr-only">Policy</span>
            <select className="oo-select" value={part?.slug ?? LEGAL_DOC.parts[0].slug} onChange={(e) => onChange(e.target.value)}>
              {LEGAL_DOC.parts.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-8 md:px-9">
          {part && (
            <>
              <p className="text-[19px] leading-[1.3] font-medium">
                <Rich text={part.intro} onAnchor={goTo} />
              </p>
              <div className="oo-sans mt-6 text-[15px] leading-[1.6]">
                {part.sections.map((s) => (
                  <section key={s.title} className="mt-7 first:mt-0">
                    <h3 className="font-[family-name:var(--font-oo-display)] text-[19px] leading-tight font-semibold tracking-[-0.02em]">{s.title}</h3>
                    {s.body.map((b, j) => (
                      <Block key={j} block={b} onAnchor={goTo} />
                    ))}
                  </section>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
