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

  const { data, error } = await sb
    .from("store_orders")
    .insert({
      customer_email: email,
      customer_name: profile.full_name || ((session.user.user_metadata?.full_name as string | undefined) ?? ""),
      phone: profile.phone,
      delivery_address: addressLine(profile),
      items,
      country,
    })
    .select("id")
    .single();
  if (error) {
    if (/too many/i.test(error.message)) throw new Error("You’ve placed several requests in the last hour. We’ll be in touch soon.");
    if (isMissing(error.message)) throw new Error("Ordering isn’t open yet. Please message us on WhatsApp for now.");
    throw new Error("That didn’t go through. Please try again in a moment.");
  }
  return orderNumber((data as { id: number }).id);
}
