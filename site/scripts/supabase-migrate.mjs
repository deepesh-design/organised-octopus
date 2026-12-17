// Applies new SQL files from supabase/migrations to the live Supabase project,
// through the Management API. Used by .github/workflows/supabase.yml.
//
// Each file runs once, in its own transaction, and is recorded in
// oo_private.migrations (a schema the website's API can't see). 0001–0004
// were run by hand from the SQL Editor before this existed, so the first run
// records them as done instead of running them again.
//
// Needs SUPABASE_ACCESS_TOKEN (a personal access token) and SUPABASE_PROJECT_REF.
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const RUN_BY_HAND = ["0001", "0002", "0003", "0004"];

const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF;
if (!token || !ref) {
  console.error("SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF are required.");
  process.exit(1);
}

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "supabase", "migrations");

async function query(sql) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase answered ${res.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : [];
}

const quote = (s) => `'${s.replaceAll("'", "''")}'`;

await query(`
  create schema if not exists oo_private;
  revoke all on schema oo_private from public, anon, authenticated;
  create table if not exists oo_private.migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  );
`);

let done = new Set((await query("select name from oo_private.migrations")).map((r) => r.name));
const files = (await readdir(dir)).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();

if (done.size === 0) {
  const byHand = files.filter((f) => RUN_BY_HAND.includes(f.slice(0, 4)));
  if (byHand.length) {
    await query(`insert into oo_private.migrations (name) values ${byHand.map((f) => `(${quote(f)})`).join(", ")} on conflict do nothing`);
    console.log(`Recorded as already run by hand: ${byHand.join(", ")}`);
    done = new Set(byHand);
  }
}

const pending = files.filter((f) => !done.has(f));
if (!pending.length) console.log("Database is up to date.");
for (const file of pending) {
  const sql = await readFile(path.join(dir, file), "utf8");
  await query(`begin;\n${sql}\n;insert into oo_private.migrations (name) values (${quote(file)});\ncommit;`);
  console.log(`Applied ${file}`);
}
