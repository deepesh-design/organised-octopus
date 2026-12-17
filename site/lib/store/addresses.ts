"use client";

// Saved addresses and the email-updates setting for the signed-in customer
// (supabase/migrations/0008_addresses.sql). Row-level security keeps each
// customer to their own rows.

import { supabase } from "./account";

export type Address = {
  id: number;
  first_name: string;
  last_name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  phone: string;
  is_default: boolean;
};

export type AddressDraft = Omit<Address, "id">;

export const EMPTY_ADDRESS: AddressDraft = {
  first_name: "",
  last_name: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
  phone: "",
  is_default: false,
};

const FIELDS = Object.keys(EMPTY_ADDRESS) as (keyof AddressDraft)[];

/** The customer's addresses, default first, then newest. */
export async function loadAddresses(): Promise<Address[]> {
  const { data, error } = await supabase()
    .from("store_addresses")
    .select(["id", ...FIELDS].join(","))
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Address[];
}

const clean = (a: AddressDraft) => ({
  first_name: a.first_name.trim().slice(0, 100),
  last_name: a.last_name.trim().slice(0, 100),
  line1: a.line1.trim().slice(0, 200),
  line2: a.line2.trim().slice(0, 200),
  city: a.city.trim().slice(0, 100),
  state: a.state.trim().slice(0, 100),
  postal_code: a.postal_code.trim().slice(0, 12),
  country: (a.country || "India").trim().slice(0, 60),
  phone: a.phone.replace(/[\s-]/g, "").slice(0, 20),
});

/** Only one address can be the default: clear the others first. */
async function clearDefault(userId: string, except?: number) {
  let q = supabase().from("store_addresses").update({ is_default: false }).eq("user_id", userId).eq("is_default", true);
  if (except) q = q.neq("id", except);
  const { error } = await q;
  if (error) throw error;
}

/** Adds an address (or updates one, given its id); the first one becomes the default. */
export async function saveAddress(userId: string, a: AddressDraft, id?: number): Promise<number> {
  const sb = supabase();
  const existing = await loadAddresses();
  const makeDefault = a.is_default || existing.length === 0 || (existing.length === 1 && existing[0].id === id);
  if (makeDefault) await clearDefault(userId, id);
  if (id) {
    const { error } = await sb
      .from("store_addresses")
      .update({ ...clean(a), is_default: makeDefault, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    return id;
  }
  const { data, error } = await sb
    .from("store_addresses")
    .insert({ user_id: userId, ...clean(a), is_default: makeDefault })
    .select("id")
    .single();
  if (error) throw error;
  return (data as { id: number }).id;
}

export async function deleteAddress(userId: string, a: Address) {
  const sb = supabase();
  const { error } = await sb.from("store_addresses").delete().eq("id", a.id);
  if (error) throw error;
  // The default went: the newest remaining address takes over.
  if (a.is_default) {
    const rest = await loadAddresses();
    if (rest[0]) {
      const { error: e2 } = await sb.from("store_addresses").update({ is_default: true }).eq("id", rest[0].id).eq("user_id", userId);
      if (e2) throw e2;
    }
  }
}

export const fullName = (a: Pick<Address, "first_name" | "last_name">) => `${a.first_name} ${a.last_name}`.trim();

/** "12 Lake View Road, Flat 3, Bengaluru, Karnataka 560001, India" */
export const addressOneLine = (a: Omit<AddressDraft, "is_default" | "first_name" | "last_name" | "phone">) =>
  [a.line1, a.line2, a.city, [a.state, a.postal_code].filter(Boolean).join(" "), a.country].map((s) => s.trim()).filter(Boolean).join(", ");

/** Same address, ignoring spacing and case: so checkout doesn't save a copy. */
export const sameAddress = (a: Omit<AddressDraft, "is_default">, b: Omit<AddressDraft, "is_default">) => {
  const k = (x: Omit<AddressDraft, "is_default">) =>
    [x.first_name, x.last_name, x.line1, x.line2, x.city, x.state, x.postal_code, x.country, x.phone.replace(/[\s-]/g, "")].map((s) => s.trim().toLowerCase()).join("|");
  return k(a) === k(b);
};

// ---------------------------------------------------------------------------
// Email updates ("Marketing preferences"): the general sign-up for new pieces.

export async function loadEmailUpdates(email: string): Promise<boolean> {
  const { data, error } = await supabase().from("store_subscribers").select("id").eq("piece", "").ilike("email", email).limit(1);
  if (error) throw error;
  return (data ?? []).length > 0;
}

export async function setEmailUpdates(email: string, on: boolean, country = "") {
  const sb = supabase();
  if (on) {
    const { error } = await sb.from("store_subscribers").insert({ email: email.toLowerCase(), piece: "", country });
    if (error && error.code !== "23505") throw error;
  } else {
    const { error } = await sb.from("store_subscribers").delete().eq("piece", "").ilike("email", email);
    if (error) throw error;
  }
}
