"use client";

// Customer accounts in the browser: profile, order history and placing an
// order request, all as the signed-in customer through Supabase. Row-level
// security (supabase/migrations/0003_customer_accounts.sql) is what keeps each
// customer to their own rows; nothing here is trusted beyond that.

import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { orderNumber, type OrderRow } from "./orders";

let client: SupabaseClient | null = null;
/** One Supabase client per page (it keeps the session and refreshes it). */
export const supabase = () => (client ??= createClient());

export type Profile = {
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};

export const EMPTY_PROFILE: Profile = { full_name: "", phone: "", address_line1: "", address_line2: "", city: "", state: "", postal_code: "", country: "" };

const PROFILE_FIELDS = Object.keys(EMPTY_PROFILE) as (keyof Profile)[];

/** Supabase's error for a table that isn't there yet (migration not run). */
export const isMissing = (message: string) => /(does not exist|schema cache|relation .* not found)/i.test(message);

export async function loadProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase().from("store_profiles").select(PROFILE_FIELDS.join(",")).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return { ...EMPTY_PROFILE, ...((data as Partial<Profile> | null) ?? {}) };
}

export async function saveProfile(userId: string, profile: Profile) {
  const row = Object.fromEntries(PROFILE_FIELDS.map((k) => [k, (profile[k] ?? "").trim().slice(0, 200)]));
  const { error } = await supabase()
    .from("store_profiles")
    .upsert({ user_id: userId, ...row, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function loadOrders(): Promise<OrderRow[]> {
  // RLS returns only this customer's orders (matched on their sign-in email).
  const { data, error } = await supabase().from("store_orders").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as OrderRow[];
}

/** A one-line delivery address from a profile, for the order record. */
export const addressLine = (p: Profile) => [p.address_line1, p.address_line2, p.city, p.state, p.postal_code, p.country].map((s) => s.trim()).filter(Boolean).join(", ");

/**
 * Places an order request as the signed-in customer, with their profile's
 * name, phone and address. Returns the order number, or throws with a message
 * a customer can read.
 */
export async function placeOrderRequest(items: { slug: string; name: string }[], country: string): Promise<string> {
  const sb = supabase();
  const {
    data: { session },
  } = await sb.auth.getSession();
  const email = session?.user.email?.toLowerCase();
  if (!session || !email) throw Object.assign(new Error("Sign in to place an order."), { signIn: true });

  let profile = EMPTY_PROFILE;
  try {
    profile = await loadProfile(session.user.id);
  } catch {
    /* no profile yet: the order still goes through, we ask for details when confirming */
  }
  // Their default saved address (migration 0008), if any; else the old one-address profile.
  type Saved = { first_name: string; last_name: string; line1: string; line2: string; city: string; state: string; postal_code: string; country: string; phone: string };
  const { data: saved } = await sb.from("store_addresses").select("first_name,last_name,line1,line2,city,state,postal_code,country,phone").eq("is_default", true).limit(1);
  const home = (saved as Saved[] | null)?.[0];
  const savedLine = home ? [home.line1, home.line2, home.city, [home.state, home.postal_code].filter(Boolean).join(" "), home.country].filter(Boolean).join(", ") : "";

  const { data, error } = await sb
    .from("store_orders")
    .insert({
      customer_email: email,
      customer_name: (home ? `${home.first_name} ${home.last_name}`.trim() : "") || profile.full_name || ((session.user.user_metadata?.full_name as string | undefined) ?? ""),
      phone: home?.phone || profile.phone,
      delivery_address: (savedLine || addressLine(profile)).slice(0, 1000),
      items,
      country,
    })
    .select("id")
    .single();
  if (error) {
    if (/too many/i.test(error.message)) throw new Error("You’ve placed several requests in the last hour. We’ll be in touch soon.");
    if (isMissing(error.message)) throw new Error("Ordering isn’t open yet. Please email us for now.");
    throw new Error("That didn’t go through. Please try again in a moment.");
  }
  return orderNumber((data as { id: number }).id);
}

// ---------------------------------------------------------------------------
// Payments (Razorpay), for orders you've confirmed with a price.

type RazorpayHandlerResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: string, cb: (r: { error?: { description?: string } }) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let checkoutScript: Promise<void> | null = null;
/** Razorpay's checkout script, loaded once, only when someone pays. */
function loadCheckout() {
  checkoutScript ??= new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => {
      checkoutScript = null;
      reject(new Error("Couldn’t load the payment window. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return checkoutScript;
}

/** Reads an Edge Function's error message ({ error }) if it sent one. */
export async function functionError(error: unknown, fallback: string) {
  const ctx = (error as { context?: Response })?.context;
  if (ctx && typeof ctx.json === "function") {
    const body = (await ctx.json().catch(() => null)) as { error?: string } | null;
    if (body?.error) return body.error;
  }
  return fallback;
}

/**
 * Pays for a confirmed order: asks the pay-order function to start a Razorpay
 * payment, opens Razorpay's checkout, then has confirm-payment check the
 * signature and mark the order paid. Resolves "paid" or "cancelled"; throws
 * with a message a customer can read.
 */
export type CheckoutAddress = { line1: string; line2: string; city: string; state: string; postalCode: string };
/** What the checkout page confirms before paying (saved on the order by pay-order). */
export type CheckoutDetails = { name: string; phone: string; delivery: CheckoutAddress; billing: CheckoutAddress | null };

export async function payOrder(orderId: number, details?: CheckoutDetails): Promise<"paid" | "cancelled"> {
  const sb = supabase();
  const [, started] = await Promise.all([loadCheckout(), sb.functions.invoke("pay-order", { body: details ? { orderId, details } : { orderId } })]);
  if (started.error || !started.data?.razorpayOrderId) throw new Error(await functionError(started.error, "We couldn’t start the payment. Please try again."));
  const d = started.data as { keyId: string; razorpayOrderId: string; amount: number; currency: string; number: string; name: string; email: string; phone: string };

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: d.keyId,
      order_id: d.razorpayOrderId,
      amount: d.amount,
      currency: d.currency,
      name: "Organised Octopus",
      description: `Order ${d.number}`,
      prefill: { name: d.name, email: d.email, contact: d.phone },
      notes: { order: d.number },
      theme: { color: "#161626" },
      modal: { ondismiss: () => resolve("cancelled") },
      handler: async (r: RazorpayHandlerResponse) => {
        const done = await sb.functions.invoke("confirm-payment", { body: { orderId, ...r } });
        if (done.error) reject(new Error(await functionError(done.error, "Paid, but we couldn’t confirm it here. We’ll check and email you.")));
        else resolve("paid");
      },
    });
    rzp.on("payment.failed", () => {
      /* Razorpay shows the failure in its window and lets them retry. */
    });
    rzp.open();
  });
}

