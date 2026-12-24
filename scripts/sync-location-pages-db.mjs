import fs from "node:fs";
import path from "node:path";
import pg from "pg";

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

loadEnv();
if (!process.env.DATABASE_URL) {
  console.log("DATABASE_URL is not set; skipped Postgres sync.");
  process.exit(0);
}

const catalog = JSON.parse(fs.readFileSync(path.join(process.cwd(), "assets", "data", "india-pages.json"), "utf8"));
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 4000 });

try {
  await pool.query("select 1");
} catch (err) {
  console.log("Postgres is not reachable; skipped DB sync.", err instanceof Error ? err.message : err);
  await pool.end().catch(() => {});
  process.exit(0);
}

const client = await pool.connect();
try {
  await client.query("begin");
  await client.query("delete from india_pages where page_type in ('india_hub', 'state')");
  await client.query("delete from india_city_services");

  for (const page of catalog.pages) {
    const existing = await client.query("select id, status from india_pages where url = $1 or content_file = $2 limit 1", [
      page.url,
      page.contentFile,
    ]);
    const oldCityService =
      page.pageType === "city_service"
        ? await client.query(
            "select id, status from india_pages where page_type = 'city_service' and service_slug = $1 and city_slug = $2 limit 1",
            [page.serviceSlug, page.citySlug]
          )
        : { rows: [] };
    const row = existing.rows[0] || oldCityService.rows[0];
    const values = [
      page.url,
      page.pageType,
      page.status,
      page.wave,
      page.rollout,
      page.stateName,
      page.stateSlug,
      page.cityName,
      page.citySlug,
      page.serviceName,
      page.serviceSlug,
      page.metaTitle,
      page.metaDescription,
      page.h1,
      page.ogImage,
      page.cardImage,
      page.imageAlt,
      page.bodyMarkdown,
      JSON.stringify(page.faqs || []),
      JSON.stringify(page.breadcrumbs || []),
      JSON.stringify(page.relatedLinks || []),
      JSON.stringify(page.serviceLinks || []),
      JSON.stringify(page.nearbyCities || []),
      JSON.stringify(page.areasServed || []),
      JSON.stringify(page.alsoKnownAs || []),
      page.listStates,
      page.listCities,
      page.branchFlag,
      page.caseStudy ? JSON.stringify(page.caseStudy) : null,
      JSON.stringify(page.frontMatter || {}),
      page.contentFile,
      page.lastUpdated,
    ];

    if (row) {
      await client.query(
        `update india_pages set
          url=$1, page_type=$2, status=$3, wave=$4, rollout=$5, state_name=$6, state_slug=$7,
          city_name=$8, city_slug=$9, service_name=$10, service_slug=$11, meta_title=$12, meta_description=$13,
          h1=$14, og_image=$15, card_image=$16, image_alt=$17, body_markdown=$18, faqs=$19::jsonb,
          breadcrumbs=$20::jsonb, related_links=$21::jsonb, service_links=$22::jsonb, nearby_cities=$23::jsonb,
          areas_served=$24::jsonb, also_known_as=$25::jsonb, list_states=$26, list_cities=$27, branch_flag=$28,
          case_study=$29::jsonb, front_matter=$30::jsonb, content_file=$31, last_updated=$32, updated_at=now()
        where id=$33`,
        [...values, row.id]
      );
    } else {
      await client.query(
        `insert into india_pages (
          url, page_type, status, wave, rollout, state_name, state_slug, city_name, city_slug,
          service_name, service_slug, meta_title, meta_description, h1, og_image, card_image, image_alt,
          body_markdown, faqs, breadcrumbs, related_links, service_links, nearby_cities, areas_served,
          also_known_as, list_states, list_cities, branch_flag, case_study, front_matter, content_file, last_updated
        ) values (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb,$20::jsonb,$21::jsonb,$22::jsonb,
          $23::jsonb,$24::jsonb,$25::jsonb,$26,$27,$28,$29::jsonb,$30::jsonb,$31,$32
        )`,
        values
      );
    }

    if (page.pageType === "city_service") {
      await client.query(
        `insert into india_city_services (city_slug, state_slug, service_slug, url)
         values ($1,$2,$3,$4)
         on conflict (url) do update set city_slug=$1, state_slug=$2, service_slug=$3`,
        [page.citySlug, page.stateSlug, page.serviceSlug, page.url]
      );
    }
  }

  await client.query(
    "delete from india_pages where page_type not in ('city', 'city_service', 'national_service')"
  );
  await client.query("commit");
  const counts = await client.query("select page_type, count(*)::int as n from india_pages group by page_type order by page_type");
  console.log(JSON.stringify({ synced: catalog.pages.length, counts: counts.rows }, null, 2));
} catch (err) {
  await client.query("rollback");
  throw err;
} finally {
  client.release();
  await pool.end();
}
