"use client";

import { useEffect, useRef, useState } from "react";
import { COOKIE_PATH } from "@/lib/store/config";
import { INTRO_COOKIE } from "@/lib/store/countries";
import { LogoLockup } from "./LogoLockup";
import { PieceImage } from "./PieceImage";
import { setIntroUp } from "./SmoothScroll";
import { useStore } from "./StoreProvider";


/**
 * OUTFIT's page loader: dark screen, wordmark, a shuffled stack of product
 * shots and a 000→100 counter, then a wipe up. Shown once per browser
 * session (session cookie); `server` decides whether to render it at all when
 * the server can read that cookie, otherwise the client checks.
 */
export function Intro({ server }: { server?: boolean }) {
  const { products, storeReady } = useStore();
  // The cards are in the page from the start so their photos load with it,
  // but stay hidden (shuffle paused) until the visitor's store is known; then
  // they're that store's pieces (none, for a store without any yet).
  const stack = products.slice(0, 3);
  const [show, setShow] = useState(server ?? true);
  const [waited, setWaited] = useState(false);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (server === undefined && document.cookie.includes(`${INTRO_COOKIE}=1`)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- static export: decide on the client
      setShow(false);
      return;
    }
    document.cookie = `${INTRO_COOKIE}=1;path=${COOKIE_PATH};samesite=lax`;
    setIntroUp(true);
    // The IP lookup gives up at 2.5s: never hold the page longer than that.
    const t = setTimeout(() => setWaited(true), 2600);
    return () => clearTimeout(t);
  }, [server]);

  // The counter runs in CSS from the first paint (.oo-intro-count, store.css),
  // easing towards 90 while the page loads. Once the page is up and the store
  // is known (and at least ~1.2s have passed, so it reads as a count), it runs
  // on to 100 from wherever it is, then the screen wipes away.
  useEffect(() => {
    const el = count.current;
    if (!show || done || !el || !(storeReady || waited)) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      const from = Math.min(99, parseInt(getComputedStyle(el).getPropertyValue("--oo-n")) || 0);
      el.dataset.final = "";
      const ms = reduce ? 0 : Math.max(250, (100 - from) * 14);
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = ms ? Math.min(1, (t - t0) / ms) : 1;
        el.style.setProperty("--oo-n", String(Math.round(from + (100 - from) * (1 - Math.pow(1 - p, 2)))));
        if (p < 1) raf = requestAnimationFrame(tick);
        else wait = setTimeout(() => setDone(true), reduce ? 0 : 180);
      };
      raf = requestAnimationFrame(tick);
    };
    wait = setTimeout(run, reduce ? 0 : Math.max(0, 1200 - performance.now()));
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(wait);
    };
  }, [show, done, storeReady, waited]);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 950);
    return () => clearTimeout(t);
  }, [done]);

  useEffect(() => {
    if (!show || gone) setIntroUp(false);
  }, [show, gone]);

  if (!show || gone) return null;
  return (
    <div className={`oo-intro ${done ? "is-done" : ""}`} aria-hidden="true">
      <div className="relative grid place-items-center">
        {stack.map((p, i) => (
          <div
            key={p.slug}
            className={`oo-intro-card overflow-hidden ${storeReady ? "" : "invisible"}`}
            style={{ rotate: `${(i - (stack.length - 1) / 2) * 9}deg`, animationDelay: `${i * 140}ms`, animationPlayState: storeReady ? "running" : "paused" }}
          >
            <PieceImage image={p.images[0]} sizes="170px" eager className="h-full w-full object-cover" />
          </div>
        ))}
        <LogoLockup className="relative h-auto w-[min(78vw,720px)] mix-blend-difference" />
        <span ref={count} className="oo-intro-count absolute -top-10 -right-10 text-2xl tabular-nums" />
      </div>
    </div>
  );
}
