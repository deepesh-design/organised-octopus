import type { Metadata } from "next";
import Link from "next/link";
import { AccountSignIn } from "@/components/store/AccountSignIn";
import { AccountSignOut } from "@/components/store/AccountSignOut";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { storeHref } from "@/lib/store/config";
import { STATUS_LABEL, STATUS_NOTE, isMissingTable, orderNumber, type OrderRow } from "@/lib/store/orders";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** Customer account, like Shopify's: sign in if needed, then profile and order history. */
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const back = next?.startsWith("/") && !next.startsWith("//") ? next : "/account";

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <section className="px-4 pt-32 pb-24 md:px-6">
        <h1 className="text-[clamp(40px,5vw,64px)] leading-[0.95] font-semibold tracking-[-0.045em]">Accounts are coming soon</h1>
      </section>
    );
  }

  const {
    data: { user },
  } = await (await createClient()).auth.getUser();

  if (!user?.email) {
    return (
      <section className="px-4 pt-32 pb-24 md:px-6">
        <AccountSignIn next={back} failed={error === "signin"} />
      </section>
    );
  }

  const email = user.email.toLowerCase();
  const { data, error: ordersError } = await createAdminClient()
    .from("store_orders")
    .select("*")
    .eq("customer_email", email)
    .order("created_at", { ascending: false })
    .returns<OrderRow[]>();
  const orders = data ?? [];
  const name = (user.user_metadata?.full_name as string | undefined) ?? "";

  return (
    <section className="px-4 pt-32 pb-24 md:px-6">
      <div className="grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="oo-label">Profile</p>
          <h1 className="mt-4 text-[clamp(36px,4vw,56px)] leading-[0.95] font-semibold tracking-[-0.045em]">{name || "Your account"}</h1>
          <p className="oo-sans mt-3 text-[15px]">{user.email}</p>
          <div className="mt-6">
            <AccountSignOut />
          </div>
        </div>

        <div className="lg:col-span-8">
          <p className="oo-label">Order history</p>
          {ordersError && !isMissingTable(ordersError.message, "store_orders") && (
            <p className="oo-sans mt-6 text-[15px]" role="alert">
              Your orders couldn’t be loaded right now. Please try again shortly.
            </p>
          )}
          {orders.length === 0 ? (
            <div className="mt-6 border-t border-(--oo-line) pt-6">
              <p className="text-2xl font-semibold tracking-[-0.02em]">No orders yet.</p>
              <Link href={storeHref()} className="mt-4 inline-block underline underline-offset-4">
                Back to shop
              </Link>
            </div>
          ) : (
            <ul className="mt-6 border-t border-(--oo-line)">
              {orders.map((o) => (
                <li key={o.id} className="grid gap-3 border-b border-(--oo-line) py-6 md:grid-cols-12 md:gap-6">
                  <div className="md:col-span-3">
                    <p className="text-xl font-semibold tracking-[-0.02em]">{orderNumber(o.id)}</p>
                    <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">{dateFmt.format(new Date(o.created_at))}</p>
                  </div>
                  <div className="md:col-span-5">
                    <ul className="text-[17px]">
                      {o.items.map((it) => (
                        <li key={it.slug}>
                          <Link href={storeHref(`/pieces/${it.slug}`)} className="hover:underline">
                            {it.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {o.country && <p className="oo-sans mt-1 text-[14px] text-(--oo-muted)">Delivering to {o.country}</p>}
                  </div>
                  <div className="md:col-span-4">
                    <p className="oo-label inline-block border border-current px-2 py-1">{STATUS_LABEL[o.status]}</p>
                    <p className="oo-sans mt-2 text-[14px] text-(--oo-muted)">{STATUS_NOTE[o.status]}</p>
                    {o.tracking && (
                      <p className="oo-sans mt-2 text-[14px]">
                        {/^https?:\/\//.test(o.tracking) ? (
                          <a href={o.tracking} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                            Track your delivery
                          </a>
                        ) : (
                          <>Tracking: {o.tracking}</>
                        )}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
