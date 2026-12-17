import type { Metadata } from "next";
import { CheckoutView } from "@/components/store/CheckoutView";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

/** Paying for a confirmed order: /checkout/?order=ID (components/store/CheckoutView.tsx). */
export default function CheckoutPage() {
  return <CheckoutView />;
}
