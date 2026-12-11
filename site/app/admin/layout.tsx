import type { Metadata } from "next";
import Link from "next/link";
import { AccountSignOut } from "@/components/store/AccountSignOut";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="oo-store" data-theme="paper">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-(--oo-line) px-4 py-5 md:px-6">
        <nav className="flex items-center gap-6 text-lg font-medium" aria-label="Admin">
          <Link href="/admin/stock" className="oo-link-underline">
            Stock
          </Link>
          <Link href="/admin/orders" className="oo-link-underline">
            Orders
          </Link>
        </nav>
        <div className="flex items-center gap-6">
          <Link href="/" className="oo-sans text-[14px] underline underline-offset-2">
            View shop
          </Link>
          <AccountSignOut />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[900px] px-4 py-10 md:px-6">{children}</main>
    </div>
  );
}
