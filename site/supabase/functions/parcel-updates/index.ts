// Tracking updates from Shiprocket's webhook (Supabase Edge Function).
//
// Shiprocket → Settings → API → Webhooks: URL
//   https://<project>.supabase.co/functions/v1/parcel-updates
// (Shiprocket refuses URLs containing "shiprocket", "sr" or "kr", hence the
// name), and the security token: the same value as the SHIPPING_WEBHOOK_TOKEN
// secret here. Shiprocket sends it as the x-api-key header. Deploy with
// "Verify JWT" off. Always answers 200, as Shiprocket asks.
//
// Each update records Shiprocket's status on the order (shipping_status),
// marks it "shipped" once the courier has it and "delivered" when it arrives,
// which the customer sees on their account page.
import { createClient } from "npm:@supabase/supabase-js@2";

const ok = (note: string) => new Response(JSON.stringify({ ok: true, note }), { status: 200, headers: { "Content-Type": "application/json" } });

/** Constant-time comparison of the token. */
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// The courier has the parcel from any of these on.
const MOVING = ["PICKED UP", "SHIPPED", "IN TRANSIT", "OUT FOR DELIVERY", "REACHED AT DESTINATION HUB", "REACHED DESTINATION HUB", "OUT FOR PICKUP", "MISROUTED", "DELAYED", "UNDELIVERED"];

Deno.serve(async (req) => {
  if (req.method !== "POST") return ok("ignored");
  const expected = Deno.env.get("SHIPPING_WEBHOOK_TOKEN") ?? "";
  if (!expected || !same(req.headers.get("x-api-key") ?? "", expected)) return ok("ignored: token");

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const awb = String(body?.awb ?? "").trim();
  const status = String(body?.current_status ?? body?.shipment_status ?? "").trim().toUpperCase();
  if (!awb || !status) return ok("ignored: no awb or status");

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: order } = await admin.from("store_orders").select("id,status,shipped_at,delivered_at").eq("awb", awb).maybeSingle();
  if (!order) return ok("ignored: unknown awb");

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { shipping_status: status.slice(0, 60), updated_at: now };
  if (status === "DELIVERED") {
    patch.status = "delivered";
    patch.delivered_at = order.delivered_at ?? now;
    patch.shipped_at = order.shipped_at ?? now;
  } else if (MOVING.includes(status) && order.status !== "delivered" && order.status !== "cancelled") {
    patch.status = "shipped";
    patch.shipped_at = order.shipped_at ?? now;
  }
  await admin.from("store_orders").update(patch).eq("id", order.id);
  return ok("updated");
});
