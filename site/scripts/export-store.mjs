#!/usr/bin/env node
// Builds the shop as a standalone static site (for GitHub Pages, e.g.
// organisedoctopus.com/v2/) from the same source files as the app. No server:
// no accounts, stock edits or order API; orders go to WhatsApp/email.
//
//   node scripts/export-store.mjs --base /v2 --out ../v2
//
// --base    URL path the site will be served from ("" for a domain root).
// --out     Where to write the finished site (replaced).
// --index   Allow search engines to index it (default: noindex, so a
//           duplicate doesn't compete with the live site in search).
//
// How: copies app/store, components/store, lib/store and public/oo into a
// throwaway Next project under .store-export/ (which resolves next/react from
// this repo's node_modules), mounts the store at that project's root, and runs
// `next build` with output: "export".

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const base = (opt("base", "") || "").replace(/\/$/, "");
if (base && !base.startsWith("/")) throw new Error("--base must start with / (e.g. /v2) or be empty");
const out = path.resolve(opt("out", path.join(root, "store-out")));
const index = args.includes("--index");

const tmp = path.join(root, ".store-export");
rmSync(tmp, { recursive: true, force: true });
const copy = (from, to) => cpSync(path.join(root, from), path.join(tmp, to), { recursive: true });

copy("components/store", "components/store");
// Customer accounts need a server (sign-in, session); the static copy links to
// NEXT_PUBLIC_ACCOUNT_URL instead, if set.
for (const f of ["AccountSignIn.tsx", "AccountSignOut.tsx"]) rmSync(path.join(tmp, "components/store", f), { force: true });
copy("lib/store", "lib/store");
copy("lib/utils.ts", "lib/utils.ts");
// lib/store/catalog.ts reads stock settings through the service-role client
// when SUPABASE env vars are set at export time; otherwise it uses defaults.
copy("lib/supabase/admin.ts", "lib/supabase/admin.ts");
copy("public/oo", "public/oo");
copy("app/store.css", "app/store.css");
copy("app/(shop)/page.tsx", "app/page.tsx");
copy("app/(shop)/not-found.tsx", "app/not-found.tsx");
copy("app/(shop)/template.tsx", "app/template.tsx");
copy("app/(shop)/pieces", "app/pieces");
// Static output can't render pieces switched on after the build: pin the list.
{
  const page = path.join(tmp, "app/pieces/[slug]/page.tsx");
  writeFileSync(page, readFileSync(page, "utf8") + "\nexport const dynamicParams = false;\n");
}

const w = (file, text) => {
  mkdirSync(path.dirname(path.join(tmp, file)), { recursive: true });
  writeFileSync(path.join(tmp, file), text);
};

w(
  "app/layout.tsx",
  `import type { Metadata } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import "./globals.css";
import "./store.css";
import { StoreShell } from "@/components/store/StoreShell";
import { getLiveProducts } from "@/lib/store/catalog";

const display = Funnel_Display({ variable: "--font-oo-display", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const sans = Funnel_Sans({ variable: "--font-oo-sans", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "Organised Octopus | Your home, your little art studio", template: "%s | Organised Octopus" },
  description: "An independent design studio making sculptural furniture and objects. Each piece is printed, painted and finished by hand, one at a time.",
  icons: { icon: "${base}/oo/favicon.svg" },
  ${index ? "" : 'robots: { index: false, follow: true },'}
};

// Runs before first paint: applies the saved theme (the server can't read cookies here),
// marks the loading screen as seen this session, and, if one of the page's own
// scripts fails to load (an old copy of the page after a publish), loads a
// fresh copy once (at most every 30s).
const themeScript = \`try{var k="oo_fresh",q=new RegExp("[?&]"+k+"=\\\\d+");if(q.test(location.search))history.replaceState(history.state,"",location.pathname+location.search.replace(q,"").replace(/^&/,"?")+location.hash);addEventListener("error",function(e){var t=e.target,n=Date.now();if(t&&t.tagName==="SCRIPT"&&/\\/_next\\/static\\//.test(t.src)&&n-(+sessionStorage.getItem(k)||0)>30000){sessionStorage.setItem(k,n);location.replace(location.pathname+(location.search?location.search+"&":"?")+k+"="+n+location.hash)}},true)}catch(e){}\ntry{var c=document.cookie,m=c.match(/(?:^|;\\\\s*)oo_theme=([a-z]+)/);if(m)document.documentElement.dataset.ooTheme=m[1];if(/(?:^|;\\\\s*)oo_intro=1/.test(c))document.documentElement.dataset.ooIntroSeen=""}catch(e){}\`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const products = await getLiveProducts();
  return (
    <html lang="en" className={\`\${display.variable} \${sans.variable} antialiased\`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body style={{ margin: 0 }}>
        <StoreShell products={products}>{children}</StoreShell>
      </body>
    </html>
  );
}
`,
);
w("app/globals.css", `@import "tailwindcss";\n`);
w("postcss.config.mjs", `export default { plugins: { "@tailwindcss/postcss": {} } };\n`);
w(
  "next.config.mjs",
  `export default {
  output: "export",
  basePath: ${JSON.stringify(base)},
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_STORE_BASE: "", NEXT_PUBLIC_BASE_PATH: ${JSON.stringify(base)}, NEXT_PUBLIC_STATIC_EXPORT: "1" },
};
`,
);
w(
  "tsconfig.json",
  JSON.stringify(
    {
      compilerOptions: {
        target: "ES2017",
        lib: ["dom", "dom.iterable", "esnext"],
        allowJs: true,
        skipLibCheck: true,
        strict: true,
        noEmit: true,
        esModuleInterop: true,
        module: "esnext",
        moduleResolution: "bundler",
        resolveJsonModule: true,
        isolatedModules: true,
        jsx: "react-jsx",
        incremental: false,
        plugins: [{ name: "next" }],
        paths: { "@/*": ["./*"] },
      },
      include: ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
      exclude: ["node_modules"],
    },
    null,
    2,
  ),
);
// The favicon the live site uses, if this repo has one alongside the photos.
if (existsSync(path.join(root, "app/icon.svg"))) copy("app/icon.svg", "public/oo/favicon.svg");

console.log(`Building static store (base "${base || "/"}")…`);
// webpack: Turbopack's font fetcher doesn't use HTTPS proxies, webpack's does.
execFileSync(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "build", "--webpack"], {
  cwd: tmp,
  stdio: "inherit",
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
});

rmSync(out, { recursive: true, force: true });
cpSync(path.join(tmp, "out"), out, { recursive: true });
// GitHub Pages: serve _next/ as-is (no Jekyll processing).
writeFileSync(path.join(out, ".nojekyll"), "");
rmSync(tmp, { recursive: true, force: true });
console.log(`Static store written to ${out}`);
