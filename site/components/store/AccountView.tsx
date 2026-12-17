"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EMPTY_PROFILE, isMissing, loadOrders, loadProfile, supabase, type Profile } from "@/lib/store/account";
import { ACCOUNTS_ENABLED, ACCOUNT_URL, storeHref } from "@/lib/store/config";
import type { OrderRow } from "@/lib/store/orders";
import type { Product } from "@/lib/store/products";
import { OrderDetail, OrderList } from "./OrderList";
import { ProfilePanel } from "./ProfilePanel";
import { StudioPanel } from "./StudioPanel";
import { isStudio } from "@/lib/store/shipping";
import { PieceImage } from "./PieceImage";
import { AccountSignIn } from "./AccountSignIn";
import { useStore } from "./StoreProvider";


/**
 * The customer account: sign in (Google or an emailed link), then their
 * profile (name, phone, delivery address) and order history. Runs in the
 * browser, so it works on the static site; `callback` is where Supabase sends
 * people back after signing in.
 */
export function AccountView({ callback, next = "" }: { callback: string; next?: string }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  // Where to go after signing in (?next=, e.g. back to the cart); read on the
  // client because the static page can't see the query string at build time.
  const [nextPath, setNextPath] = useState(next);

  // Account pages sit on white (store.css html.oo-white).
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("oo-white");
    return () => html.classList.remove("oo-white");
  }, []);

  useEffect(() => {
    if (!ACCOUNTS_ENABLED) return;
    const sb = supabase();
    const url = new URL(location.href);
    /* eslint-disable react-hooks/set-state-in-effect -- read once from the sign-in redirect */
    if (url.searchParams.get("error") || url.searchParams.get("error_description")) setFailed(true);
    if (url.searchParams.get("next")) setNextPath(url.searchParams.get("next")!);
    /* eslint-enable react-hooks/set-state-in-effect */
    sb.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Back from the sign-in link: tidy the address bar, and go on to where they were.
  useEffect(() => {
    if (!user) return;
    const url = new URL(location.href);
    let saved = "";
    try {
      saved = localStorage.getItem("oo_next") ?? "";
      localStorage.removeItem("oo_next");
    } catch {
      /* storage off */
    }
    const to = url.searchParams.get("next") || saved || nextPath;
    if (to && to.startsWith("/") && !to.startsWith("//") && !/\/account\/?$/.test(to)) {
      location.replace(to);
      return;
    }
    if (url.search) history.replaceState(history.state, "", url.pathname + url.hash);
  }, [user, nextPath]);

  if (!ACCOUNTS_ENABLED) {
    return (
      <section className="px-4 pt-32 pb-24 md:px-6">
        <h1 className="text-[clamp(40px,5vw,64px)] leading-[0.95] font-semibold tracking-[-0.045em]">Accounts are coming soon</h1>
      </section>
    );
  }

  if (user === undefined) return <section className="min-h-[60vh] px-4 pt-32 md:px-6" aria-busy="true" />;

  if (!user?.email) {
    return (
      <section className="px-4 pt-32 pb-24 md:px-6">
        <AccountSignIn next={nextPath || ACCOUNT_URL || "/"} failed={failed} callback={callback} />
      </section>
    );
  }

  return <SignedIn user={user} />;
}

function SignedIn({ user }: { user: User }) {
  const { country, products } = useStore();
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [ordersError, setOrdersError] = useState(false);

  useEffect(() => {
    let live = true;
    loadProfile(user.id)
      .then((p) => {
        if (!live) return;
        // A head start for the name: from Google (when used) or guessed from a
        // separated email address. Nothing is saved until they press Save.
        setProfile({ ...p, full_name: p.full_name || ((user.user_metadata?.full_name as string | undefined) ?? "") || nameFromEmail(user.email ?? "") });
      })
      .catch(() => {});
    loadOrders()
      .then((o) => live && setOrders(o))
      .catch((e: Error) => {
        if (!live) return;
        setOrders([]);
        if (!isMissing(e.message)) setOrdersError(true);
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per signed-in user
  }, [user.id]);

  // Where we are, from the address: #orders (the list), #order-12 (one
  // order), #profile. Links are plain #anchors, so Back works.
  const [view, setView] = useState<{ tab: Tab; order: number | null }>({ tab: "orders", order: null });
  useEffect(() => {
    const fromHash = () => {
      const h = location.hash;
      const m = h.match(/^#order-(\d+)$/);
      setView(h === "#profile" ? { tab: "profile", order: null } : h === "#studio" ? { tab: "studio", order: null } : { tab: "orders", order: m ? Number(m[1]) : null });
      window.scrollTo({ top: 0 });
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  // The studio's own account also gets the Studio tab (shipping).
  const [studio, setStudio] = useState(false);
  useEffect(() => {
    isStudio().then(setStudio);
  }, [user.id]);

  const name = profile.full_name;
  const order = view.order !== null ? orders?.find((o) => o.id === view.order) : undefined;

  return (
    <section className="mx-auto w-full max-w-[1180px] px-4 pt-28 md:px-10 md:pt-36">
      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
        {/* Left: the two sections in large type, as on Shopify's customer accounts. */}
        <nav aria-label="Account">
          <ul className="flex gap-8 lg:sticky lg:top-32 lg:flex-col lg:gap-2">
            {TABS.filter((t) => t.id !== "studio" || studio).map((t) => {
              const active = view.tab === t.id;
              return (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    aria-current={active ? "page" : undefined}
                    className={`text-[clamp(26px,2.2vw,32px)] leading-tight font-semibold tracking-[-0.03em] transition-colors ${active ? "" : "text-(--oo-muted) hover:text-(--oo-fg)"}`}
                  >
                    {t.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="w-full max-w-[820px] min-w-0">
          {view.tab === "studio" && studio ? (
            <StudioPanel />
          ) : view.tab === "profile" ? (
            <ProfilePanel user={user} profile={profile} onProfile={setProfile} country={country.name} />
          ) : (
            <>
              {ordersError && (
                <p className="oo-sans mb-6 text-[15px]" role="alert">
                  Your orders couldn’t be loaded right now. Please try again shortly.
                </p>
              )}
              {orders === null ? (
                <div className="h-[420px] border border-(--oo-line)" aria-busy="true" />
              ) : order ? (
                <OrderDetail order={order} />
              ) : orders.length === 0 ? (
                <WelcomeCard name={name} pieces={products} />
              ) : (
                <>
                  <h1 className="sr-only">Orders</h1>
                  {view.order !== null && (
                    <p className="oo-sans mb-4 text-[15px]" role="status">
                      That order isn’t on this account.
                    </p>
                  )}
                  <OrderList orders={orders} />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// The welcome card's wheel: copies of the store's pieces spaced around a big
// circle whose top arc shows in the card, turning slowly (store.css
// .oo-wheel). A little tilt each keeps it from looking mechanical.
/** About 32 slots, rounded to a whole number of rounds of the pieces so the order never breaks. */
const wheelSlots = (n: number) => n * Math.max(1, Math.round(32 / n));
const WHEEL_TILT = [-7, 4, -3, 6, -5, 2, -6, 5];

/** No orders yet: a welcome card with this store's pieces scattered along the bottom. */
function WelcomeCard({ name, pieces }: { name: string; pieces: Product[] }) {
  return (
    <div className="relative overflow-hidden border border-(--oo-line) bg-(--oo-bg)">
      <div className="flex flex-wrap items-start justify-between gap-6 p-6 md:p-10">
        <h1 className="text-[clamp(24px,2.2vw,30px)] leading-[1.15] font-semibold tracking-[-0.03em]">
          {name ? `Welcome, ${name.split(" ")[0]}` : "Welcome"}
          <span className="block text-(--oo-muted)">Ready to shop?</span>
        </h1>
        <Link href={storeHref()} className="bg-(--oo-fg) px-6 py-3 text-[17px] text-(--oo-bg) transition-opacity hover:opacity-85">
          Shop now
        </Link>
      </div>
      {pieces.length > 0 && (
        // Each piece links to its page; the wheel stops while one is hovered
        // (store.css). Only the first round is reachable by keyboard, so the
        // repeats don't each take a tab stop.
        <div className="oo-wheel-stage relative h-[190px] md:h-[250px]">
          <div className="oo-wheel" style={{ ["--n" as string]: wheelSlots(pieces.length) }}>
            {Array.from({ length: wheelSlots(pieces.length) }, (_, i) => {
              const p = pieces[i % pieces.length];
              const repeat = i >= pieces.length;
              return (
                <Link
                  key={i}
                  href={storeHref(`/pieces/${p.slug}`)}
                  className="oo-wheel-item block"
                  aria-label={p.name}
                  tabIndex={repeat ? -1 : undefined}
                  aria-hidden={repeat || undefined}
                  style={{ ["--i" as string]: i, ["--tilt" as string]: `${WHEEL_TILT[i % WHEEL_TILT.length]}deg` }}
                >
                  <PieceImage image={p.images[0]} sizes="160px" className="h-full w-full object-cover" />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** "asha.rao@…" or "asha_rao@…" → "Asha Rao"; nothing when the address has no separator to go on. */
function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "";
  if (!/[._-]/.test(local)) return "";
  const words = local
    .split(/[._-]+/)
    .filter((w) => /^[a-z]{2,}$/i.test(w))
    .slice(0, 3);
  return words.length >= 2 ? words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ") : "";
}

const TABS = [
  { id: "orders", label: "Orders" },
  { id: "profile", label: "Profile" },
  { id: "studio", label: "Studio" },
] as const;
type Tab = (typeof TABS)[number]["id"];

