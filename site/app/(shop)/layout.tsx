import { cookies, headers } from "next/headers";
import { StoreShell } from "@/components/store/StoreShell";
import { getLiveProducts } from "@/lib/store/catalog";
import { COUNTRY_COOKIE, INTRO_COOKIE, THEME_COOKIE, isCountry } from "@/lib/store/countries";
import { DEFAULT_THEME, THEMES, type Theme } from "@/lib/store/theme";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const h = await headers();
  const savedTheme = jar.get(THEME_COOKIE)?.value;
  const savedCountry = jar.get(COUNTRY_COOKIE)?.value?.toUpperCase();
  // Vercel sets this on every request; used only to pre-select the country picker.
  const geo = h.get("x-vercel-ip-country")?.toUpperCase();

  return (
    <StoreShell
      products={await getLiveProducts()}
      initialTheme={THEMES.includes(savedTheme as Theme) ? (savedTheme as Theme) : DEFAULT_THEME}
      initialCountry={isCountry(savedCountry) ? savedCountry : null}
      suggestedCountry={isCountry(geo) ? geo : null}
      showIntro={!jar.has(INTRO_COOKIE)}
    >
      {children}
    </StoreShell>
  );
}
