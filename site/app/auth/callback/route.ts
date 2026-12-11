import { NextResponse, type NextRequest } from "next/server";
import { getAppUrl } from "@/lib/url";
import { createClient } from "@/lib/supabase/server";

/** Sign-in callback (Google or emailed link) for customers and admins alike. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") ?? "";
  const target = next.startsWith("/") && !next.startsWith("//") ? next : "/account";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(getAppUrl("/account?error=signin", request));
  }
  return NextResponse.redirect(getAppUrl(target, request));
}
