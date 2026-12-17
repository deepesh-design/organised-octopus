// Starts a Razorpay payment for a confirmed order (Supabase Edge Function).
//
// The signed-in customer sends { orderId, details? } from the checkout page.
// Checks that the order is theirs, confirmed, priced and not yet paid; saves the
// name, phone, delivery and billing address they confirmed (details); creates a
// Razorpay order for price + delivery_charge with the secret key (which never
// reaches the browser); and returns what the Razorpay checkout needs. Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
// (Supabase → Edge Functions → Secrets). Deploy with "Verify JWT" off: this
// function checks the customer's session itself.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const orderNumber = (id: number) => `OO-${1000 + id}`;

type Address = { line1: string; line2: string; city: string; state: string; postalCode: string };
type Details = { name: string; phone: string; delivery: Address; billing: Address | null };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

function readAddress(v: unknown): Address | null {
  const a = (v ?? {}) as Record<string, unknown>;
  const out = { line1: text(a.line1, 200), line2: text(a.line2, 200), city: text(a.city, 100), state: text(a.state, 100), postalCode: text(a.postalCode, 12) };
  if (!out.line1 || !out.city || !out.state || !/^[1-9][0-9]{5}$/.test(out.postalCode)) return null;
  return out;
}

/** The checkout's details, or a message saying what's missing. */
function readDetails(v: unknown): Details | string {
  const d = (v ?? {}) as Record<string, unknown>;
  const name = text(d.name, 200);
  const phone = text(d.phone, 20).replace(/[\s-]/g, "");
  if (!name) return "Please add your name.";
  if (!/^(\+91)?[6-9][0-9]{9}$/.test(phone)) return "Please add a 10-digit mobile number.";
  const delivery = readAddress(d.delivery);
  if (!delivery) return "Please complete your delivery address, with a 6-digit PIN code.";
  const billing = d.billing == null ? null : readAddress(d.billing);
  if (d.billing != null && !billing) return "Please complete your billing address, with a 6-digit PIN code.";
  return { name, phone, delivery, billing };
}

function structured(name: string, phone: string, a: Address, country: string) {
  const [first, ...rest] = name.split(" ");
  return { first_name: first ?? "", last_name: rest.join(" "), phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, postal_code: a.postalCode, country };
}

const addressLine = (a: Address, country: string) => [a.line1, a.line2, a.city, a.state, a.postalCode, country].filter(Boolean).join(", ");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) return json({ error: "Payments aren’t set up yet. Please email us." }, 503);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const {
    data: { user },
  } = await admin.auth.getUser(token);
  if (!user?.email) return json({ error: "Please sign in again to pay." }, 401);

  const raw = await req.json().catch(() => null);
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const orderId = body.orderId;
  if (!Number.isInteger(orderId)) return json({ error: "We couldn’t find that order." }, 400);
  const details = "details" in body ? readDetails(body.details) : null;
  if (typeof details === "string") return json({ error: details }, 400);

  const { data: order } = await admin.from("store_orders").select("*").eq("id", orderId).maybeSingle();
  if (!order || order.customer_email !== user.email.toLowerCase()) return json({ error: "We couldn’t find that order." }, 404);
  if (order.payment_status === "paid") return json({ error: "This order is already paid." }, 409);
  if (order.status !== "confirmed" || !order.price) return json({ error: "This order isn’t ready to pay yet." }, 409);

  if (details) {
    const country = order.country || "India";
    const patch = {
      customer_name: details.name,
      phone: details.phone,
      delivery_address: addressLine(details.delivery, country),
      billing_address: details.billing ? addressLine(details.billing, country) : "",
      // Field by field too, for the courier (supabase/functions/shipping).
      ship_to: structured(details.name, details.phone, details.delivery, country),
      bill_to: details.billing ? structured(details.name, details.phone, details.billing, country) : null,
      updated_at: new Date().toISOString(),
    };
    const { error } = await admin.from("store_orders").update(patch).eq("id", order.id).eq("payment_status", "unpaid");
    if (error) return json({ error: "We couldn’t save your address. Please try again." }, 500);
    Object.assign(order, patch);
  }

  const amount = Math.round((Number(order.price) + Number(order.delivery_charge ?? 0)) * 100); // paise
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount,
      currency: order.currency,
      receipt: orderNumber(order.id),
      notes: { order: orderNumber(order.id), email: order.customer_email },
    }),
  });
  const rp = await res.json().catch(() => ({}));
  if (!res.ok || !rp.id) {
    console.error("Razorpay order failed", res.status, rp);
    return json({ error: "We couldn’t start the payment. Please try again." }, 502);
  }

  await admin.from("store_orders").update({ razorpay_order_id: rp.id, updated_at: new Date().toISOString() }).eq("id", order.id);

  return json({
    keyId,
    razorpayOrderId: rp.id,
    amount,
    currency: order.currency,
    number: orderNumber(order.id),
    name: order.customer_name,
    email: order.customer_email,
    phone: order.phone,
  });
});
