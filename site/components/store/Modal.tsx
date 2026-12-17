"use client";

import { useEffect, useRef } from "react";

/**
 * A window over the page (Edit profile, Add address): title, content, closes on
 * Escape or the backdrop, keeps focus inside while open.
 */
export function Modal({ open, title, onClose, children, wide = false }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<Element | null>(null);
  // The latest onClose, without re-running the open effect on every render
  // (which would pull focus back to the first field while typing).
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    // First field (or button) gets focus.
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea, button:not([aria-label=Close])")?.focus({ preventScroll: true }));
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      (lastFocus.current as HTMLElement | null)?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  return (
    <div data-lenis-prevent className="is-open oo-modal-pop fixed inset-0 z-50 grid place-items-center p-3 md:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="oo-scrim" onClick={onClose} />
      <div
        ref={panel}
        className={`oo-modal-panel relative max-h-[92vh] w-full overflow-y-auto overscroll-contain bg-(--oo-bg) px-6 pt-6 pb-7 text-(--oo-fg) shadow-2xl md:px-8 md:pt-8 ${wide ? "max-w-[720px]" : "max-w-[560px]"}`}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-[28px] leading-[1] font-semibold tracking-[-0.035em]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mt-1 -mr-2 p-2">
            <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M1 1l14 14M15 1L1 15" />
            </svg>
          </button>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
