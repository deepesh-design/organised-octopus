#!/usr/bin/env node
// Builds the shop as a standalone static site (for GitHub Pages, e.g.
// organisedoctopus.com/v2/) from the same source files as the app. No server:
// no accounts, stock edits or order API; orders go by email.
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
// Customer accounts run in the browser against Supabase (AccountView); the
// admin's sign-out button needs this app's server, so it stays out.
rmSync(path.join(tmp, "components/store", "AccountSignOut.tsx"), { force: true });
copy("lib/supabase/client.ts", "lib/supabase/client.ts");
copy("lib/url.ts", "lib/url.ts");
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
copy("app/(shop)/legal", "app/legal");
copy("app/(shop)/checkout", "app/checkout");
copy("app/(shop)/studio", "app/studio");

// Supabase's public project URL and anon key (both are meant to be public:
// row-level security guards the data), from site/store.public.env. Without
// them the static site hides accounts and ordering.
const publicEnv = {};
const envFile = path.join(root, "store.public.env");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_ANON_KEY|NEXT_PUBLIC_GOOGLE_SIGNIN|NEXT_PUBLIC_MAILERLITE_ACCOUNT|NEXT_PUBLIC_MAILERLITE_FORM)\s*=\s*(\S*)\s*$/);
    if (m && m[2]) publicEnv[m[1]] = m[2];
  }
}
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
  description: "An independent design studio making sculptural furniture and objects. Each piece is shaped, painted and finished by hand, one at a time.",
  icons: { icon: "${base}/oo/favicon.svg" },
  ${index ? "" : 'robots: { index: false, follow: true },'}
};

// Runs before first paint: applies the saved theme (the server can't read cookies here),
// and, if one of the page's own
// scripts fails to load (an old copy of the page after a publish), loads a
// fresh copy once (at most every 30s).
const themeScript = \`try{var k="oo_fresh",u=new URL(location.href);if(u.searchParams.has(k)){u.searchParams.delete(k);history.replaceState(history.state,"",u.pathname+u.search+u.hash)}addEventListener("error",function(e){var t=e.target,n=Date.now();if(t&&t.tagName==="SCRIPT"&&t.src.indexOf("/_next/static/")>-1&&n-(+sessionStorage.getItem(k)||0)>30000){sessionStorage.setItem(k,n);var v=new URL(location.href);v.searchParams.set(k,n);location.replace(v.pathname+v.search+v.hash)}},true)}catch(e){};try{if(location.pathname.indexOf("/account")>-1||location.pathname.indexOf("/studio")>-1)document.documentElement.classList.add("oo-white")}catch(e){};try{var c=document.cookie,m=c.match(/(?:^|;\\\\s*)oo_theme=([a-z]+)/);if(m)document.documentElement.dataset.ooTheme=m[1]}catch(e){}\`;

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
w(
  "app/account/page.tsx",
  `import type { Metadata } from "next";
import { AccountView } from "@/components/store/AccountView";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

// Sign-in links come back here (no server for /auth/callback on this site).
export default function AccountPage() {
  return <AccountView callback=${JSON.stringify(base + "/account/")} />;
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
  env: ${JSON.stringify({ NEXT_PUBLIC_STORE_BASE: "", NEXT_PUBLIC_BASE_PATH: base, NEXT_PUBLIC_STATIC_EXPORT: "1", ...publicEnv })},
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
