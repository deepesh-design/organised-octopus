// Shop configuration: contact channels and the paths the shop is served
// under. The same code runs as this app (with accounts, stock and orders) and
// as a static export for GitHub Pages (scripts/export-store.mjs, e.g. at
// organisedoctopus.com/v2/), so every internal link goes through storeHref()
// and every file through asset().

/** Route prefix for shop pages; "" (the shop is the site). */
export const STORE_BASE = process.env.NEXT_PUBLIC_STORE_BASE ?? "";
/** Next basePath of the static export (e.g. "/v2"); "" in this app. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Set by scripts/export-store.mjs: no server, so no accounts or order API. */
export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

export const storeHref = (path = "") => `${STORE_BASE}${path}` || "/";
/**
 * Plain <a> to a section of the home page ("#studio", "#entryway"). Not a
 * <Link>: client-side hash changes don't fire `hashchange`, which the space
 * filter listens for.
 */
export const homeAnchor = (hash: string) => `${BASE_PATH}${STORE_BASE || "/"}#${hash}`;
/** For plain <img>/<a> URLs, which Next doesn't prefix with basePath. */
export const asset = (path: string) => `${BASE_PATH}${path}`;
/**
 * Customer accounts (sign in, profile, order history) run in the browser
 * against Supabase, guarded by row-level security (supabase/migrations/0003),
 * so they work on the static site too. They appear once the project's public
 * URL and anon key are set (site/store.public.env for the static export).
 */
export const ACCOUNTS_ENABLED = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** The account page (sign in, profile, order history), or null while accounts are off. */
export const ACCOUNT_URL: string | null = ACCOUNTS_ENABLED ? `${BASE_PATH}${STORE_BASE}/account${IS_STATIC ? "/" : ""}` : null;
/**
 * Placing an order request: this app posts to /api/orders; the static site
 * writes the request straight to Supabase as the signed-in customer.
 */
export const ORDERS_ENABLED = ACCOUNTS_ENABLED;

/** Cookies are scoped to wherever the store lives. */
export const COOKIE_PATH = `${BASE_PATH}${STORE_BASE}` || "/";

/** Contact is by email only: no phone number anywhere on the site. */
export const CONTACT = {
  email: "contact@organisedoctopus.com",
  instagram: "https://www.instagram.com/organised_octopus",
  site: "https://organisedoctopus.com",
};

export const STORE_LINKS = {
  socials: [
    { label: "Instagram", href: CONTACT.instagram },
    { label: "Email", href: `mailto:${CONTACT.email}` },
  ],
};

/**
 * Pages kept quiet, as on Shopify's account and checkout: no loading intro, no
 * closing block or big footer (account gets a slim one; checkout has its own
 * policy links). Takes a pathname from usePathname().
 */
export const isQuietPath = (pathname: string | null | undefined) => !!pathname && /\/(checkout|account|studio)(\/|$)/.test(pathname);

/** The account and studio pages: white, with a slim logo bar instead of the store's header. */
export const isAccountPath = (pathname: string | null | undefined) => !!pathname && /\/(account|studio)(\/|$)/.test(pathname);
