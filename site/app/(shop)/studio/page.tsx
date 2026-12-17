import type { Metadata } from "next";
import { StudioView } from "@/components/store/StudioView";

export const metadata: Metadata = { title: "Studio", robots: { index: false, follow: false } };

/** The studio's shipping page (components/store/StudioView.tsx): only for ADMIN_EMAILS. */
export default function StudioPage() {
  return <StudioView />;
}
