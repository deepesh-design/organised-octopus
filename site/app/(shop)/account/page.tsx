import type { Metadata } from "next";
import { AccountView } from "@/components/store/AccountView";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

/** Customer account: sign in, then profile and order history (components/store/AccountView.tsx). */
export default function AccountPage() {
  return <AccountView callback="/auth/callback" />;
}
