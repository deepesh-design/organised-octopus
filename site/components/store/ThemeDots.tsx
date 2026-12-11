"use client";

import { cn } from "@/lib/utils";
import { THEMES, type Theme } from "@/lib/store/theme";
import { useStore } from "./StoreProvider";

const SWATCH: Record<Theme, { bg: string; dot: string; label: string }> = {
  ink: { bg: "#161626", dot: "#ede4dd", label: "ink" },
  paper: { bg: "#ede4dd", dot: "#161626", label: "paper" },
  signal: { bg: "#ff4516", dot: "#ffffff", label: "brand" },
};

// Three fixed-colour swatches like OUTFIT's (dark / light / red), kept out of
// the blend-inverted header so they always show their true colour. The
// active one gets a centre dot.
export function ThemeDots({ size = "sm", className }: { size?: "sm" | "lg"; className?: string }) {
  const { theme, setTheme } = useStore();
  return (
    <div className={cn("flex items-center", size === "lg" ? "gap-5" : "gap-1.5", className)} role="group" aria-label="Colour theme">
      {THEMES.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => setTheme(t)}
          aria-pressed={theme === t}
          aria-label={`Switch to ${SWATCH[t].label} theme`}
          style={{ background: SWATCH[t].bg }}
          className={cn(
            "grid place-items-center rounded-full border border-current transition-transform duration-200 hover:scale-110",
            size === "lg" ? "h-16 w-16" : "h-[18px] w-[18px]",
          )}
        >
          {theme === t && <span className={cn("rounded-full", size === "lg" ? "h-3 w-3" : "h-1.5 w-1.5")} style={{ background: SWATCH[t].dot }} />}
        </button>
      ))}
    </div>
  );
}
