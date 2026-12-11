import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Keeps the Supabase sign-in session fresh on the pages that read it
// (account, admin, sign-in callback, APIs). Shop pages don't touch Supabase
// auth, so they skip this round-trip. Nothing here redirects: the shop is
// public, and admin pages check access themselves (lib/admin.ts).
const needsSession = (pathname: string) => /^\/(account|admin|auth|api)(\/|$)/.test(pathname);

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!needsSession(request.nextUrl.pathname)) return response;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return response;

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|oo/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
