#!/usr/bin/env node
// Publishes the shop as the live organisedoctopus.com: a static export at the
// root of this repository, which GitHub Pages serves.
//
//   node scripts/publish-root.mjs          (then commit the repo root)
//
// It exports to store-out/ first, then swaps the files in. Only paths this
// script wrote last time (listed in /.store-files) are replaced, so CNAME,
// .nojekyll, site/ and the older image folders (assets/, Product Images/) are
// never touched. It also writes small redirect pages so links that still point
// at the old site's pages, or at the /v2 preview, land on the right page.
//
// The script files (_next/static) of the last few publishes are kept alongside
// the new ones (listed per publish in /.store-static): a browser still showing
// an older page (it may keep it for 10 minutes, or a tab left open) can then
// still load its scripts. A draft publish that was never merged counts as one,
// hence a few rather than one. Anything older is removed.
//
// The site before this design is kept on the backup branch
// backup/site-before-v2-2026-12-11.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(site, "..");
const staged = path.join(site, "store-out");
const MANIFEST = path.join(repo, ".store-files");
// Never replaced, whatever the export contains.
const KEEP = new Set(["CNAME", ".nojekyll", ".gitignore", ".git", "site", "assets", "Product Images", "_ds", "output", ".store-files", ".store-static"]);
const STATIC_MANIFEST = path.join(repo, ".store-static");
const KEEP_BUILDS = 10;

/** Every file under dir, as paths relative to base. */
const filesUnder = (dir, base) =>
  !existsSync(dir) ? [] : readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => path.relative(base, path.join(d.parentPath, d.name)));

// Old pages → where they live now.
const LEGACY = {
  "about.html": "/",
  "studio.html": "/",
  "collection.html": "/#pieces",
  "contact.html": "/#contact",
  // The legal pages became one terms and conditions page (Dec 2026).
  "legal/company/index.html": "/legal/terms/",
  "legal/privacy/index.html": "/legal/terms/#privacy",
  "legal/shipping/index.html": "/legal/terms/#shipping",
  "legal/returns/index.html": "/legal/terms/#returns",
};
const OLD_PIECES = [
  "black-gold-chess-trio", "bronze-chess-trio", "bronze-monkey-side-table", "butler-bear-side-table", "elephant-lamp",
  "elephant-wall-planter", "ember-side-table", "geometric-deer-head", "geometric-dog-side-table", "head-case-side-table",
  "lion-head-wall-mount", "nobo-side-stand", "panda-side-table", "pink-elephant-side-table", "tree-hugger-side-table",
];

const redirect = (to) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Organised Octopus</title>
<meta name="robots" content="noindex"><link rel="canonical" href="https://organisedoctopus.com${to}">
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace(${JSON.stringify(to)} + (${JSON.stringify(to)}.includes("#") ? "" : location.hash))</script>
</head><body><a href="${to}">Organised Octopus</a></body></html>
`;
const write = (rel, html) => {
  const f = path.join(repo, rel);
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, html);
};

// 1. Export the shop for the domain root.
execFileSync(process.execPath, [path.join(site, "scripts/export-store.mjs"), "--base", "", "--out", staged], { stdio: "inherit", cwd: site });

// 2. Swap the exported files in.
const previous = existsSync(MANIFEST) ? readFileSync(MANIFEST, "utf8").split("\n").filter(Boolean) : [];
const entries = readdirSync(staged).filter((e) => e !== ".nojekyll");
for (const e of entries) {
  if (KEEP.has(e)) throw new Error(`The export contains ${e}, which is protected`);
  // A path the script didn't write last time is only replaced if it's the old site's home page or pieces folder.
  if (existsSync(path.join(repo, e)) && !previous.includes(e) && !["index.html", "pieces"].includes(e)) {
    throw new Error(`${e} exists at the repo root but wasn't published by this script: move it first`);
  }
}
// Earlier builds' script files, to put back after the swap: one list per
// publish, newest first. (First run: whatever is in the repo now.)
const history = existsSync(STATIC_MANIFEST) ? JSON.parse(readFileSync(STATIC_MANIFEST, "utf8")).builds : [filesUnder(path.join(repo, "_next", "static"), repo)];
const kept = history.slice(0, KEEP_BUILDS - 1);
const lastStatic = [...new Set(kept.flat())];
const keepDir = path.join(site, ".prev-static");
rmSync(keepDir, { recursive: true, force: true });
for (const f of lastStatic) if (existsSync(path.join(repo, f))) cpSync(path.join(repo, f), path.join(keepDir, f));

for (const e of previous) if (!KEEP.has(e)) rmSync(path.join(repo, e), { recursive: true, force: true });
rmSync(path.join(repo, "pieces"), { recursive: true, force: true });
for (const e of entries) cpSync(path.join(staged, e), path.join(repo, e), { recursive: true });
// Put the previous build's script files back next to the new ones (new files win).
for (const f of filesUnder(keepDir, keepDir)) if (!existsSync(path.join(repo, f))) cpSync(path.join(keepDir, f), path.join(repo, f));
rmSync(keepDir, { recursive: true, force: true });
// The build that's live now (origin/main) always stays, however many draft
// publishes came in between: its pages are the ones people have open.
const git = (...a) => execFileSync("git", ["-C", repo, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 });
let liveStatic = [];
try {
  const m = JSON.parse(git("show", "origin/main:.store-static"));
  liveStatic = m.builds[0];
} catch {
  try {
    liveStatic = git("ls-tree", "-r", "--name-only", "origin/main", "_next/static").split("\n").filter(Boolean);
  } catch {
    /* no git / no origin/main: nothing more to keep */
  }
}
for (const f of liveStatic) {
  if (existsSync(path.join(repo, f))) continue;
  mkdirSync(path.dirname(path.join(repo, f)), { recursive: true });
  writeFileSync(path.join(repo, f), execFileSync("git", ["-C", repo, "show", `origin/main:${f}`], { maxBuffer: 1 << 26 }));
}
const newStatic = filesUnder(path.join(staged, "_next", "static"), staged);

// 3. Redirects: old pages, old piece pages, and the /v2 preview.
const live = readdirSync(path.join(staged, "pieces")).filter((d) => statSync(path.join(staged, "pieces", d)).isDirectory());
for (const [file, to] of Object.entries(LEGACY)) write(file, redirect(to));
for (const slug of OLD_PIECES) if (!live.includes(slug)) write(`pieces/${slug}.html`, redirect("/#pieces"));
rmSync(path.join(repo, "v2"), { recursive: true, force: true });
write("v2/index.html", redirect("/"));
for (const slug of live) write(`v2/pieces/${slug}/index.html`, redirect(`/pieces/${slug}/`));

writeFileSync(STATIC_MANIFEST, JSON.stringify({ builds: [newStatic.sort(), ...kept.filter((b) => b.join() !== liveStatic.join()), ...(liveStatic.length ? [liveStatic] : [])].slice(0, KEEP_BUILDS) }, null, 1) + "\n");
writeFileSync(MANIFEST, [...new Set([...entries, ...Object.keys(LEGACY), "v2"])].sort().join("\n") + "\n");
rmSync(staged, { recursive: true, force: true });
console.log(`Published to ${repo}: ${entries.length} entries, ${live.length} piece pages, redirects for the old site and /v2.`);
