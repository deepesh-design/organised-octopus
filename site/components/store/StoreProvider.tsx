"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { COOKIE_PATH } from "@/lib/store/config";
import {
  AUTO_COUNTRY_COOKIE,
  COUNTRY_COOKIE,
  DEFAULT_COUNTRY,
  THEME_COOKIE,
  getCountry,
  guessCountry,
  isCountry,
  lookupIpCountry,
  timeZoneCountry,
  type Country,
} from "@/lib/store/countries";
import { storeCatalogue, type Product } from "@/lib/store/products";
import { DEFAULT_THEME, THEMES, type Theme } from "@/lib/store/theme";

type StoreState = {
  /**
   * The pieces in the visitor's store (India and the US have separate
   * catalogues). Before the store is known it's the default store's list,
   * which components keep out of sight until storeReady.
   */
  products: Product[];
  /** True once the store is known (chosen, saved, or detected from the IP). */
  storeReady: boolean;
  theme: Theme;
  setTheme: (t: Theme) => void;
  country: Country;
  /** True once the country is known: chosen by the visitor or detected from their IP. */
  hasChosenCountry: boolean;
  /** True when the country was detected (IP / time zone) rather than chosen. */
  countryDetected: boolean;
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

const DAY = 60 * 60 * 24;

function writeCookie(name: string, value: string, maxAge = YEAR) {
  document.cookie = `${name}=${encodeURIComponent(value)};path=${COOKIE_PATH};max-age=${maxAge};samesite=lax`;
}
function readCookie(name: string) {
  return document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`))?.[1] ?? null;
}

/**
 * initialTheme/initialCountry come from cookies when the server can read them
 * (this app's shop pages). In the static export they're undefined and
 * are resolved from cookies on the client; an inline script in that export's
 * <head> applies the saved theme to <html> before first paint.
 *
 * The country follows the visitor's IP unless they've picked one: on Vercel
 * the server passes the request's country as ipCountry; in the static export
 * the browser looks it up (lookupIpCountry), falling back to the time zone.
 * India and the US are set straight away; anywhere else opens the picker.
 */
export function StoreProvider({
  children,
  products: allProducts,
  initialTheme,
  initialCountry,
  ipCountry = null,
}: {
  children: React.ReactNode;
  /** Every piece on the site, whichever store it's in. */
  products: Product[];
  initialTheme?: Theme;
  initialCountry?: string | null;
  /** The request's country from the server (any ISO code), when it knows it. */
  ipCountry?: string | null;
}) {
  const serverDetected = !initialCountry && isCountry(ipCountry) ? ipCountry.toUpperCase() : null;
  const [theme, setThemeState] = useState<Theme>(initialTheme ?? DEFAULT_THEME);
  const [country, setCountryState] = useState<string | null>(initialCountry ?? serverDetected);
  const [detected, setDetected] = useState(serverDetected !== null);
  const [suggested, setSuggested] = useState<string | null>(serverDetected);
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
    if (chosen) {
      setCountryState(chosen);
      setDetected(false);
    }
    try {
      const raw = localStorage.getItem(LIST_KEY);
      if (raw) setSlugs((JSON.parse(raw) as string[]).filter((s) => allProducts.some((p) => p.slug === s)));
    } catch {
      /* corrupt storage — start empty */
    }
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */

    if (chosen) return;
    // Crawlers see the default store, without saving it.
    if (/bot|crawl|spider|slurp|facebookexternalhit|lighthouse|headless/i.test(navigator.userAgent)) {
      setCountryState(DEFAULT_COUNTRY);
      return;
    }

    // No choice yet: follow the visitor's IP. India / US → set the store to it
    // quietly (they can still change it); anywhere else → ask, as matchayama does.
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      let ip = ipCountry?.toUpperCase() ?? readCookie(AUTO_COUNTRY_COOKIE);
      if (!ip) {
        ip = await lookupIpCountry();
        if (ip) writeCookie(AUTO_COUNTRY_COOKIE, ip, DAY);
      }
      if (cancelled) return;
      const auto = ip ? (isCountry(ip) ? ip : null) : timeZoneCountry();
      if (auto) {
        setCountryState(auto);
        setDetected(true);
        setSuggested(auto);
        document.dispatchEvent(new CustomEvent("oo:country", { detail: getCountry(auto) }));
        return;
      }
      setSuggested(guessCountry());
      timer = setTimeout(() => setCountryOpen(true), document.querySelector(".oo-intro") ? 2600 : 900);
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount; products only filters the saved cart
  }, [initialTheme, initialCountry, ipCountry]);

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
    setDetected(false);
    writeCookie(COUNTRY_COOKIE, c.code);
    document.dispatchEvent(new CustomEvent("oo:country", { detail: c }));
  }, []);

  const toggleList = useCallback((slug: string) => {
    setSlugs((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
  }, []);

  // Only this store's pieces: the other store's never show, even in the cart.
  const products = useMemo(() => storeCatalogue(allProducts, getCountry(country).code), [allProducts, country]);
  const list = useMemo(() => slugs.flatMap((s) => products.filter((p) => p.slug === s)), [slugs, products]);

  const clearList = useCallback(() => {
    setSlugs([]);
    // Saved now too: switching store reloads the page before the effect would.
    try {
      localStorage.setItem(LIST_KEY, "[]");
    } catch {
      /* storage disabled */
    }
  }, []);

  const value: StoreState = {
    products,
    storeReady: country !== null,
    theme,
    setTheme,
    country: getCountry(country),
    hasChosenCountry: country !== null,
    countryDetected: detected,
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
