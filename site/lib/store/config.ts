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
 * Customer account page (sign in, profile, order history). It needs a server,
 * so it lives in this app at /account. The static export has none: set
 * NEXT_PUBLIC_ACCOUNT_URL when exporting to link to the app's page instead,
 * or leave it unset to hide accounts and ordering there.
 */
export const ACCOUNT_URL: string | null = IS_STATIC ? process.env.NEXT_PUBLIC_ACCOUNT_URL || null : "/account";
/** Placing an order request posts to this app's API, so only on this app's own pages. */
export const ORDERS_ENABLED = !IS_STATIC;

/** Cookies are scoped to wherever the store lives. */
export const COOKIE_PATH = `${BASE_PATH}${STORE_BASE}` || "/";

export const CONTACT = {
  email: "contact@organisedoctopus.com",
  whatsapp: "917013319687",
  instagram: "https://www.instagram.com/organised_octopus",
  site: "https://organisedoctopus.com",
};

export const STORE_LINKS = {
  socials: [
    { label: "Instagram", href: CONTACT.instagram },
    { label: "WhatsApp", href: `https://wa.me/${CONTACT.whatsapp}` },
    { label: "Email", href: `mailto:${CONTACT.email}` },
  ],
};
