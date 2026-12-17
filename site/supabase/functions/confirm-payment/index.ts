// Marks an order paid after Razorpay's checkout succeeds (Supabase Edge Function).
//
// The browser sends Razorpay's three values: razorpay_order_id,
// razorpay_payment_id and razorpay_signature. The signature is
// HMAC-SHA256(order_id + "|" + payment_id) with the secret key, so only a real
// Razorpay payment passes; the order must also be the signed-in customer's
// and match the Razorpay order started for it. Deploy with "Verify JWT" off.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time comparison of two hex strings. */
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keySecret) return json({ error: "Payments aren’t set up yet." }, 503);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const {
    data: { user },
  } = await admin.auth.getUser(token);
  if (!user?.email) return json({ error: "Please sign in again." }, 401);

  const body = await req.json().catch(() => ({}));
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body as Record<string, unknown>;
  if (!Number.isInteger(orderId) || typeof razorpay_order_id !== "string" || typeof razorpay_payment_id !== "string" || typeof razorpay_signature !== "string") {
    return json({ error: "Missing payment details." }, 400);
  }

  const { data: order } = await admin.from("store_orders").select("*").eq("id", orderId).maybeSingle();
  if (!order || order.customer_email !== user.email.toLowerCase()) return json({ error: "We couldn’t find that order." }, 404);
  if (order.payment_status === "paid") return json({ ok: true, alreadyPaid: true });
  if (order.razorpay_order_id !== razorpay_order_id) return json({ error: "That payment doesn’t match this order." }, 409);

  const expected = await hmacHex(keySecret, `${razorpay_order_id}|${razorpay_payment_id}`);
  if (!same(expected, razorpay_signature)) return json({ error: "We couldn’t verify that payment. If money was taken, email us and we’ll sort it out." }, 400);

  const now = new Date().toISOString();
  const { error } = await admin
    .from("store_orders")
    .update({ payment_status: "paid", razorpay_payment_id, paid_at: now, updated_at: now })
    .eq("id", order.id)
    .eq("payment_status", "unpaid");
  if (error) return json({ error: "Paid, but we couldn’t update your order. We’ll check and confirm by email." }, 500);
  return json({ ok: true });
});
