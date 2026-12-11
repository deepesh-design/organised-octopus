import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getLiveProducts } from "@/lib/store/catalog";
import { getCountry, isCountry } from "@/lib/store/countries";
import { isMissingTable, orderNumber } from "@/lib/store/orders";

/** Place an order request from the cart. Customers must be signed in (/account). */
export async function POST(request: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Ordering isn’t set up yet. Please ask on WhatsApp for now." }, { status: 503 });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "Sign in to place an order." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const slugs: unknown = body.slugs;
  if (!Array.isArray(slugs) || slugs.length === 0 || slugs.length > 20 || !slugs.every((s) => typeof s === "string")) {
    return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
  }
  const live = await getLiveProducts();
  const items = [...new Set(slugs as string[])].map((s) => live.find((p) => p.slug === s));
  if (items.some((p) => !p)) return NextResponse.json({ error: "A piece in your cart is no longer available. Refresh and try again." }, { status: 409 });
  if (items.some((p) => p!.availability === "sold_out")) return NextResponse.json({ error: "A piece in your cart has sold out." }, { status: 409 });

  const country = isCountry(body.country) ? getCountry(body.country).name : "";
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  const email = user.email.trim().toLowerCase();
  const admin = createAdminClient();

  // Light abuse guard: at most 5 open requests per hour per customer.
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await admin.from("store_orders").select("id", { count: "exact", head: true }).eq("customer_email", email).gte("created_at", since);
  if (countError) {
    const missing = isMissingTable(countError.message, "store_orders");
    return NextResponse.json({ error: missing ? "Ordering isn’t set up yet. Please ask on WhatsApp for now." : countError.message }, { status: missing ? 503 : 500 });
  }
  if ((count ?? 0) >= 5) return NextResponse.json({ error: "You’ve placed several requests in the last hour. We’ll be in touch soon." }, { status: 429 });

  const { data, error } = await admin
    .from("store_orders")
    .insert({
      customer_email: email,
      customer_name: (user.user_metadata?.full_name as string | undefined) ?? "",
      items: items.map((p) => ({ slug: p!.slug, name: p!.name })),
      country,
      note,
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, number: orderNumber(data.id) });
}
