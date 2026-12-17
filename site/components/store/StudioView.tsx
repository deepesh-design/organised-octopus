"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/store/account";
import { ACCOUNTS_ENABLED, ACCOUNT_URL, IS_STATIC } from "@/lib/store/config";
import { isStudio } from "@/lib/store/shipping";
import { AccountSignIn } from "./AccountSignIn";
import { StudioPanel } from "./StudioPanel";

/**
 * The studio's own page (/studio/), apart from customers' accounts: shipping
 * for paid orders. Only the emails in the shipping function's ADMIN_EMAILS
 * get in; everyone else is told it isn't for them.
 */
export function StudioView() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [allowed, setAllowed] = useState<boolean | null>(null);

  // White, like the account page (store.css html.oo-white).
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("oo-white");
    return () => html.classList.remove("oo-white");
  }, []);

  useEffect(() => {
    if (!ACCOUNTS_ENABLED) return;
    const sb = supabase();
    sb.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) isStudio().then(setAllowed);
  }, [user]);

  let body: React.ReactNode;
  if (!ACCOUNTS_ENABLED) body = <p className="oo-sans text-[15px]">Accounts aren’t set up on this site.</p>;
  else if (user === undefined || (user && allowed === null)) body = <div className="h-60" aria-busy="true" />;
  else if (!user) body = <AccountSignIn next={location.pathname} callback={IS_STATIC ? (ACCOUNT_URL ?? "/account/") : "/auth/callback"} />;
  else if (!allowed)
    body = (
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">Studio</h1>
        <p className="oo-sans mt-2 text-[15px] text-(--oo-muted)">This page is for the studio only. You’re signed in as {user.email}.</p>
      </div>
    );
  else body = <StudioPanel />;

  return <section className="mx-auto w-full max-w-[1180px] px-4 pt-10 md:px-10 md:pt-16">{body}</section>;
}
