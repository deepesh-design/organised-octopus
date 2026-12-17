"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ACCOUNTS_ENABLED, ACCOUNT_URL, storeHref } from "@/lib/store/config";
import { INDIAN_STATES } from "@/lib/store/india";
import { EMPTY_PROFILE, loadOrders, loadProfile, payOrder, saveProfile, supabase, type CheckoutAddress, type Profile } from "@/lib/store/account";
import { notifySignup } from "@/lib/store/notify";
import { formatPrice, orderNumber, type OrderRow } from "@/lib/store/orders";
import { PRODUCTS } from "@/lib/store/products";
import { PieceImage } from "./PieceImage";
import { PoliciesModal } from "./PoliciesModal";
import { RazorpayLogo, SecuredByRazorpay } from "./RazorpayMark";

/**
 * Checkout for a confirmed order (/checkout/?order=ID), laid out like
 * Shopify's: contact, delivery address, delivery, payment and billing address
 * on the left; the order summary on the right (a fold-out bar on phones);
 * "Terms and policies" opens the policies in a window. Paying confirms the
 * details with the pay-order Edge Function, then Razorpay's window takes the
 * payment and confirm-payment marks the order paid.
 */

type Form = {
  firstName: string;
  lastName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
};
const EMPTY_FORM: Form = { firstName: "", lastName: "", line1: "", line2: "", city: "", state: "", postalCode: "", phone: "" };
const EMPTY_ADDRESS: CheckoutAddress = { line1: "", line2: "", city: "", state: "", postalCode: "" };

const PIN_RE = /^[1-9][0-9]{5}$/;
const PHONE_RE = /^(\+91)?[6-9][0-9]{9}$/;
const cleanPhone = (p: string) => p.replace(/[\s-]/g, "").replace(/^0(?=\d{10}$)/, "");

function formFromProfile(p: Profile, order: OrderRow): Form {
  const name = (p.full_name || order.customer_name || "").trim();
  const [first, ...rest] = name.split(/\s+/);
  return {
    firstName: first ?? "",
    lastName: rest.join(" "),
    line1: p.address_line1,
    line2: p.address_line2,
    city: p.city,
    state: INDIAN_STATES.includes(p.state as (typeof INDIAN_STATES)[number]) ? p.state : "",
    postalCode: p.postal_code,
    phone: p.phone || order.phone || "",
  };
}

/** What's missing, field by field ("" when fine). */
function problems(f: Form, billing: CheckoutAddress | null) {
  const out: Partial<Record<string, string>> = {};
  if (!f.firstName.trim()) out.firstName = "Enter a first name";
  if (!f.line1.trim()) out.line1 = "Enter an address";
  if (!f.city.trim()) out.city = "Enter a city";
  if (!f.state) out.state = "Select a state";
  if (!PIN_RE.test(f.postalCode.trim())) out.postalCode = "Enter a 6-digit PIN code";
  if (!PHONE_RE.test(cleanPhone(f.phone))) out.phone = "Enter a 10-digit mobile number";
  if (billing) {
    if (!billing.line1.trim()) out.b_line1 = "Enter an address";
    if (!billing.city.trim()) out.b_city = "Enter a city";
    if (!billing.state) out.b_state = "Select a state";
    if (!PIN_RE.test(billing.postalCode.trim())) out.b_postalCode = "Enter a 6-digit PIN code";
  }
  return out;
}

