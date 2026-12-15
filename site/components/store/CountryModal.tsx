"use client";

import { useEffect, useRef, useState } from "react";
import { COUNTRIES, DEFAULT_COUNTRY, getCountry, storeNote } from "@/lib/store/countries";
import { useStore } from "./StoreProvider";

const SORTED = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name));

/**
 * "Are you in the right place?" — matchayama.com's shipping-country dialog.
 *
 * Carried over from its MY26_CC script: opens by itself on a first visit
 * (pre-selecting a best guess at the visitor's country), previews what the
 * choice means before you commit, saves a 1-year cookie, updates every
 * delivery note in place, and still saves the pre-selection if dismissed so it
 * doesn't come back. Adapted: there are no published rates, so the country goes
 * with an order instead of changing prices.
 */
export function CountryModal() {
  const { countryOpen, setCountryOpen, country, hasChosenCountry, setCountry, suggestedCountry, list, clearList } = useStore();
  const [selected, setSelected] = useState(country.code);
  const [mounted, setMounted] = useState(false);
  const selectRef = useRef<HTMLSelectElement>(null);
  const lastFocus = useRef<Element | null>(null);

  useEffect(() => {
    if (!countryOpen) return;
    lastFocus.current = document.activeElement;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync the draft selection to the store on open
    setSelected(hasChosenCountry ? country.code : (suggestedCountry ?? DEFAULT_COUNTRY));
    setMounted(true);
    const t = setTimeout(() => selectRef.current?.focus({ preventScroll: true }), 320);
    return () => clearTimeout(t);
  }, [countryOpen, hasChosenCountry, country.code, suggestedCountry]);

  const preview = getCountry(selected);

  const close = (save: boolean) => {
    const switching = save && hasChosenCountry && selected !== country.code;
    // Another store can't deliver this cart's pieces, so switching empties it.
    if (switching) clearList();
    if (save || !hasChosenCountry) setCountry(selected);
    if (switching) {
      // A different store is a different shop: load the page afresh, at the
      // top (not back at the footer, where the switch is; any #anchor dropped).
      history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
      location.replace(location.pathname + location.search);
      return;
    }
    setCountryOpen(false);
    setTimeout(() => (lastFocus.current as HTMLElement | null)?.focus?.({ preventScroll: true }), 300);
  };

  useEffect(() => {
    if (!countryOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  });

  if (!mounted && !countryOpen) return null;

  return (
    <div
      data-lenis-prevent
      className={`fixed inset-0 z-50 grid place-items-center p-4 ${countryOpen ? "is-open" : "pointer-events-none"}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="oo-cc-title"
      aria-hidden={!countryOpen}
      inert={!countryOpen}
    >
      <div className="oo-scrim" onClick={() => close(false)} />
      <form
        className="oo-modal-panel relative w-full max-w-[480px] bg-(--oo-bg) p-8 text-(--oo-fg) shadow-2xl md:p-10"
        onSubmit={(e) => {
          e.preventDefault();
          close(true);
        }}
      >
        <button type="button" onClick={() => close(false)} aria-label="Close" className="absolute top-5 right-5 p-2">
          <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M1 1l14 14M15 1L1 15" />
          </svg>
        </button>
        <h2 id="oo-cc-title" className="pr-8 text-[40px] leading-[0.95] font-semibold tracking-[-0.04em]">
          Are you in the right place?
        </h2>
        <p className="mt-5 text-lg leading-snug font-medium">Choose your store.</p>
        <p className="oo-sans mt-2 text-[15px] text-(--oo-muted)">
          India and the United States each have their own store, and each delivers only within its own country.
        </p>

        <label className="mt-6 block text-[15px]">
          <span className="mb-1.5 block">Store</span>
          <select ref={selectRef} name="cc" className="oo-select" value={selected} onChange={(e) => setSelected(e.target.value)}>
            {SORTED.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <p className="oo-sans mt-2 min-h-[1.5em] text-[15px]" aria-live="polite">
          {storeNote(preview)}
        </p>
        {list.length > 0 && hasChosenCountry && selected !== country.code && (
          <p className="oo-sans mt-1 text-[15px]">
            Your cart ({list.length}) is from the {country.name} store and will be emptied.
          </p>
        )}

        <button type="submit" className="mt-7 w-full bg-(--oo-fg) py-4 text-lg text-(--oo-bg) transition-opacity hover:opacity-85">
          {`Go to the ${preview.name} store`}
        </button>
      </form>
    </div>
  );
}
