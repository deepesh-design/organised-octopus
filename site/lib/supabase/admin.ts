import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role client — bypasses RLS. The only client that reads or writes
 * the shop's tables (store_pieces, store_orders). Import only from server
 * components and route handlers; SUPABASE_SERVICE_ROLE_KEY must stay
 * server-only (no NEXT_PUBLIC_ prefix).
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
