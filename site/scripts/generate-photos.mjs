#!/usr/bin/env node
// Generates in-situ product photography for each piece with Kie AI's
// nano-banana-3 model, using the studio shots as references so the real piece
// is reproduced. Originals are kept in .scenes-raw/<slug>.jpg (not committed);
// the site uses web-sized copies in public/oo/scenes/<slug>.webp (1200px) and
// public/oo/scenes/sm/<slug>.webp (600px).
//
//   KIE_API_KEY=... node scripts/generate-photos.mjs [slug | slug:shot ...] [--force]
//
// Prompts live in scripts/photo-prompts.json. A piece either has one `scene`
// (written to <slug>.jpg) or several `shots` (written to <slug>-<id>.jpg),
// an optional `style: "gallery"` for design-gallery product shots, and
// optional `refs` (public image URLs) when its studio shots aren't on the
// live site yet. Pieces that already have an
// original are only re-sized, not regenerated, unless --force is given. Reference images are fetched by Kie from the live
// site, so they must be public URLs.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KEY = process.env.KIE_API_KEY;
const API = "https://api.kie.ai/api/v1/jobs";
const REF_BASE = "https://organisedoctopus.com";

const { style, gallery_style, pieces } = JSON.parse(readFileSync(path.join(root, "scripts/photo-prompts.json"), "utf8"));
const productsTs = readFileSync(path.join(root, "lib/store/products.ts"), "utf8");
const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));
const rawDir = path.join(root, ".scenes-raw");
const outDir = path.join(root, "public/oo/scenes");
for (const d of [rawDir, outDir, path.join(outDir, "sm")]) mkdirSync(d, { recursive: true });

async function publish(name) {
  const raw = path.join(rawDir, `${name}.jpg`);
  await sharp(raw).resize({ width: 1200 }).webp({ quality: 80 }).toFile(path.join(outDir, `${name}.webp`));
  await sharp(raw).resize({ width: 600 }).webp({ quality: 78 }).toFile(path.join(outDir, "sm", `${name}.webp`));
}

/** Studio + angle shots for a piece, read from lib/store/products.ts (lifestyle shots excluded). */
function references(slug) {
  const block = productsTs.slice(productsTs.indexOf(`slug: "${slug}"`));
  const imgs = block.slice(0, block.indexOf("inStock")).matchAll(/src: "\/oo(\/products\/[^"]+)"/g);
  return [...imgs].map((m) => `${REF_BASE}/assets${m[1]}`).filter((u) => !/lifestyle/.test(u)).slice(0, 3);
}

async function kie(url, init) {
  const res = await fetch(url, { ...init, headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" } });
  const body = await res.json();
  if (body.code !== 200) throw new Error(`${url}: ${body.code} ${body.msg}`);
  return body.data;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One task per shot: { name, prompt, refs, aspect }. */
function jobsFor(slug) {
  const p = pieces[slug];
  const refs = p.refs ?? references(slug);
  const look = p.style === "gallery" ? gallery_style : style;
  const shots = p.shots ?? [{ id: null, scene: p.scene, aspect: "4:5" }];
  return shots.map((s) => ({
    shot: s.id,
    resolution: s.resolution ?? "1K",
    name: s.id ? `${slug}-${s.id}` : slug,
    prompt: `Place the exact object shown in the reference images in this scene: ${s.scene}\n\n${look}`,
    refs,
    aspect: s.aspect ?? "4:5",
  }));
}

async function generate({ name, prompt, refs, aspect, resolution }) {
  const out = path.join(rawDir, `${name}.jpg`);
  if (existsSync(out) && !force) {
    await publish(name);
    return console.log(`${name}: original exists, re-sized only`);
  }
  if (!KEY) throw new Error("Set KIE_API_KEY (your Kie AI API key) to generate new images.");
  const { taskId } = await kie(`${API}/createTask`, {
    method: "POST",
    body: JSON.stringify({ model: "nano-banana-3", input: { prompt, image_input: refs, aspect_ratio: aspect, resolution, background: "auto" } }),
  });
  console.log(`${name}: task ${taskId} (${refs.length} refs)`);
  for (let i = 0; i < 120; i++) {
    await sleep(5000);
    const d = await kie(`${API}/recordInfo?taskId=${taskId}`);
    if (d.state === "fail") throw new Error(`${name}: ${d.failMsg || "failed"}`);
    if (d.state === "success") {
      const url = JSON.parse(d.resultJson).resultUrls[0];
      const img = Buffer.from(await (await fetch(url)).arrayBuffer());
      writeFileSync(out, img);
      await publish(name);
      console.log(`${name}: saved (${Math.round(img.length / 1024)} KB, ${d.creditsConsumed ?? "?"} credits)`);
      return;
    }
  }
  throw new Error(`${name}: timed out`);
}

// "slug" runs all of a piece's shots; "slug:shot" just that one.
const jobs = (only.length ? only : Object.keys(pieces)).flatMap((arg) => {
  const [slug, shot] = arg.split(":");
  if (!pieces[slug]) throw new Error(`Unknown piece: ${slug}`);
  return jobsFor(slug).filter((j) => !shot || j.shot === shot);
});
const failures = [];
for (let i = 0; i < jobs.length; i += 3) {
  // Three at a time keeps well inside Kie's rate limits.
  const batch = await Promise.allSettled(jobs.slice(i, i + 3).map(generate));
  batch.forEach((r) => r.status === "rejected" && failures.push(r.reason.message));
}
if (failures.length) {
  console.error("Failed:\n" + failures.join("\n"));
  process.exit(1);
}
