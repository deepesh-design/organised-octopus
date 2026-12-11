import { OrdersManager } from "@/components/admin/OrdersManager";
import { requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingTable, type OrderRow } from "@/lib/store/orders";

/** Order requests from the shop. Admins only. */
export default async function OrdersPage() {
  await requireAdmin("/admin/orders");
  const configured = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY;
  const { data, error } = configured
    ? await createAdminClient().from("store_orders").select("*").order("created_at", { ascending: false }).limit(200).returns<OrderRow[]>()
    : { data: null, error: { message: "Supabase isn’t configured in this environment." } };
  return (
    <>
      <h1 className="text-[clamp(40px,5vw,64px)] leading-[0.95] font-semibold tracking-[-0.045em]">Orders</h1>
      <p className="oo-sans mt-2 mb-8 text-[15px] text-(--oo-muted)">Requests from the shop. Customers see the status and tracking in their account.</p>
      {error ? (
        <p className="oo-sans border-l-2 border-current pl-4 text-[15px]" role="alert">
          {isMissingTable(error.message, "store_orders") ? "The store_orders table doesn’t exist yet: run supabase/migrations/0002_store_orders.sql." : error.message}
        </p>
      ) : (
        <OrdersManager orders={data ?? []} />
      )}
    </>
  );
}
