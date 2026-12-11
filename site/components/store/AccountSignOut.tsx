"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AccountSignOut() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await createClient().auth.signOut();
        router.refresh();
      }}
      className="oo-sans text-[14px] underline underline-offset-2"
    >
      Sign out
    </button>
  );
}
