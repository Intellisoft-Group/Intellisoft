import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  INDIA_CONTENT_ROOT,
  INDIA_INDEX_PATH,
  parseIndiaMarkdown,
  type IndiaPageRecord,
} from "../src/lib/india-parse";
import { regionForStateSlug } from "../src/lib/india-regions";
import * as schema from "../src/db/schema";

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

function copyDir(src: string, dest: string) {
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    fs.copyFileSync(path.join(src, name), path.join(dest, name));
  }
}

type ManifestPage = {
  type: string;
  url: string;
  wave?: number;
  rollout?: string;
  content_file: string;
  state?: string;
  city?: string;
  service?: string;
  service_slug?: string;
};

type Manifest = {
  services: { slug: string; name: string }[];
  pages: ManifestPage[];
};

function collectNotes(pages: IndiaPageRecord[]): string[] {
  const notes: string[] = [];
  for (const page of pages) {
    const blob = `${page.bodyMarkdown}\n${page.faqs.map((f) => `${f.q} ${f.a}`).join("\n")}`;
    if (/founded in July 2023|started in Hyderabad in July 2023|founded in Hyderabad in July 2023/i.test(blob)) {
      notes.push(`${page.url}: mentions a July 2023 founding year.`);
    } else if (/started in Hyderabad in 2023|founded in 2023/i.test(blob)) {
      notes.push(`${page.url}: mentions a 2023 founding year.`);
    }
    if (/address and directions are shown/i.test(blob)) {
      notes.push(`${page.url}: FAQ says the office address is shown on the page, but no street address is stored.`);
    }
  }
  return [...new Set(notes)];
}

async function importToDb(pages: IndiaPageRecord[], manifest: Manifest) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("DATABASE_URL is not set; skipped Postgres import. File catalog was written.");
    return false;
  }
  const pool = new Pool({ connectionString: url, connectionTimeoutMillis: 4000 });
  try {
    await pool.query("select 1");
  } catch (err) {
    console.log("Postgres is not reachable; skipped DB import.", err instanceof Error ? err.message : err);
    await pool.end().catch(() => {});
    return false;
  }

  const db = drizzle(pool, { schema });

  for (const svc of manifest.services) {
    await db
      .insert(schema.indiaServices)
      .values({
        slug: svc.slug,
        name: svc.name,
        nationalUrl: `/services/${svc.slug}/`,
      })
      .onConflictDoUpdate({
        target: schema.indiaServices.slug,
        set: { name: svc.name, nationalUrl: `/services/${svc.slug}/` },
      });
  }

  const states = new Map<string, { slug: string; name: string; url: string }>();
  const cities = new Map<string, { slug: string; name: string; stateSlug: string; stateName: string; url: string }>();

  for (const page of pages) {
    if (page.stateSlug && page.stateName) {
      const stateUrl =
        page.pageType === "city" && page.url.split("/").filter(Boolean).length === 2
          ? page.url
          : `/india/${page.stateSlug}/`;
      states.set(page.stateSlug, { slug: page.stateSlug, name: page.stateName, url: stateUrl });
    }
    if (page.citySlug && page.cityName && page.stateSlug && page.stateName) {
      cities.set(page.url.startsWith("/india/") && (page.pageType === "city" || page.pageType === "city_service") ? `${page.stateSlug}/${page.citySlug}` : page.citySlug, {
        slug: page.citySlug,
        name: page.cityName,
        stateSlug: page.stateSlug,
        stateName: page.stateName,
        url:
          page.pageType === "city"
            ? page.url
            : page.stateSlug === page.citySlug
              ? `/india/${page.citySlug}/`
              : `/india/${page.stateSlug}/${page.citySlug}/`,
      });
    }
  }

  for (const state of states.values()) {
    await db
      .insert(schema.indiaStates)
      .values({ ...state, region: regionForStateSlug(state.slug) })
      .onConflictDoUpdate({
        target: schema.indiaStates.slug,
        set: { name: state.name, url: state.url, region: regionForStateSlug(state.slug), updatedAt: new Date() },
      });
  }

  for (const city of cities.values()) {
    await db
      .insert(schema.indiaCities)
      .values(city)
      .onConflictDoUpdate({
        target: schema.indiaCities.url,
        set: {
          slug: city.slug,
          name: city.name,
          stateSlug: city.stateSlug,
          stateName: city.stateName,
          updatedAt: new Date(),
        },
      });
  }

  for (const page of pages) {
    if (page.pageType === "city_service" && page.citySlug && page.stateSlug && page.serviceSlug) {
      await db
        .insert(schema.indiaCityServices)
        .values({
          citySlug: page.citySlug,
          stateSlug: page.stateSlug,
          serviceSlug: page.serviceSlug,
          url: page.url,
        })
        .onConflictDoUpdate({
          target: schema.indiaCityServices.url,
          set: {
            citySlug: page.citySlug,
            stateSlug: page.stateSlug,
            serviceSlug: page.serviceSlug,
          },
        });
    }

    const existing = await db
      .select({ id: schema.indiaPages.id, status: schema.indiaPages.status })
      .from(schema.indiaPages)
      .where(eq(schema.indiaPages.url, page.url))
      .limit(1);

    const values = {
      url: page.url,
      pageType: page.pageType,
      wave: page.wave,
      rollout: page.rollout,
      stateName: page.stateName,
      stateSlug: page.stateSlug,
      cityName: page.cityName,
      citySlug: page.citySlug,
      serviceName: page.serviceName,
      serviceSlug: page.serviceSlug,
      metaTitle: page.metaTitle,
      metaDescription: page.metaDescription,
      h1: page.h1,
      ogImage: page.ogImage,
      cardImage: page.cardImage,
      imageAlt: page.imageAlt,
      bodyMarkdown: page.bodyMarkdown,
      faqs: page.faqs,
      breadcrumbs: page.breadcrumbs,
      relatedLinks: page.relatedLinks,
      serviceLinks: page.serviceLinks,
      nearbyCities: page.nearbyCities,
      areasServed: page.areasServed,
      alsoKnownAs: page.alsoKnownAs,
      listStates: page.listStates,
      listCities: page.listCities,
      branchFlag: page.branchFlag,
      caseStudy: page.caseStudy,
      frontMatter: page.frontMatter,
      contentFile: page.contentFile,
      lastUpdated: page.lastUpdated,
      updatedAt: new Date(),
    };

    try {
      if (existing[0]) {
        await db.update(schema.indiaPages).set(values).where(eq(schema.indiaPages.url, page.url));
      } else {
        await db.insert(schema.indiaPages).values({ ...values, status: "draft" });
      }
    } catch (err) {
      console.error("Failed to import", page.url, page.lastUpdated, page.branchFlag);
      throw err;
    }
  }

  await pool.end();
  return true;
}

