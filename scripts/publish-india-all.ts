import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { INDIA_INDEX_PATH, type IndiaPageRecord } from "../src/lib/india-parse";
import * as schema from "../src/db/schema";

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqPos = trimmed.indexOf("=");
    if (eqPos < 1) continue;
    const key = trimmed.slice(0, eqPos).trim();
    const value = trimmed.slice(eqPos + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

async function main() {
  loadEnv();
  const catalog = JSON.parse(fs.readFileSync(INDIA_INDEX_PATH, "utf8")) as { pages: IndiaPageRecord[] };
  for (const page of catalog.pages) page.status = "published";
  fs.writeFileSync(INDIA_INDEX_PATH, JSON.stringify({ ...catalog, generated: new Date().toISOString() }, null, 2) + "\n");

  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("DATABASE_URL is not set; catalog marked published.");
    return;
  }
  const pool = new Pool({ connectionString: url, connectionTimeoutMillis: 4000 });
  try {
    const db = drizzle(pool, { schema });
    await db.update(schema.indiaPages).set({ status: "published", updatedAt: new Date() });
    const published = await db
      .select({ url: schema.indiaPages.url })
      .from(schema.indiaPages)
      .where(eq(schema.indiaPages.status, "published"));
    console.log(`Postgres published ${published.length} pages.`);
  } finally {
    await pool.end().catch(() => {});
  }
  console.log(`Catalog published ${catalog.pages.length} pages.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
