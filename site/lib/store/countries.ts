// "Where are we delivering to?" — the shipping-country picker modelled on
// matchayama.com. Organised Octopus quotes delivery per inquiry (no published
// rates), so a country changes the delivery line on every page and is written
// into the WhatsApp / email inquiry, rather than changing prices.
//
// To publish rates later, add e.g. `note: "Delivery £25, free over £300"`.

export type Country = { code: string; name: string; note?: string };

// The shop delivers to India and the United States only.
export const COUNTRIES: Country[] = [
  { code: "IN", name: "India" },
  { code: "US", name: "United States" },
];

export const DEFAULT_COUNTRY = "IN";

export const COUNTRY_COOKIE = "oo_cc";
export const THEME_COOKIE = "oo_theme";
export const INTRO_COOKIE = "oo_intro";
/** The country detected from the visitor's IP, cached for a day (a choice in oo_cc always wins). */
export const AUTO_COUNTRY_COOKIE = "oo_cc_auto";

const byCode = new Map(COUNTRIES.map((c) => [c.code, c]));

export const isCountry = (code: string | null | undefined): code is string => !!code && byCode.has(code.toUpperCase());

export function getCountry(code: string | null | undefined): Country {
  return (code && byCode.get(code.toUpperCase())) || byCode.get(DEFAULT_COUNTRY)!;
}

/** Best guess from the browser's locale (en-GB → GB); no network lookup. */
export function guessCountry(): string | null {
  if (typeof navigator === "undefined") return null;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const region = tag.split("-")[1]?.toUpperCase();
    if (isCountry(region)) return region;
  }
  return null;
}

// US time zones as the browser reports them (America/* also covers Canada and
// Latin America, so only these count).
const US_ZONES = /^(America\/(New_York|Detroit|Chicago|Denver|Phoenix|Boise|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Adak|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+|Menominee)|Pacific\/Honolulu|US\/.+)$/;

/** The visitor's country from their device's time zone: IN, US, or null. */
export function timeZoneCountry(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "IN";
    if (US_ZONES.test(tz)) return "US";
  } catch {
    /* no Intl time zone */
  }
  return null;
}

/**
 * The visitor's country from their IP address (any ISO code, e.g. "GB"), or
 * null if the lookup fails or is slow. Used where no server tells us (the
 * static site on GitHub Pages); on Vercel the request's geo header does.
 */
export async function lookupIpCountry(timeoutMs = 2500): Promise<string | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.country.is/", { signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) return null;
    const { country } = (await res.json()) as { country?: string };
    return /^[A-Z]{2}$/i.test(country ?? "") ? country!.toUpperCase() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/** "Delivery to Germany is quoted with your inquiry." */
export function deliveryNote(c: Country): string {
  if (c.note) return c.note;
  return `Delivery to ${c.name} is quoted with your inquiry.`;
}
