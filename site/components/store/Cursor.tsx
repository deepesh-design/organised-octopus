"use client";

import { useEffect, useRef, useState } from "react";

// OUTFIT's custom cursor: a small dot that trails the pointer and grows into
// a labelled disc over product cards. Fine pointers only; the native cursor
// is hidden just over [data-cursor="view"] (store.css), never globally.
export function Cursor() {
  const el = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a media query once on mount
    setEnabled(mq.matches && !reduce.matches);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let x = -100, y = -100, cx = x, cy = y, raf = 0;
    const tick = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      if (el.current) el.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    // Re-test what's under the pointer on scroll too, or the "View" disc
    // stays big after content scrolls out from under a still mouse.
    const update = () => {
      const big = !!document.elementFromPoint(x, y)?.closest('[data-cursor="view"]');
      dot.current?.classList.toggle("is-big", big);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (el.current) el.current.style.opacity = "1";
      update();
    };
    const leave = () => el.current && (el.current.style.opacity = "0");
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", update, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", update);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div ref={el} className="oo-cursor" style={{ opacity: 0 }} aria-hidden="true">
      <div ref={dot} className="oo-cursor-dot">
        View
      </div>
    </div>
  );
}
