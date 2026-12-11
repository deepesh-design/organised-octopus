#!/usr/bin/env node
// Compresses every product photo under public/oo for fast loading:
//   <name>.webp / sm/<name>.webp  re-encoded (1200px / 600px), kept only if smaller
//   <name>.avif / sm/<name>.avif  AVIF copies (about half the size), served first
// Uses the full-size original in .scenes-raw/ when there is one (Kie photos),
// otherwise the 1200px webp. Safe to re-run: skips files already done unless --force.
//
//   node scripts/optimize-images.mjs [--force] [name ...]   (names: e.g. nobo-side-stand-white)

import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const force = process.argv.includes("--force");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const AVIF = { quality: 48, effort: 3 };
const WEBP = { quality: 74, effort: 5, smartSubsample: true };
let before = 0, after = 0, avif = 0, n = 0;

function* webps(dir) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) { if (f !== "sm") yield* webps(p); }
    else if (f.endsWith(".webp")) yield p;
  }
}

async function encode(input, width, file, fmt) {
  const buf = await sharp(input).resize({ width, withoutEnlargement: true })[fmt](fmt === "avif" ? AVIF : WEBP).toBuffer();
  return { buf, file };
}

for (const big of webps(path.join(root, "public/oo"))) {
  const name = path.basename(big, ".webp");
  const sm = path.join(path.dirname(big), "sm", `${name}.webp`);
  const bigAvif = big.replace(/\.webp$/, ".avif");
  if (only.length && !only.includes(name)) continue;
  if (!force && existsSync(bigAvif)) continue;
  const raw = path.join(root, ".scenes-raw", `${name}.jpg`);
  const src = big.includes(`${path.sep}scenes${path.sep}`) && existsSync(raw) ? raw : big;
  const input = await sharp(src).toBuffer();
  n++;
  for (const [file, width] of [[big, 1200], [sm, 600]]) {
    if (!existsSync(file) && file === sm) continue;
    const old = statSync(file).size;
    before += old;
    const { buf } = await encode(input, width, file, "webp");
    if (buf.length < old * 0.95) { writeFileSync(file, buf); after += buf.length; } else after += old;
    const a = await encode(input, width, file, "avif");
    writeFileSync(file.replace(/\.webp$/, ".avif"), a.buf);
    avif += a.buf.length;
  }
}
const kb = (b) => `${(b / 1024 / 1024).toFixed(1)} MB`;
console.log(`${n} photos: webp ${kb(before)} → ${kb(after)}; avif ${kb(avif)}`);