async function main() {
  loadEnv();
  const manifestPath = path.join(INDIA_CONTENT_ROOT, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Manifest;
  const imagesSrc = path.join(INDIA_CONTENT_ROOT, "images");
  copyDir(imagesSrc, path.join(process.cwd(), "assets", "images", "india"));
  copyDir(imagesSrc, path.join(process.cwd(), "public", "assets", "images", "india"));

  const pages: IndiaPageRecord[] = [];
  for (const item of manifest.pages) {
    const filePath = path.join(INDIA_CONTENT_ROOT, item.content_file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing content file: ${item.content_file}`);
    }
    const parsed = parseIndiaMarkdown(fs.readFileSync(filePath, "utf8"), item.content_file);
    parsed.wave = item.wave ?? parsed.wave;
    parsed.rollout = item.rollout ?? parsed.rollout;
    parsed.stateName = parsed.stateName || item.state || null;
    parsed.cityName = parsed.cityName || item.city || null;
    parsed.serviceName = parsed.serviceName || item.service || null;
    parsed.serviceSlug = parsed.serviceSlug || item.service_slug || null;
    parsed.status = "draft";
    pages.push(parsed);
  }

  if (pages.length !== 1343) {
    throw new Error(`Expected 1343 pages, parsed ${pages.length}`);
  }

  const previous = fs.existsSync(INDIA_INDEX_PATH)
    ? (JSON.parse(fs.readFileSync(INDIA_INDEX_PATH, "utf8")) as { pages?: IndiaPageRecord[] })
    : { pages: [] };
  const prevStatus = new Map((previous.pages || []).map((p) => [p.url, p.status]));
  for (const page of pages) {
    const kept = prevStatus.get(page.url);
    if (kept === "published" || kept === "in_review" || kept === "draft") page.status = kept;
  }

  fs.mkdirSync(path.dirname(INDIA_INDEX_PATH), { recursive: true });
  fs.writeFileSync(
    INDIA_INDEX_PATH,
    JSON.stringify({ generated: new Date().toISOString(), count: pages.length, pages }, null, 2) + "\n",
    "utf8"
  );

  const notes = collectNotes(pages);
  fs.writeFileSync(
    path.join(process.cwd(), "assets", "data", "india-import-notes.json"),
    JSON.stringify({ notes }, null, 2) + "\n",
    "utf8"
  );

  const dbOk = await importToDb(pages, manifest);
  console.log(`Imported ${pages.length} India pages as catalog${dbOk ? " and Postgres" : ""}.`);
  console.log(`Content notes: ${notes.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
