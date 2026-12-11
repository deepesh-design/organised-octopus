"use client";

import { useEffect, useRef } from "react";

/**
 * OUTFIT's empty-bag "Screensaver": a round picture drifting diagonally at a
 * steady speed and bouncing off the edges of its box, like an old DVD logo.
 * OUTFIT moves it 2px per frame on each axis (≈120px/s) from a random start;
 * so does this. Runs only while `running`; still for reduced motion.
 */
export function Screensaver({ running, children, className }: { running: boolean; children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const item = useRef<HTMLDivElement>(null);
  const pos = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);

  useEffect(() => {
    const area = box.current;
    const el = item.current;
    if (!area || !el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const SPEED = 120; // px per second, per axis

    const bounds = () => ({ w: Math.max(0, area.clientWidth - el.offsetWidth), h: Math.max(0, area.clientHeight - el.offsetHeight) });
    const place = () => {
      const p = pos.current!;
      el.style.transform = `translate(${p.x}px, ${p.y}px)`;
    };
    if (!pos.current) {
      const { w, h } = bounds();
      pos.current = {
        x: reduce ? w * 0.7 : Math.random() * w,
        y: reduce ? h * 0.75 : Math.random() * h,
        dx: Math.random() < 0.5 ? -1 : 1,
        dy: Math.random() < 0.5 ? -1 : 1,
      };
    }
    place();
    if (!running || reduce) return;

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = pos.current!;
      const { w, h } = bounds();
      p.x += p.dx * SPEED * dt;
      p.y += p.dy * SPEED * dt;
      if (p.x <= 0) [p.x, p.dx] = [0, 1];
      else if (p.x >= w) [p.x, p.dx] = [w, -1];
      if (p.y <= 0) [p.y, p.dy] = [0, 1];
      else if (p.y >= h) [p.y, p.dy] = [h, -1];
      place();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  return (
    <div ref={box} className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`} aria-hidden="true">
      <div ref={item} className="absolute top-0 left-0 will-change-transform">
        {children}
      </div>
    </div>
  );
}
