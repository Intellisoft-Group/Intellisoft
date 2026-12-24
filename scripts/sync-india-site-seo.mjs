import fs from "node:fs";
import { Pool } from "pg";

function loadEnv() {
  if (!fs.existsSync(".env")) return;
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^DATABASE_URL=(.*)$/);
    if (m) process.env.DATABASE_URL = m[1];
  }
}

loadEnv();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const site = JSON.parse(fs.readFileSync("assets/data/site.json", "utf8"));
const seo = JSON.parse(fs.readFileSync("assets/data/services-seo.json", "utf8"));

for (const [key, payload] of [
  ["site", site],
  ["services-seo", seo],
]) {
  const found = await pool.query("select module_key from workspace_content_documents where module_key=$1", [key]);
  if (!found.rowCount) {
    console.log(key, "not in db");
    continue;
  }
  await pool.query("update workspace_content_documents set payload=$1::jsonb, updated_at=now() where module_key=$2", [
    JSON.stringify(payload),
    key,
  ]);
  console.log(key, "updated");
}

const pub = await pool.query("select count(*)::int as c from india_pages where status='published'");
const draft = await pool.query("select count(*)::int as c from india_pages where status='draft'");
console.log("published", pub.rows[0].c, "draft", draft.rows[0].c);
await pool.end();
