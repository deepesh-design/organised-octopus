// Starts a Razorpay payment for a confirmed order (Supabase Edge Function).
//
// The signed-in customer sends { orderId }. Checks that the order is theirs,
// confirmed, priced and not yet paid; creates a Razorpay order for that amount
// with the secret key (which never reaches the browser); and returns what the
// Razorpay checkout needs. Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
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

  const { orderId } = await req.json().catch(() => ({}));
  if (!Number.isInteger(orderId)) return json({ error: "We couldn’t find that order." }, 400);

  const { data: order } = await admin.from("store_orders").select("*").eq("id", orderId).maybeSingle();
  if (!order || order.customer_email !== user.email.toLowerCase()) return json({ error: "We couldn’t find that order." }, 404);
  if (order.payment_status === "paid") return json({ error: "This order is already paid." }, 409);
  if (order.status !== "confirmed" || !order.price) return json({ error: "This order isn’t ready to pay yet." }, 409);

  const amount = Math.round(Number(order.price) * 100); // paise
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