export function CheckoutView() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [order, setOrder] = useState<OrderRow | null | undefined>(undefined);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [saveInfo, setSaveInfo] = useState(true);
  const [news, setNews] = useState(false);
  const [billingSame, setBillingSame] = useState(true);
  const [billing, setBilling] = useState<CheckoutAddress>(EMPTY_ADDRESS);
  const [tried, setTried] = useState(false);
  const [pay, setPay] = useState<"idle" | "paying" | "paid">("idle");
  const [message, setMessage] = useState("");
  const [policy, setPolicy] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  useEffect(() => {
    if (!ACCOUNTS_ENABLED) return;
    const id = Number(new URL(location.href).searchParams.get("order"));
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address */
    setOrderId(Number.isInteger(id) && id > 0 ? id : null);
    supabase()
      .auth.getUser()
      .then(({ data }) => setUser(data.user ?? null));
  }, []);

  useEffect(() => {
    if (!user) return;
    let live = true;
    (async () => {
      try {
        const orders = await loadOrders();
        const found = orders.find((o) => o.id === orderId) ?? null;
        const p = await loadProfile(user.id).catch(() => EMPTY_PROFILE);
        if (!live) return;
        setOrder(found);
        setProfile(p);
        if (found) setForm(formFromProfile(p, found));
      } catch {
        if (live) setLoadError("We couldn’t load your order. Please refresh the page.");
      }
    })();
    return () => {
      live = false;
    };
  }, [user, orderId]);

  const errors = useMemo(() => problems(form, billingSame ? null : billing), [form, billing, billingSame]);
  const show = (key: string) => (tried ? errors[key] : undefined);
  const closePolicy = useCallback((slug: string | null) => setPolicy(slug), []);

  const signIn = () => {
    try {
      localStorage.setItem("oo_next", location.pathname + location.search);
    } catch {
      /* storage off */
    }
    // A full load: the account page handles the sign-in link and brings them back.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.href = `${ACCOUNT_URL}?next=${encodeURIComponent(location.pathname + location.search)}`;
  };

  if (!ACCOUNTS_ENABLED) return <Notice title="Checkout isn’t open yet" body="Please email us to order." />;
  if (user === undefined || (user && order === undefined && !loadError)) return <section className="min-h-[70vh]" aria-busy="true" />;
  if (!user?.email) {
    return (
      <Notice title="Sign in to pay" body="Sign in with the email you ordered with, and you’ll come straight back here.">
        <button type="button" onClick={signIn} className="mt-8 bg-(--oo-fg) px-8 py-4 text-lg text-(--oo-bg) hover:opacity-85">
          Sign in
        </button>
      </Notice>
    );
  }
  if (loadError) return <Notice title="Something went wrong" body={loadError} />;
  if (!order) return <Notice title="We couldn’t find that order" body="It may be on another account. Check your orders, or email us." orders />;

  const price = Number(order.price ?? 0);
  const delivery = Number(order.delivery_charge ?? 0);
  const total = price + delivery;
  const currency = order.currency ?? "INR";
  const email = user.email;

  if (pay === "paid" || order.payment_status === "paid") {
    return (
      <Notice
        title={`Thank you${form.firstName ? `, ${form.firstName}` : ""}!`}
        body={`Order ${orderNumber(order.id)} is paid (${formatPrice(total, currency)}). We’ll email ${email} as your piece moves along, and you can follow it in your orders.`}
        orders
        tick
      />
    );
  }
  if (order.status !== "confirmed" || !order.price) {
    return <Notice title="This order isn’t ready to pay yet" body="We’ll email you once the price and timing are confirmed." orders />;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!order || !user) return;
    setTried(true);
    setMessage("");
    if (Object.keys(errors).length) {
      setMessage("Please check the highlighted fields.");
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setPay("paying");
    const deliveryAddress = { line1: form.line1.trim(), line2: form.line2.trim(), city: form.city.trim(), state: form.state, postalCode: form.postalCode.trim() };
    const name = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
    const phone = cleanPhone(form.phone);
    // Saved for next time (account profile) and the newsletter don't hold up paying.
    if (saveInfo) {
      saveProfile(user.id, {
        ...profile,
        full_name: name,
        phone,
        address_line1: deliveryAddress.line1,
        address_line2: deliveryAddress.line2,
        city: deliveryAddress.city,
        state: deliveryAddress.state,
        postal_code: deliveryAddress.postalCode,
        country: order.country || "India",
      }).catch(() => {});
    }
    if (news && user.email) notifySignup({ email: user.email, country: order.country || "India" }).catch(() => {});
    try {
      const result = await payOrder(order.id, {
        name,
        phone,
        delivery: deliveryAddress,
        billing: billingSame ? null : { ...billing, line1: billing.line1.trim(), line2: billing.line2.trim(), city: billing.city.trim(), postalCode: billing.postalCode.trim() },
      });
      if (result === "paid") {
        setPay("paid");
        window.scrollTo(0, 0);
      } else {
        setPay("idle");
        setMessage("Payment window closed. You haven’t been charged; pay whenever you’re ready.");
      }
    } catch (err) {
      setPay("idle");
      setMessage(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value });
  const setB = (key: keyof CheckoutAddress) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setBilling({ ...billing, [key]: e.target.value });

  const summary = <Summary order={order} price={price} delivery={delivery} total={total} currency={currency} />;

  return (
    <div className="oo-checkout pt-[68px] md:pt-[84px]">
      {/* Phones: the summary folds away under a bar with the total, as on Shopify. */}
      <div className="border-y border-(--oo-line) bg-(--oo-card) lg:hidden">
        <button
          type="button"
          onClick={() => setSummaryOpen((o) => !o)}
          aria-expanded={summaryOpen}
          aria-controls="oo-summary-mobile"
          className="flex w-full items-center justify-between px-4 py-4 text-[15px] md:px-6"
        >
          <span className="flex items-center gap-2">
            {summaryOpen ? "Hide order summary" : "Show order summary"}
            <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className={summaryOpen ? "rotate-180" : ""}>
              <path d="M1 1.5l5 5 5-5" />
            </svg>
          </span>
          <span className="text-[18px] font-semibold">{formatPrice(total, currency)}</span>
        </button>
        <div id="oo-summary-mobile" hidden={!summaryOpen} className="px-4 pb-6 md:px-6">
          {summary}
        </div>
      </div>

      <div className="grid lg:min-h-[calc(100vh-84px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form noValidate onSubmit={submit} className="px-4 pt-8 pb-16 md:px-6 lg:border-r lg:border-(--oo-line) lg:pt-10 lg:pr-12 lg:pl-[max(24px,calc(50vw-620px))]">
          <div className="mx-auto max-w-[580px] lg:mr-0 lg:ml-auto">
            <p className="oo-label text-(--oo-muted)">Checkout · {orderNumber(order.id)}</p>

            <Section title="Contact">
              <div className="flex items-center justify-between gap-4 border border-(--oo-line) px-4 py-3.5">
                <span className="oo-sans min-w-0 truncate text-[16px]">{email}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase().auth.signOut();
                    location.reload();
                  }}
                  className="oo-sans shrink-0 text-[14px] underline underline-offset-2"
                >
                  Not you?
                </button>
              </div>
              <Check checked={news} onChange={setNews}>
                Email me when something new is ready
              </Check>
            </Section>

            <Section title="Delivery">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Country/Region" className="col-span-2">
                  <input value={order.country || "India"} readOnly className="oo-input cursor-default text-(--oo-muted)" />
                </Field>
                <Field label="First name" error={show("firstName")}>
                  <input value={form.firstName} onChange={set("firstName")} autoComplete="shipping given-name" className="oo-input" aria-invalid={!!show("firstName")} />
                </Field>
                <Field label="Last name">
                  <input value={form.lastName} onChange={set("lastName")} autoComplete="shipping family-name" className="oo-input" />
                </Field>
                <Field label="Address" className="col-span-2" error={show("line1")}>
                  <input value={form.line1} onChange={set("line1")} autoComplete="shipping address-line1" className="oo-input" aria-invalid={!!show("line1")} />
                </Field>
                <Field label="Apartment, suite, etc. (optional)" className="col-span-2">
                  <input value={form.line2} onChange={set("line2")} autoComplete="shipping address-line2" className="oo-input" />
                </Field>
                <div className="col-span-2 grid gap-3 sm:grid-cols-3">
                  <Field label="City" error={show("city")}>
                    <input value={form.city} onChange={set("city")} autoComplete="shipping address-level2" className="oo-input" aria-invalid={!!show("city")} />
                  </Field>
                  <Field label="State" error={show("state")}>
                    <StateSelect value={form.state} onChange={set("state")} auto="shipping address-level1" invalid={!!show("state")} />
                  </Field>
                  <Field label="PIN code" error={show("postalCode")}>
                    <input
                      value={form.postalCode}
                      onChange={set("postalCode")}
                      autoComplete="shipping postal-code"
                      inputMode="numeric"
                      maxLength={6}
                      className="oo-input"
                      aria-invalid={!!show("postalCode")}
                    />
                  </Field>
                </div>
                <Field label="Phone" className="col-span-2" error={show("phone")} hint="For the courier, about your delivery.">
                  <input value={form.phone} onChange={set("phone")} type="tel" autoComplete="shipping tel" className="oo-input" aria-invalid={!!show("phone")} />
                </Field>
              </div>
              <Check checked={saveInfo} onChange={setSaveInfo}>
                Save this information for next time
              </Check>
            </Section>

            <Section title="Delivery method">
              <div className="flex items-start justify-between gap-4 border border-current px-4 py-4">
                <div>
                  <p className="text-[16px] font-medium">Insured delivery to your door</p>
                  <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">Dispatched when your piece is ready, as agreed. Then usually 3 to 10 working days.</p>
                </div>
                <p className="text-[16px] font-medium whitespace-nowrap">{delivery ? formatPrice(delivery, currency) : "Free"}</p>
              </div>
            </Section>

            <Section title="Payment" note="All transactions are secure and encrypted.">
              <div className="border border-current">
                <div className="flex items-center gap-3 border-b border-(--oo-line) px-4 py-4">
                  <span className="grid h-[18px] w-[18px] place-items-center rounded-full border border-current" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-current" />
                  </span>
                  <span className="inline-flex rounded-[5px] bg-white px-2 py-1.5">
                    <RazorpayLogo height={17} />
                  </span>
                  <span className="oo-sans ml-auto text-right text-[13px] text-(--oo-muted)">UPI · Cards · Netbanking · Wallets</span>
                </div>
                <div className="oo-sans flex flex-col items-center gap-3 bg-(--oo-card) px-6 py-6 text-center text-[14px]">
                  <svg width="44" height="30" viewBox="0 0 44 30" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                    <rect x="0.7" y="0.7" width="34" height="24" rx="2" />
                    <path d="M0.7 6.5h34M4.5 3.6h.01M7.5 3.6h.01M10.5 3.6h.01" strokeLinecap="round" />
                    <path d="M28 21h14m-4-4 4 4-4 4" />
                  </svg>
                  <p className="max-w-[40ch]">After you click “Pay now”, Razorpay’s secure window opens here to complete your payment.</p>
                </div>
              </div>
            </Section>

            <Section title="Billing address">
              <div className="border border-current" role="radiogroup" aria-label="Billing address">
                <Radio checked={billingSame} onChange={() => setBillingSame(true)} name="billing">
                  Same as delivery address
                </Radio>
                <div className="border-t border-(--oo-line)">
                  <Radio checked={!billingSame} onChange={() => setBillingSame(false)} name="billing">
                    Use a different billing address
                  </Radio>
                </div>
                {!billingSame && (
                  <div className="grid grid-cols-2 gap-3 border-t border-(--oo-line) bg-(--oo-card) px-4 py-5">
                    <Field label="Address" className="col-span-2" error={show("b_line1")}>
                      <input value={billing.line1} onChange={setB("line1")} autoComplete="billing address-line1" className="oo-input" aria-invalid={!!show("b_line1")} />
                    </Field>
                    <Field label="Apartment, suite, etc. (optional)" className="col-span-2">
                      <input value={billing.line2} onChange={setB("line2")} autoComplete="billing address-line2" className="oo-input" />
                    </Field>
                    <div className="col-span-2 grid gap-3 sm:grid-cols-3">
                      <Field label="City" error={show("b_city")}>
                        <input value={billing.city} onChange={setB("city")} autoComplete="billing address-level2" className="oo-input" aria-invalid={!!show("b_city")} />
                      </Field>
                      <Field label="State" error={show("b_state")}>
                        <StateSelect value={billing.state} onChange={setB("state")} auto="billing address-level1" invalid={!!show("b_state")} />
                      </Field>
                      <Field label="PIN code" error={show("b_postalCode")}>
                        <input
                          value={billing.postalCode}
                          onChange={setB("postalCode")}
                          autoComplete="billing postal-code"
                          inputMode="numeric"
                          maxLength={6}
                          className="oo-input"
                          aria-invalid={!!show("b_postalCode")}
                        />
                      </Field>
                    </div>
                  </div>
                )}
              </div>
            </Section>

            <button type="submit" disabled={pay === "paying"} className="mt-10 w-full bg-(--oo-fg) py-5 text-[19px] font-medium text-(--oo-bg) transition-opacity hover:opacity-85 disabled:opacity-50">
              {pay === "paying" ? "Opening payment…" : `Pay now · ${formatPrice(total, currency)}`}
            </button>
            <div className="mt-3 flex justify-center">
              <SecuredByRazorpay />
            </div>
            <p className="oo-sans mt-2 min-h-[1.5em] text-[14px]" role="status" aria-live="polite">
              {message}
            </p>
            <p className="oo-sans mt-1 text-[13px] text-(--oo-muted)">
              By paying, you agree to our{" "}
              <button type="button" onClick={() => setPolicy("terms")} className="underline underline-offset-2">
                terms of sale
              </button>{" "}
              and{" "}
              <button type="button" onClick={() => setPolicy("returns")} className="underline underline-offset-2">
                returns policy
              </button>
              .
            </p>

            <nav aria-label="Terms and policies" className="oo-sans mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-(--oo-line) pt-5 text-[13px]">
              <button type="button" onClick={() => setPolicy("returns")} className="underline underline-offset-2">
                Refund policy
              </button>
              <button type="button" onClick={() => setPolicy("shipping")} className="underline underline-offset-2">
                Shipping
              </button>
              <button type="button" onClick={() => setPolicy("privacy")} className="underline underline-offset-2">
                Privacy policy
              </button>
              <button type="button" onClick={() => setPolicy("terms")} className="underline underline-offset-2">
                Terms of sale
              </button>
            </nav>
          </div>
        </form>

        <aside aria-label="Order summary" className="hidden bg-(--oo-card) px-12 pt-12 pb-16 lg:block lg:pr-[max(24px,calc(50vw-620px))]">
          <div className="sticky top-28 max-w-[460px]">{summary}</div>
        </aside>
      </div>

      <PoliciesModal open={policy} onChange={closePolicy} />
    </div>
  );
}

