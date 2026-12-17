// Shipping with Shiprocket, for the studio (Supabase Edge Function).
//
// Only for the emails in the ADMIN_EMAILS secret (comma-separated); the
// signed-in user's session is checked here, so deploy with "Verify JWT" off.
// Actions (POST JSON { action, ... }):
//   whoami  → { admin }                      (anyone signed in; shows the Studio tab)
//   list    → { orders }                     paid orders, newest first
//   create  { orderId, weight, length, breadth, height }
//           → creates the Shiprocket order (once), assigns a courier and
//             tracking number (AWB), books the pickup and makes the label PDF.
//             Safe to run again: it carries on from the step that failed.
//   label   { orderId } → a fresh label link
//
// Secrets: SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD (an API user: Shiprocket
// → Settings → API → Add New API User), SHIPROCKET_PICKUP (the pickup
// location's name in Shiprocket; default "Primary"), ADMIN_EMAILS.
// API: https://apidocs.shiprocket.in
import { createClient } from "npm:@supabase/supabase-js@2";

const API = "https://apiv2.shiprocket.in/v1/external";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const orderNumber = (id: number) => `OO-${1000 + id}`;

type Addr = { first_name: string; last_name: string; phone: string; line1: string; line2: string; city: string; state: string; postal_code: string; country: string };

const LIST_FIELDS =
  "id,created_at,customer_email,customer_name,phone,items,country,status,price,delivery_charge,currency,payment_status,paid_at,delivery_address,ship_to,bill_to,shiprocket_order_id,shiprocket_shipment_id,awb,courier,label_url,shipping_status,tracking,shipped_at,delivered_at";

class ShipError extends Error {}

async function login(): Promise<string> {
  const email = Deno.env.get("SHIPROCKET_EMAIL");
  const password = Deno.env.get("SHIPROCKET_PASSWORD");
  if (!email || !password) throw new ShipError("Shiprocket isn’t connected yet: add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD in Supabase → Edge Functions → Secrets.");
  const res = await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.token) throw new ShipError(`Shiprocket sign-in failed (${res.status}): ${body.message ?? "check the API user’s email and password"}`);
  return body.token as string;
}

