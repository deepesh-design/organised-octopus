"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { useStore } from "./StoreProvider";

/** The page's Lenis instance, for in-page jumps (see PageTransition). Null with reduced motion. */
export let lenis: Lenis | null = null;

// Scrolling pauses while the loading screen or an overlay is up.
let introUp = false;
let overlayOpen = false;
const sync = () => (introUp || overlayOpen ? lenis?.stop() : lenis?.start());

/** The loading screen (Intro) reports when it's up, so the page behind stays put. */
export function setIntroUp(up: boolean) {
  introUp = up;
  sync();
}

/** Scrolls to an element smoothly (or instantly), honouring its scroll-margin-top. */
export function scrollToElement(el: Element, immediate = false) {
  const go = () => {
    const top = el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    if (!lenis) return window.scrollTo({ top, behavior: immediate ? "instant" : "smooth" });
    lenis.resize(); // the page may have just changed height (a new route)
    lenis.scrollTo(top, { immediate, force: true });
  };
  // A link in the menu or cart closes it in the same click; Lenis restarts
  // (and resets) a moment later, so start the glide after that.
  if (lenis?.isStopped && !immediate) setTimeout(go, 80);
  else go();
}

/**
 * OUTFIT's smooth scrolling: it runs Lenis (html.lenis), where one wheel
 * notch glides and settles over about a second. Same library, default
 * easing (lerp 0.1), which matches what was measured there. Paused while the
 * loading screen, cart, menu or store picker is up, so the page behind stays put.
 */
export function SmoothScroll() {
  const { listOpen, countryOpen, menuOpen } = useStore();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenis = new Lenis({ autoRaf: true });
    sync();
    return () => {
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  useEffect(() => {
    overlayOpen = listOpen || countryOpen || menuOpen;
    sync();
  }, [listOpen, countryOpen, menuOpen]);

  return null;
}
