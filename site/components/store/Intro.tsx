"use client";

import { useEffect, useState } from "react";
import { COOKIE_PATH } from "@/lib/store/config";
import { INTRO_COOKIE } from "@/lib/store/countries";
import { LogoLockup } from "./LogoLockup";
import { PieceImage } from "./PieceImage";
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
  const [counted, setCounted] = useState(false);
  const [waited, setWaited] = useState(false);
  const [show, setShow] = useState(server ?? true);
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (server === undefined && document.cookie.includes(`${INTRO_COOKIE}=1`)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- static export: decide on the client
      setShow(false);
      return;
    }
    document.cookie = `${INTRO_COOKIE}=1;path=${COOKIE_PATH};samesite=lax`;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduce ? 0 : 1300;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = duration ? Math.min(1, (t - start) / duration) : 1;
      setN(Math.round(100 * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setTimeout(() => setCounted(true), reduce ? 0 : 180);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [server]);

  // Finish once counted and the store is known (the IP lookup gives up at
  // 2.5s; never hold the page longer than that).
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 2600);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- derived from two timers and the store
    if (counted && (storeReady || waited)) setDone(true);
  }, [counted, storeReady, waited]);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 950);
    return () => clearTimeout(t);
  }, [done]);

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
        <span className="absolute -top-10 -right-10 text-2xl tabular-nums">{String(n).padStart(3, "0")}</span>
      </div>
    </div>
  );
}
