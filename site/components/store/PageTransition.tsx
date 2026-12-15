"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LogoLockup } from "./LogoLockup";
import { lenis, scrollToElement } from "./SmoothScroll";

// Timings measured on outfit.hellohello.is: the panel covers in ~0.75s, the
// wordmark rises in behind it, the route changes at ~1s, and the panel lifts
// off upwards in ~0.6s.
const COVER_MS = 1000;
const REVEAL_MS = 700;

const samePath = (a: string, b: string) => a.replace(/\/+$/, "") === b.replace(/\/+$/, "");

/**
 * OUTFIT's page change. On an internal link: the page shrinks to 90%, dims a
 * little and drifts up (html.oo-leaving, store.css) while a brand-colour panel
 * rises from the bottom with the wordmark; the next page loads underneath and
 * the panel lifts away to the top. Same-page anchors (#pieces, #contact) glide
 * there with the smooth scroll instead. Reduced motion: plain navigation.
 */
export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "cover" | "reveal">("idle");
  const pending = useRef<{ href: string; hash: string; from: string } | null>(null);

  const finish = useCallback(() => {
    const p = pending.current;
    if (!p) return;
    document.documentElement.classList.remove("oo-leaving");
    const page = document.getElementById("oo-page");
    if (page) page.style.transformOrigin = "";
    requestAnimationFrame(() => {
      const el = p.hash && document.getElementById(decodeURIComponent(p.hash.slice(1)));
      if (el) scrollToElement(el, true);
      else if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
      requestAnimationFrame(() => {
        setPhase("reveal");
        setTimeout(() => {
          pending.current = null;
          setPhase("idle");
        }, REVEAL_MS);
      });
    });
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;

      if (samePath(url.pathname, location.pathname) && url.search === location.search) {
        // An anchor on this page: glide to it.
        const el = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (el) {
          e.preventDefault();
          scrollToElement(el);
        }
        return;
      }
      if (reduce.matches || pending.current) return;

      // Stops Next's <Link> navigating too (it skips prevented clicks); a
      // link's own onClick (closing the cart, say) still runs.
      e.preventDefault();
      pending.current = { href: url.pathname + url.search + url.hash, hash: url.hash, from: location.pathname };
      const page = document.getElementById("oo-page");
      if (page) {
        const top = page.getBoundingClientRect().top + window.scrollY;
        page.style.transformOrigin = `50% ${window.scrollY + window.innerHeight / 2 - top}px`;
      }
      document.documentElement.classList.add("oo-leaving");
      setPhase("cover");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Covered: change the route.
  useEffect(() => {
    if (phase !== "cover" || !pending.current) return;
    const t = setTimeout(() => router.push(pending.current!.href, { scroll: false }), COVER_MS);
    // If the route never changes (a failed load), don't leave the panel up.
    const bail = setTimeout(() => finish(), COVER_MS + 6000);
    return () => {
      clearTimeout(t);
      clearTimeout(bail);
    };
  }, [phase, router, finish]);

  // The new page is in: put it in place under the panel, then lift the panel.
  // (finish never changes, so this runs on route changes only.)
  useEffect(() => {
    if (!pending.current || samePath(pathname, pending.current.from)) return;
    finish();
  }, [pathname, finish]);

  return (
    <div className="oo-transition" data-phase={phase} aria-hidden="true">
      <div className="overflow-hidden">
        <div className="oo-transition-mark">
          <LogoLockup className="block h-auto w-[min(56vw,300px)]" />
        </div>
      </div>
    </div>
  );
}