function Summary({ order, price, delivery, total, currency }: { order: OrderRow; price: number; delivery: number; total: number; currency: string }) {
  const one = order.items.length === 1;
  return (
    <div>
      <ul className="flex flex-col gap-4">
        {order.items.map((it) => {
          const piece = PRODUCTS.find((p) => p.slug === it.slug);
          return (
            <li key={it.slug + it.name} className="flex items-center gap-4">
              <Link href={storeHref(`/pieces/${it.slug}`)} className="relative block h-[72px] w-[60px] shrink-0 overflow-hidden rounded-md border border-(--oo-line) bg-(--oo-bg)">
                {piece?.images[0] && <PieceImage image={piece.images[0]} sizes="60px" className="h-full w-full object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] leading-tight font-medium">{it.name}</p>
                <p className="oo-sans mt-0.5 text-[13px] text-(--oo-muted)">Made by hand for you</p>
              </div>
              {one && <p className="text-[16px] whitespace-nowrap">{formatPrice(price, currency)}</p>}
            </li>
          );
        })}
      </ul>
      <dl className="oo-sans mt-7 grid grid-cols-[1fr_auto] gap-y-2 text-[15px]">
        <dt>Subtotal</dt>
        <dd className="text-right">{formatPrice(price, currency)}</dd>
        <dt>Delivery</dt>
        <dd className="text-right">{delivery ? formatPrice(delivery, currency) : "Free"}</dd>
      </dl>
      <div className="mt-5 flex items-baseline justify-between gap-4">
        <p className="text-[22px] font-semibold">Total</p>
        <p className="text-[24px] font-semibold tracking-[-0.02em]">
          <span className="oo-sans mr-2 text-[13px] font-normal text-(--oo-muted)">{currency}</span>
          {formatPrice(total, currency)}
        </p>
      </div>
      <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">Including GST</p>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-[24px] leading-tight font-semibold tracking-[-0.03em]">{title}</h2>
      {note && <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({ label, error, hint, className = "", children }: { label: string; error?: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`oo-sans block text-[14px] ${className}`}>
      <span className="mb-1.5 block">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[13px] text-(--oo-brand)">{error}</span> : hint ? <span className="mt-1 block text-[13px] text-(--oo-muted)">{hint}</span> : null}
    </label>
  );
}

function StateSelect({ value, onChange, auto, invalid }: { value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; auto: string; invalid: boolean }) {
  return (
    <select value={value} onChange={onChange} autoComplete={auto} className="oo-select" aria-invalid={invalid}>
      <option value="" disabled>
        Select
      </option>
      {INDIAN_STATES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="oo-sans mt-3 flex cursor-pointer items-center gap-3 text-[15px]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-[18px] w-[18px] accent-(--oo-fg)" />
      {children}
    </label>
  );
}

function Radio({ checked, onChange, name, children }: { checked: boolean; onChange: () => void; name: string; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-4 py-4 text-[16px]">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="h-[18px] w-[18px] accent-(--oo-fg)" />
      {children}
    </label>
  );
}

function Notice({ title, body, orders, tick, children }: { title: string; body: string; orders?: boolean; tick?: boolean; children?: React.ReactNode }) {
  return (
    <section className="min-h-[60vh] px-4 pt-24 pb-24 md:px-6 md:pt-32">
      <div className="mx-auto max-w-[620px]">
        {tick && (
          <span className="mb-6 grid h-14 w-14 place-items-center rounded-full border-2 border-current" aria-hidden="true">
            <svg width="24" height="18" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M2 9.5l6.5 6L22 2" />
            </svg>
          </span>
        )}
        <h1 className="text-[clamp(36px,4.6vw,60px)] leading-[0.95] font-semibold tracking-[-0.045em]">{title}</h1>
        <p className="oo-sans mt-5 text-[17px] leading-[1.5]">{body}</p>
        {children}
        {orders && ACCOUNT_URL && (
          <div className="mt-8 flex flex-wrap gap-4">
            <a href={`${ACCOUNT_URL}#orders`} className="bg-(--oo-fg) px-8 py-4 text-lg text-(--oo-bg) hover:opacity-85">
              View your orders
            </a>
            <Link href={storeHref()} className="border border-current px-8 py-4 text-lg hover:bg-(--oo-fg) hover:text-(--oo-bg)">
              Continue shopping
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
