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

/** "Delivery to Germany is quoted with your inquiry." */
export function deliveryNote(c: Country): string {
  if (c.note) return c.note;
  return `Delivery to ${c.name} is quoted with your inquiry.`;
}
