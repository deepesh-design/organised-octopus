"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EMPTY_PROFILE, isMissing, loadOrders, loadProfile, saveProfile, supabase, type Profile } from "@/lib/store/account";
import { ACCOUNTS_ENABLED, ACCOUNT_URL, storeHref } from "@/lib/store/config";
import { STATUS_LABEL, STATUS_NOTE, orderNumber, type OrderRow } from "@/lib/store/orders";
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
  const { country } = useStore();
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
        const withDefaults = { ...p, full_name: p.full_name || ((user.user_metadata?.full_name as string | undefined) ?? ""), country: p.country || country.name };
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

  // Which section is open: #profile or #orders in the address, so links
  // (e.g. "View your orders" after placing one) can open either.
  const [tab, setTab] = useState<Tab>("profile");
  useEffect(() => {
    const fromHash = () => setTab(location.hash === "#orders" ? "orders" : "profile");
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
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
        {/* Left: who's signed in, and the two sections. On phones it's a row of tabs. */}
        <nav aria-label="Account" className="lg:col-span-3">
          <div className="lg:sticky lg:top-28">
            <p className="oo-label">Account</p>
            <p className="mt-3 text-[clamp(28px,2.6vw,40px)] leading-[0.95] font-semibold tracking-[-0.04em]">{name ? `Hello, ${name.split(" ")[0]}` : "Hello"}</p>
            <p className="oo-sans mt-2 text-[14px] break-all text-(--oo-muted)">{user.email}</p>

            <ul className="mt-8 flex gap-7 border-b border-(--oo-line) lg:flex-col lg:gap-0 lg:border-b-0 lg:border-t" role="tablist" aria-orientation="vertical">
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <li key={t.id} role="presentation" className="lg:border-b lg:border-(--oo-line)">
                    <button
                      type="button"
                      role="tab"
                      id={`tab-${t.id}`}
                      aria-selected={active}
                      aria-controls={`panel-${t.id}`}
                      onClick={() => show(t.id)}
                      className={`flex w-full items-baseline justify-between gap-3 py-3 text-left text-[17px] transition-colors lg:py-4 ${
                        active ? "-mb-px border-b-2 border-current font-medium lg:mb-0 lg:border-b-0" : "text-(--oo-muted) hover:text-(--oo-fg)"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span aria-hidden="true" className={`hidden h-2 w-2 rounded-full bg-current lg:block ${active ? "" : "opacity-0"}`} />
                        {t.label}
                      </span>
                      {t.id === "orders" && orders && orders.length > 0 && <span className="oo-sans text-[13px] tabular-nums text-(--oo-muted)">{orders.length}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>

            <button type="button" onClick={signOut} className="oo-sans mt-6 hidden text-[14px] underline underline-offset-2 lg:inline-block">
              Sign out
            </button>
          </div>
        </nav>

        <div className="lg:col-span-8 lg:col-start-5">
          {tab === "profile" ? (
            <div role="tabpanel" id="panel-profile" aria-labelledby="tab-profile">
              <h1 className="text-[clamp(40px,4.6vw,72px)] leading-[0.92] font-bold tracking-[-0.045em]">Profile</h1>
              <p className="oo-sans mt-3 max-w-[52ch] text-[15px] text-(--oo-muted)">Your contact and delivery details, used for your orders. Only you and our studio can see them.</p>

              <dl className="oo-sans mt-10 grid max-w-[640px] gap-x-6 gap-y-1 border-t border-(--oo-line) pt-5 text-[15px] sm:grid-cols-[140px_1fr]">
                <dt className="text-(--oo-muted)">Email</dt>
                <dd className="break-all">{user.email}</dd>
              </dl>

              {profileState === "off" ? (
                <p className="oo-sans mt-8 text-[15px]">Saving details isn’t available yet. Please email us your delivery details with your order.</p>
              ) : (
                <form onSubmit={save} className="mt-8 max-w-[640px]" aria-busy={profileState === "loading"}>
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Delivery details</h2>
                  <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4">
                    {FIELDS.map((f) => (
                      <label key={f.key} className={`oo-sans block text-[14px] ${f.wide ? "col-span-2" : ""}`}>
                        {f.label}
                        <input
                          name={f.key}
                          autoComplete={f.auto}
                          type={f.key === "phone" ? "tel" : "text"}
                          value={profile[f.key]}
                          disabled={profileState === "loading"}
                          onChange={(e) => {
                            setProfile({ ...profile, [f.key]: e.target.value });
                            if (profileState === "saved" || profileState === "error") setProfileState("ready");
                          }}
                          className="mt-1.5 w-full border border-current bg-transparent px-3 py-3 text-[16px] outline-none disabled:opacity-50"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <button type="submit" disabled={!dirty || profileState === "saving" || profileState === "loading"} className="bg-(--oo-fg) px-8 py-4 text-lg text-(--oo-bg) hover:opacity-85 disabled:opacity-40">
                      {profileState === "saving" ? "Saving…" : "Save details"}
                    </button>
                    <p className="oo-sans text-[14px]" role="status">
                      {profileState === "saved" ? "Saved." : profileState === "error" ? "That didn’t save. Please try again." : ""}
                    </p>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div role="tabpanel" id="panel-orders" aria-labelledby="tab-orders">
              <h1 className="text-[clamp(40px,4.6vw,72px)] leading-[0.92] font-bold tracking-[-0.045em]">Orders</h1>
              <p className="oo-sans mt-3 max-w-[52ch] text-[15px] text-(--oo-muted)">Every order request you’ve placed, and where it’s up to.</p>
              {ordersError && (
                <p className="oo-sans mt-6 text-[15px]" role="alert">
                  Your orders couldn’t be loaded right now. Please try again shortly.
                </p>
              )}
              {orders === null ? (
                <div className="mt-10 border-t border-(--oo-line) pt-6" aria-busy="true" />
              ) : orders.length === 0 ? (
                <div className="mt-10 border-t border-(--oo-line) pt-6">
                  <p className="text-2xl font-semibold tracking-[-0.02em]">No orders yet.</p>
                  <Link href={storeHref()} className="mt-4 inline-block underline underline-offset-4">
                    Back to shop
                  </Link>
                </div>
              ) : (
                <div className="mt-4">
                  <OrderList orders={orders} />
                </div>
              )}
            </div>
          )}

          <button type="button" onClick={signOut} className="oo-sans mt-12 text-[14px] underline underline-offset-2 lg:hidden">
            Sign out
          </button>
        </div>
      </div>
    </section>
  );
}

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "orders", label: "Orders" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function OrderList({ orders }: { orders: OrderRow[] }) {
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
            <p className="oo-sans mt-2 text-[14px] text-(--oo-muted)">{STATUS_NOTE[o.status]}</p>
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
