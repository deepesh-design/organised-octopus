"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EMPTY_PROFILE, isMissing, loadOrders, loadProfile, payOrder, saveProfile, supabase, type Profile } from "@/lib/store/account";
import { ACCOUNTS_ENABLED, ACCOUNT_URL, storeHref } from "@/lib/store/config";
import { STATUS_LABEL, STATUS_NOTE, formatPrice, orderNumber, type OrderRow } from "@/lib/store/orders";
import type { Product } from "@/lib/store/products";
import { PieceImage } from "./PieceImage";
import { AccountSignIn } from "./AccountSignIn";
import { useStore } from "./StoreProvider";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

const FIELDS: { key: keyof Profile; label: string; auto: string; wide?: boolean }[] = [
  { key: "full_name", label: "Full name", auto: "name", wide: true },
  { key: "phone", label: "Phone", auto: "tel", wide: true },
  { key: "address_line1", label: "Address", auto: "address-line1", wide: true },
  { key: "address_line2", label: "Apartment, floor, landmark (optional)", auto: "address-line2", wide: true },
  { key: "city", label: "City", auto: "address-level2" },
  { key: "state", label: "State", auto: "address-level1" },
  { key: "postal_code", label: "PIN / ZIP code", auto: "postal-code" },
  { key: "country", label: "Country", auto: "country-name" },
];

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
  const [saved, setSaved] = useState<Profile>(EMPTY_PROFILE);
  const [profileState, setProfileState] = useState<"loading" | "ready" | "saving" | "saved" | "error" | "off">("loading");
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [ordersError, setOrdersError] = useState(false);

  useEffect(() => {
    let live = true;
    loadProfile(user.id)
      .then((p) => {
        if (!live) return;
        // A head start: the name from Google (when used) or guessed from a
        // separated email address, and the store's country. Nothing is saved
        // until they press Save.
        const withDefaults = {
          ...p,
          full_name: p.full_name || ((user.user_metadata?.full_name as string | undefined) ?? "") || nameFromEmail(user.email ?? ""),
          country: p.country || country.name,
        };
        setProfile(withDefaults);
        setSaved(p);
        setProfileState("ready");
      })
      .catch((e: Error) => live && setProfileState(isMissing(e.message) ? "off" : "error"));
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

  const dirty = (Object.keys(profile) as (keyof Profile)[]).some((k) => profile[k] !== saved[k]);
  // Saved details show as a summary with "Edit"; the form opens only while editing
  // (straight away when nothing is saved yet).
  const [editing, setEditing] = useState<boolean | null>(null);
  const hasSaved = !!(saved.full_name || saved.phone || saved.address_line1 || saved.city);
  // Nothing saved yet: an "Add delivery details" prompt rather than an empty form.
  const isEditing = editing ?? false;

  // Which section is open: #profile or #orders in the address, so links
  // (e.g. "View your orders" after placing one) can open either.
  // Orders first, as on Shopify's customer accounts; #profile opens Profile.
  const [tab, setTab] = useState<Tab>("orders");
  useEffect(() => {
    const fromHash = () => setTab(location.hash === "#profile" ? "profile" : "orders");
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  const show = (t: Tab) => {
    setTab(t);
    history.replaceState(history.state, "", `${location.pathname}#${t}`);
    window.scrollTo({ top: 0 });
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setProfileState("saving");
    try {
      await saveProfile(user.id, profile);
      setSaved(profile);
      setProfileState("saved");
      setEditing(false);
    } catch {
      setProfileState("error");
    }
  }

  const name = saved.full_name || profile.full_name;
  const signOut = async () => {
    await supabase().auth.signOut();
    location.replace(ACCOUNT_URL ?? storeHref());
  };

  return (
    <section className="px-4 pt-28 pb-24 md:px-6 md:pt-32">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-6">
        {/* Left: the two sections in large type, as on Shopify's customer accounts. */}
        <nav aria-label="Account" className="lg:col-span-3">
          <div className="lg:sticky lg:top-28">
            <ul className="flex gap-8 lg:flex-col lg:gap-2" role="tablist" aria-orientation="vertical">
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <li key={t.id} role="presentation">
                    <button
                      type="button"
                      role="tab"
                      id={`tab-${t.id}`}
                      aria-selected={active}
                      aria-controls={`panel-${t.id}`}
                      onClick={() => show(t.id)}
                      className={`text-[clamp(26px,2.2vw,32px)] leading-tight font-semibold tracking-[-0.03em] transition-colors ${active ? "" : "text-(--oo-muted) hover:text-(--oo-fg)"}`}
                    >
                      {t.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={signOut} className="oo-sans mt-8 hidden text-[14px] text-(--oo-muted) underline underline-offset-2 hover:text-(--oo-fg) lg:inline-block">
              Sign out
            </button>
          </div>
        </nav>

        <div className="lg:col-span-7 lg:col-start-5">
          {tab === "orders" ? (
            <div role="tabpanel" id="panel-orders" aria-labelledby="tab-orders">
              {ordersError && (
                <p className="oo-sans mb-6 text-[15px]" role="alert">
                  Your orders couldn’t be loaded right now. Please try again shortly.
                </p>
              )}
              {orders === null ? (
                <div className="h-[420px] rounded-2xl border border-(--oo-line)" aria-busy="true" />
              ) : orders.length === 0 ? (
                <WelcomeCard name={name} pieces={products} />
              ) : (
                <div className="rounded-2xl border border-(--oo-line) bg-(--oo-bg) p-6 md:p-10">
                  <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">Orders</h1>
                  <p className="oo-sans mt-1 text-[15px] text-(--oo-muted)">Every order request you’ve placed, and where it’s up to.</p>
                  <div className="mt-4">
                    <OrderList orders={orders} onPaid={() => loadOrders().then(setOrders).catch(() => {})} />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div role="tabpanel" id="panel-profile" aria-labelledby="tab-profile" className="rounded-2xl border border-(--oo-line) bg-(--oo-bg) p-6 md:p-10">
              <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">Profile</h1>
              <p className="oo-sans mt-1 text-[15px] text-(--oo-muted)">Your contact and delivery details, used for your orders. Only you and our studio can see them.</p>

              <dl className="oo-sans mt-8 grid gap-x-6 gap-y-1 border-t border-(--oo-line) pt-5 text-[15px] sm:grid-cols-[140px_1fr]">
                <dt className="text-(--oo-muted)">Email</dt>
                <dd className="break-all">{user.email}</dd>
              </dl>

              {profileState === "off" ? (
                <p className="oo-sans mt-8 text-[15px]">Saving details isn’t available yet. Please email us your delivery details with your order.</p>
              ) : profileState === "loading" ? (
                <div className="mt-8 h-40" aria-busy="true" />
              ) : !isEditing && !hasSaved ? (
                <div className="mt-8 border-t border-(--oo-line) pt-8">
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">No delivery details yet</h2>
                  <p className="oo-sans mt-2 max-w-[46ch] text-[15px] leading-relaxed text-(--oo-muted)">Add them once and every order request carries them, so we can confirm delivery without asking again.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(true);
                      setProfileState("ready");
                    }}
                    className="mt-6 bg-(--oo-fg) px-7 py-3.5 text-[17px] text-(--oo-bg) hover:opacity-85"
                  >
                    Add delivery details
                  </button>
                </div>
              ) : !isEditing ? (
                <div className="mt-8">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Delivery details</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(true);
                        setProfileState("ready");
                      }}
                      className="oo-sans text-[15px] underline underline-offset-2"
                    >
                      Edit
                    </button>
                  </div>
                  {profileState === "saved" && (
                    <p className="oo-sans mt-3 inline-flex items-center gap-2 bg-(--oo-fg) px-3 py-1.5 text-[14px] text-(--oo-bg)" role="status">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="M2 7.5l3 3 7-7" />
                      </svg>
                      Your details are saved.
                    </p>
                  )}
                  <dl className="oo-sans mt-5 grid gap-x-6 gap-y-3 text-[15px] sm:grid-cols-[140px_1fr]">
                    <dt className="text-(--oo-muted)">Name</dt>
                    <dd>{saved.full_name || "—"}</dd>
                    <dt className="text-(--oo-muted)">Phone</dt>
                    <dd>{saved.phone || "—"}</dd>
                    <dt className="text-(--oo-muted)">Address</dt>
                    <dd>
                      {[saved.address_line1, saved.address_line2, [saved.city, saved.state, saved.postal_code].filter(Boolean).join(", "), saved.country]
                        .filter(Boolean)
                        .map((line) => (
                          <span key={line} className="block">
                            {line}
                          </span>
                        ))}
                      {!saved.address_line1 && !saved.city && "—"}
                    </dd>
                  </dl>
                </div>
              ) : (
                <form onSubmit={save} className="mt-8">
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Delivery details</h2>
                  {!hasSaved && <p className="oo-sans mt-2 text-[14px] text-(--oo-muted)">Tip: click into a field and your browser can fill in your saved name, phone and address.</p>}
                  <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4">
                    {FIELDS.map((f) => (
                      <label key={f.key} className={`oo-sans block text-[14px] ${f.wide ? "col-span-2" : ""}`}>
                        {f.label}
                        <input
                          name={f.key}
                          autoComplete={f.auto}
                          type={f.key === "phone" ? "tel" : "text"}
                          value={profile[f.key]}
                          onChange={(e) => {
                            setProfile({ ...profile, [f.key]: e.target.value });
                            if (profileState === "error") setProfileState("ready");
                          }}
                          className="mt-1.5 w-full border border-current bg-transparent px-3 py-3 text-[16px] outline-none"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-5">
                    <button
                      type="submit"
                      disabled={profileState === "saving" || (!dirty && hasSaved)}
                      className="bg-(--oo-fg) px-8 py-4 text-lg text-(--oo-bg) hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {profileState === "saving" ? "Saving…" : "Save details"}
                    </button>
                    {(hasSaved || editing) && (
                      <button
                        type="button"
                        onClick={() => {
                          // Back to what's saved (keeping the head start when nothing is).
                          if (hasSaved) setProfile(saved);
                          setEditing(false);
                          setProfileState("ready");
                        }}
                        className="oo-sans text-[15px] underline underline-offset-2"
                      >
                        Cancel
                      </button>
                    )}
                    <p className="oo-sans text-[14px]" role="alert">
                      {profileState === "error" ? "That didn’t save. Please check your connection and try again." : ""}
                    </p>
                  </div>
                </form>
              )}
            </div>
          )}

          <button type="button" onClick={signOut} className="oo-sans mt-10 text-[14px] text-(--oo-muted) underline underline-offset-2 lg:hidden">
            Sign out
          </button>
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
    <div className="relative overflow-hidden rounded-2xl border border-(--oo-line) bg-(--oo-bg)">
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
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Pay for a confirmed, priced order (Razorpay), or show that it's paid. */
function Payment({ order, onPaid }: { order: OrderRow; onPaid: () => void }) {
  const [state, setState] = useState<"idle" | "opening" | "error">("idle");
  const [message, setMessage] = useState("");
  if (!order.price) return null;
  const amount = formatPrice(order.price, order.currency);
  if (order.payment_status === "paid") {
    return (
      <p className="oo-sans mt-3 text-[14px]">
        <span className="font-medium">Paid {amount}</span>
        {order.paid_at && <span className="text-(--oo-muted)"> on {dateFmt.format(new Date(order.paid_at))}</span>}
      </p>
    );
  }
  if (order.status !== "confirmed") return <p className="oo-sans mt-3 text-[14px]">{amount}</p>;
  return (
    <div className="mt-4">
      <button
        type="button"
        disabled={state === "opening"}
        onClick={async () => {
          setState("opening");
          setMessage("");
          try {
            const result = await payOrder(order.id);
            setState("idle");
            if (result === "paid") onPaid();
          } catch (e) {
            setState("error");
            setMessage(e instanceof Error ? e.message : "Something went wrong. Please try again.");
          }
        }}
        className="bg-(--oo-fg) px-6 py-3 text-[16px] text-(--oo-bg) hover:opacity-85 disabled:opacity-50"
      >
        {state === "opening" ? "Opening…" : `Pay ${amount}`}
      </button>
      <p className="oo-sans mt-2 min-h-[1.25em] text-[13px] text-(--oo-muted)" role="status">
        {message || "UPI, cards and netbanking, through Razorpay."}
      </p>
    </div>
  );
}

function OrderList({ orders, onPaid }: { orders: OrderRow[]; onPaid: () => void }) {
  return (
    <ul className="mt-6 border-t border-(--oo-line)">
      {orders.map((o) => (
        <li key={o.id} className="grid gap-3 border-b border-(--oo-line) py-6 md:grid-cols-12 md:gap-6">
          <div className="md:col-span-3">
            <p className="text-xl font-semibold tracking-[-0.02em]">{orderNumber(o.id)}</p>
            <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">{dateFmt.format(new Date(o.created_at))}</p>
          </div>
          <div className="md:col-span-5">
            <ul className="text-[17px]">
              {o.items.map((it) => (
                <li key={it.slug}>
                  <Link href={storeHref(`/pieces/${it.slug}`)} className="hover:underline">
                    {it.name}
                  </Link>
                </li>
              ))}
            </ul>
            {o.country && <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">Delivering to {o.country}</p>}
          </div>
          <div className="md:col-span-4">
            <p className="oo-label inline-block border border-current px-2 py-1">{STATUS_LABEL[o.status]}</p>
            <p className="oo-sans mt-2 text-[14px] text-(--oo-muted)">
              {o.status === "confirmed" && o.price && o.payment_status !== "paid" ? "Price and timing agreed. We’ll start making it once it’s paid." : STATUS_NOTE[o.status]}
            </p>
            <Payment order={o} onPaid={onPaid} />
            {o.tracking && (
              <p className="oo-sans mt-2 text-[14px]">
                {/^https?:\/\//.test(o.tracking) ? (
                  <a href={o.tracking} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    Track your delivery
                  </a>
                ) : (
                  <>Tracking: {o.tracking}</>
                )}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
