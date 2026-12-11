"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { COOKIE_PATH } from "@/lib/store/config";
import { COUNTRY_COOKIE, THEME_COOKIE, getCountry, guessCountry, isCountry, type Country } from "@/lib/store/countries";
import type { Product } from "@/lib/store/products";
import { DEFAULT_THEME, THEMES, type Theme } from "@/lib/store/theme";

type StoreState = {
  /** The pieces on the site (stock-managed; see lib/store/catalog.ts). */
  products: Product[];
  theme: Theme;
  setTheme: (t: Theme) => void;
  country: Country;
  /** True once the visitor has chosen (or confirmed) a country. */
  hasChosenCountry: boolean;
  setCountry: (code: string) => void;
  suggestedCountry: string | null;
  /** The cart: pieces the visitor wants to order or ask about. */
  list: Product[];
  inList: (slug: string) => boolean;
  toggleList: (slug: string) => void;
  clearList: () => void;
  listOpen: boolean;
  setListOpen: (open: boolean) => void;
  countryOpen: boolean;
  setCountryOpen: (open: boolean) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
};

const StoreContext = createContext<StoreState | null>(null);

const LIST_KEY = "oo_inquiry";
const YEAR = 60 * 60 * 24 * 365;

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)};path=${COOKIE_PATH};max-age=${YEAR};samesite=lax`;
}
function readCookie(name: string) {
  return document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`))?.[1] ?? null;
}

/**
 * initialTheme/initialCountry come from cookies when the server can read them
 * (this app's shop pages). In the static export they're undefined and
 * are resolved from cookies on the client; an inline script in that export's
 * <head> applies the saved theme to <html> before first paint.
 */
export function StoreProvider({
  children,
  products,
  initialTheme,
  initialCountry,
  suggestedCountry: serverSuggestion = null,
}: {
  children: React.ReactNode;
  products: Product[];
  initialTheme?: Theme;
  initialCountry?: string | null;
  suggestedCountry?: string | null;
}) {
  const [theme, setThemeState] = useState<Theme>(initialTheme ?? DEFAULT_THEME);
  const [country, setCountryState] = useState<string | null>(initialCountry ?? null);
  const [suggested, setSuggested] = useState<string | null>(serverSuggestion);
  const [slugs, setSlugs] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Client-side resolution of everything the server may not have known.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from cookies/storage */
    const savedTheme = readCookie(THEME_COOKIE);
    if (!initialTheme && THEMES.includes(savedTheme as Theme)) setThemeState(savedTheme as Theme);
    const savedCountry = readCookie(COUNTRY_COOKIE);
    const chosen = initialCountry ?? (isCountry(savedCountry) ? savedCountry : null);
    if (chosen) setCountryState(chosen);
    if (!serverSuggestion) setSuggested(guessCountry());
    try {
      const raw = localStorage.getItem(LIST_KEY);
      if (raw) setSlugs((JSON.parse(raw) as string[]).filter((s) => products.some((p) => p.slug === s)));
    } catch {
      /* corrupt storage — start empty */
    }
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */

    // First visit: ask where we're delivering to, as matchayama does — unless
    // it's a crawler, which should see the default.
    if (chosen || /bot|crawl|spider|slurp|facebookexternalhit|lighthouse|headless/i.test(navigator.userAgent)) return;
    const t = setTimeout(() => setCountryOpen(true), document.querySelector(".oo-intro") ? 2600 : 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount; products only filters the saved cart
  }, [initialTheme, initialCountry, serverSuggestion]);

  // Never write before the read above has landed (StrictMode runs effects twice).
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(LIST_KEY, JSON.stringify(slugs));
    } catch {
      /* storage full / disabled */
    }
  }, [slugs, loaded]);

  // Mirror the theme onto <html> so the export's pre-paint script and the
  // page background agree with React.
  useEffect(() => {
    document.documentElement.dataset.ooTheme = theme;
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    writeCookie(THEME_COOKIE, t);
  }, []);

  const setCountry = useCallback((code: string) => {
    const c = getCountry(code);
    setCountryState(c.code);
    writeCookie(COUNTRY_COOKIE, c.code);
    document.dispatchEvent(new CustomEvent("oo:country", { detail: c }));
  }, []);

  const toggleList = useCallback((slug: string) => {
    setSlugs((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }, []);

  const list = useMemo(() => slugs.flatMap((s) => products.filter((p) => p.slug === s)), [slugs, products]);

  const clearList = useCallback(() => setSlugs([]), []);

  const value: StoreState = {
    products,
    theme,
    setTheme,
    country: getCountry(country),
    hasChosenCountry: country !== null,
    setCountry,
    suggestedCountry: suggested,
    list,
    inList: (slug) => slugs.includes(slug),
    toggleList,
    clearList,
    listOpen,
    setListOpen,
    countryOpen,
    setCountryOpen,
    menuOpen,
    setMenuOpen,
  };

  return (
    <StoreContext.Provider value={value}>
      <div className="oo-store" data-theme={theme}>
        {children}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
