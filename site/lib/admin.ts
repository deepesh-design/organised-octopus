import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Admins are the emails in ADMIN_EMAILS (comma-separated). They sign in like customers, at /account. */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

/** The signed-in user, or null. */
export async function currentUser() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  return user;
}

/** For admin pages: sign in first, and non-admins go back to the shop. */
export async function requireAdmin(from: string) {
  const user = await currentUser();
  if (!user) redirect(`/account?next=${encodeURIComponent(from)}`);
  if (!isAdminEmail(user.email)) redirect("/");
  return user;
}