async function call(token: string, path: string, payload: unknown) {
  const res = await fetch(`${API}${path}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

/** Shiprocket's error text, from the shapes it uses. */
function why(body: Record<string, unknown>) {
  const errors = body.errors as Record<string, string[]> | undefined;
  if (errors && typeof errors === "object") return Object.values(errors).flat().join(" ");
  const nested = (body.response as { data?: unknown })?.data;
  return String(body.message ?? (typeof nested === "string" ? nested : "") ?? "").trim() || JSON.stringify(body).slice(0, 300);
}

/** An address from before structured addresses: "line1, line2, City, State 560001, India". */
function fromLine(line: string, name: string, phone: string): Addr | null {
  const parts = line.split(/,\s*/).filter(Boolean);
  const pinAt = parts.findIndex((p) => /\b[1-9]\d{5}\b/.test(p));
  if (pinAt < 2) return null;
  const pin = parts[pinAt].match(/\b[1-9]\d{5}\b/)![0];
  const [first, ...rest] = name.trim().split(/\s+/);
  const street = parts.slice(0, pinAt - 1);
  return {
    first_name: first ?? "",
    last_name: rest.join(" "),
    phone,
    line1: street[0],
    line2: street.slice(1).join(", "),
    city: parts[pinAt - 1],
    state: parts[pinAt].replace(pin, "").trim(),
    postal_code: pin,
    country: "India",
  };
}

const istDate = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600 * 1000);
  return d.toISOString().slice(0, 16).replace("T", " ");
};
const digits = (p: string) => p.replace(/\D/g, "").slice(-10);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const {
    data: { user },
  } = await admin.auth.getUser(token);
  if (!user?.email) return json({ error: "Please sign in again." }, 401);
  const admins = (Deno.env.get("ADMIN_EMAILS") ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const isAdmin = admins.includes(user.email.toLowerCase());

  const raw = await req.json().catch(() => null);
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (body.action === "whoami") return json({ admin: isAdmin });
  if (!isAdmin) return json({ error: "Not allowed." }, 403);

  if (body.action === "list") {
    const { data, error } = await admin.from("store_orders").select(LIST_FIELDS).eq("payment_status", "paid").order("paid_at", { ascending: false }).limit(200);
    if (error) return json({ error: error.message }, 500);
    return json({ orders: data, connected: !!Deno.env.get("SHIPROCKET_EMAIL") && !!Deno.env.get("SHIPROCKET_PASSWORD") });
  }

  const orderId = body.orderId;
  if (!Number.isInteger(orderId)) return json({ error: "Which order?" }, 400);
  const { data: order } = await admin.from("store_orders").select(LIST_FIELDS).eq("id", orderId).maybeSingle();
  if (!order) return json({ error: "No such order." }, 404);
  const save = async (patch: Record<string, unknown>) => {
    Object.assign(order, patch);
    const { error } = await admin.from("store_orders").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", order.id);
    if (error) throw new ShipError(`Saved in Shiprocket, but not here: ${error.message}`);
  };

  try {
    if (body.action === "label") {
      if (!order.shiprocket_shipment_id || !order.awb) return json({ error: "Create the shipment first." }, 409);
      const t = await login();
      const label = await call(t, "/courier/generate/label", { shipment_id: [Number(order.shiprocket_shipment_id)] });
      if (!label.body.label_url) throw new ShipError(`No label yet: ${why(label.body)}`);
      await save({ label_url: label.body.label_url });
      return json({ order });
    }

    if (body.action !== "create") return json({ error: "Unknown action." }, 400);
    if (order.payment_status !== "paid") return json({ error: "Only paid orders can be shipped." }, 409);
    if (order.awb && order.label_url) return json({ order });

    const dims = ["weight", "length", "breadth", "height"].map((k) => Number(body[k]));
    const [weight, length, breadth, height] = dims;
    if (!(weight > 0) || ![length, breadth, height].every((n) => n > 0.5)) return json({ error: "Add the packed weight (kg) and box size (cm)." }, 400);

    const shipTo: Addr | null = (order.ship_to as Addr | null) ?? fromLine(order.delivery_address ?? "", order.customer_name ?? "", order.phone ?? "");
    if (!shipTo || !/^[1-9]\d{5}$/.test(shipTo.postal_code)) return json({ error: "This order has no complete delivery address (with PIN code)." }, 409);
    const billTo: Addr | null = (order.bill_to as Addr | null) ?? null;
    const t = await login();

    // 1. The order in Shiprocket (once).
    if (!order.shiprocket_shipment_id) {
      const price = Math.round(Number(order.price));
      const items = order.items as { slug: string; name: string }[];
      const each = Math.floor(price / items.length);
      const billing = billTo ?? shipTo;
      const created = await call(t, "/orders/create/adhoc", {
        order_id: String(1000 + order.id),
        order_date: istDate(order.paid_at ?? order.created_at),
        pickup_location: Deno.env.get("SHIPROCKET_PICKUP") || "Primary",
        comment: `Organised Octopus ${orderNumber(order.id)}`,
        billing_customer_name: billing.first_name || shipTo.first_name,
        billing_last_name: billing.last_name || shipTo.last_name,
        billing_address: billing.line1,
        billing_address_2: billing.line2,
        billing_city: billing.city.slice(0, 30),
        billing_pincode: Number(billing.postal_code),
        billing_state: billing.state,
        billing_country: billing.country || "India",
        billing_email: order.customer_email,
        billing_phone: Number(digits(billing.phone || shipTo.phone)),
        shipping_is_billing: !billTo,
        ...(billTo
          ? {
              shipping_customer_name: shipTo.first_name,
              shipping_last_name: shipTo.last_name,
              shipping_address: shipTo.line1,
              shipping_address_2: shipTo.line2,
              shipping_city: shipTo.city.slice(0, 30),
              shipping_pincode: Number(shipTo.postal_code),
              shipping_country: shipTo.country || "India",
              shipping_state: shipTo.state,
              shipping_email: order.customer_email,
              shipping_phone: Number(digits(shipTo.phone)),
            }
          : {}),
        order_items: items.map((it, i) => ({
          name: it.name,
          sku: it.slug,
          units: 1,
          // Prices include GST; the split keeps the items adding up to the price.
          selling_price: i === 0 ? price - each * (items.length - 1) : each,
        })),
        payment_method: "Prepaid",
        shipping_charges: Math.round(Number(order.delivery_charge ?? 0)),
        // What the customer paid, delivery included.
        sub_total: price + Math.round(Number(order.delivery_charge ?? 0)),
        length,
        breadth,
        height,
        weight,
        is_insurance_opt: price > 2500,
      });
      if (!created.ok || !created.body.shipment_id) throw new ShipError(`Shiprocket didn’t take the order: ${why(created.body)}`);
      await save({ shiprocket_order_id: String(created.body.order_id), shiprocket_shipment_id: String(created.body.shipment_id), shipping_status: String(created.body.status ?? "NEW") });
    }
    const shipmentId = Number(order.shiprocket_shipment_id);

    // 2. A courier and tracking number (Shiprocket picks the courier by your rules).
    if (!order.awb) {
      const awb = await call(t, "/courier/assign/awb", { shipment_id: shipmentId });
      const data = awb.body?.response?.data;
      if (awb.body?.awb_assign_status !== 1 || !data?.awb_code) throw new ShipError(`No courier assigned: ${why(awb.body)}`);
      await save({ awb: String(data.awb_code), courier: String(data.courier_name ?? ""), tracking: `https://shiprocket.co/tracking/${data.awb_code}`, shipping_status: "AWB ASSIGNED" });
    }

    // 3. Pickup (a failure here doesn't stop the label; book it in Shiprocket instead).
    let pickupNote = "";
    if (!["PICKUP SCHEDULED", "PICKED UP", "SHIPPED", "IN TRANSIT", "DELIVERED"].includes(order.shipping_status)) {
      const pickup = await call(t, "/courier/generate/pickup", { shipment_id: [shipmentId] });
      if (pickup.body?.pickup_status === 1) await save({ shipping_status: "PICKUP SCHEDULED" });
      else pickupNote = `Pickup not booked: ${why(pickup.body)}`;
    }

    // 4. The label PDF.
    const label = await call(t, "/courier/generate/label", { shipment_id: [shipmentId] });
    if (label.body?.label_url) await save({ label_url: label.body.label_url });
    else pickupNote = [pickupNote, `Label not ready: ${why(label.body)}`].filter(Boolean).join(" ");

    return json({ order, note: pickupNote });
  } catch (e) {
    const message = e instanceof ShipError ? e.message : `Something went wrong: ${(e as Error)?.message ?? e}`;
    return json({ error: message, order }, 502);
  }
});
